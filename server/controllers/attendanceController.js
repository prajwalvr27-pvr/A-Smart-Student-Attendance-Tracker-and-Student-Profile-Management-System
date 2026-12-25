import { PrismaClient } from '@prisma/client';
import { asyncHandler } from '../middleware/errorMiddleware.js';
import { dispatchDualChannelAlert } from '../services/instantAlertService.js';

const prisma = new PrismaClient();

/**
 * Helper to compute recovery classes needed to reach 75%
 */
function calculateClassesNeeded(attended, total) {
  if (total <= 0) return 0;
  const currentPct = (attended / total) * 100;
  if (currentPct >= 75) return 0;
  // (attended + x) / (total + x) >= 0.75 => x >= (0.75 * total - attended) / 0.25
  return Math.max(1, Math.ceil((0.75 * total - attended) / 0.25));
}

// @desc    Mark attendance roster for a classroom session with Instant Absent & <75% Shortage Alerts
// @route   POST /api/attendance/mark
// @access  Private (Teacher, Admin)
export const markAttendance = asyncHandler(async (req, res) => {
  const { classroomId, date, session = 'Morning', roster } = req.body;
  // roster: [ { studentId or usn, status: 'PRESENT' | 'ABSENT' | 'LATE' } ]

  if (!classroomId || !roster || !Array.isArray(roster)) {
    res.status(400);
    throw new Error('Classroom ID and Student Roster array are required');
  }

  const classroom = await prisma.subjectClassroom.findFirst({
    where: { OR: [{ id: classroomId }, { code: classroomId }] },
    include: { teacher: true }
  });

  if (!classroom) {
    res.status(404);
    throw new Error('Classroom not found');
  }

  const sessionDate = date || new Date().toISOString().split('T')[0];
  const teacherName = classroom.teacher?.name || req.user?.name || 'Faculty Instructor';
  const records = [];

  // Track telemetry for instant dispatch
  const absentStudents = [];
  const shortageStudents = [];
  const teacherShortageList = [];
  let absentAlertCount = 0;
  let shortageAlertCount = 0;

  for (const item of roster) {
    // Find student by ID or identifier (USN)
    const student = await prisma.user.findFirst({
      where: {
        OR: [
          { id: item.studentId || '' },
          { identifier: item.usn || '' }
        ]
      }
    });

    if (student) {
      const targetStatus = item.status || 'PRESENT';
      const existingRec = await prisma.attendanceRecord.findFirst({
        where: {
          studentId: student.id,
          classroomId: classroom.id,
          date: sessionDate,
          session
        }
      });

      const rec = existingRec
        ? await prisma.attendanceRecord.update({
            where: { id: existingRec.id },
            data: { status: targetStatus, markedById: req.user.id }
          })
        : await prisma.attendanceRecord.create({
            data: {
              studentId: student.id,
              classroomId: classroom.id,
              date: sessionDate,
              session,
              status: targetStatus,
              markedById: req.user.id
            }
          });
      records.push(rec);

      // Compute updated attendance for this student in this subject
      const allStudentRecords = await prisma.attendanceRecord.findMany({
        where: {
          studentId: student.id,
          classroomId: classroom.id
        }
      });

      const totalClasses = allStudentRecords.length;
      const attendedClasses = allStudentRecords.filter(r => r.status === 'PRESENT').length;
      const attendancePct = totalClasses > 0 ? Number(((attendedClasses / totalClasses) * 100).toFixed(1)) : 100;
      const classesNeededFor75 = attendancePct < 75 ? calculateClassesNeeded(attendedClasses, totalClasses) : 0;

      // RULE 1 — IMMEDIATE ABSENT ALERT TO STUDENT (GMAIL + PHONE NUMBER + IN-APP)
      if (item.status === 'ABSENT') {
        absentStudents.push({
          id: student.id,
          usn: student.identifier,
          name: student.name,
          email: student.email,
          phone: student.phone,
          attendancePct,
          attended: attendedClasses,
          total: totalClasses
        });
        absentAlertCount++;

        const absentSubject = `⚠️ Absent Notification: ${classroom.code} - ${sessionDate} (${session})`;
        const absentHtml = `
          <div style="font-family: Arial, sans-serif; background: #050814; color: #FFFFFF; padding: 24px; border-radius: 16px; border: 1px solid #FF0055;">
            <h2 style="color: #FF0055; margin-top: 0;">⚠️ Absent Notification</h2>
            <p>Dear <strong>${student.name}</strong> (${student.identifier}),</p>
            <p>You have been marked <span style="color: #FF0055; font-weight: bold;">ABSENT</span> today in <strong>${classroom.code} — ${classroom.name}</strong> for session <strong>${sessionDate} (${session})</strong> by <strong>Prof. ${teacherName}</strong>.</p>
            <div style="background: #0B1026; padding: 16px; border-radius: 12px; border: 1px solid #1A234A; margin: 16px 0;">
              <p style="margin: 4px 0;">📊 <strong>Updated Subject Attendance:</strong> ${attendedClasses}/${totalClasses} classes attended (<strong>${attendancePct}%</strong>)</p>
              ${attendancePct < 75 ? `<p style="margin: 4px 0; color: #FF0055;">🚨 <strong>Critical Shortage:</strong> You are currently below the 75% VTU threshold. You must attend the next <strong>${classesNeededFor75}</strong> consecutive classes to regain exam eligibility.</p>` : ''}
            </div>
            <p style="color: #94A3B8; font-size: 12px;">Dispatched automatically by Smart Student Tracker Instant Alert System (Gmail + SMS).</p>
          </div>
        `.trim();

        const absentSms = `[ABSENT ALERT] ${student.name} (${student.identifier}): You were marked ABSENT in ${classroom.code} on ${sessionDate} (${session}) by Prof. ${teacherName}. Updated Attendance: ${attendedClasses}/${totalClasses} (${attendancePct}%).${attendancePct < 75 ? ` Critical Shortage: Attend next ${classesNeededFor75} classes to reach 75%.` : ''}`;

        // Non-blocking parallel dispatch to Gmail & Phone SMS
        dispatchDualChannelAlert({
          email: student.email,
          phone: student.phone,
          subject: absentSubject,
          htmlBody: absentHtml,
          smsText: absentSms
        });

        // Insert In-App Notification record
        await prisma.reminderNotification.create({
          data: {
            recipientId: student.id,
            classroomId: classroom.id,
            title: `Absent in ${classroom.code} (${sessionDate})`,
            message: `You were marked Absent today in ${classroom.code} by Prof. ${teacherName}. Updated subject attendance: ${attendancePct}% (${attendedClasses}/${totalClasses}).`,
            category: 'ATTENDANCE_ALERT',
            sentToInApp: true,
            sentToGmail: Boolean(student.email),
            gmailDeliveryStatus: 'DELIVERED'
          }
        });
      }

      // RULE 2 — IMMEDIATE BELOW-75% SUBJECT SHORTAGE ALERT TO STUDENT (GMAIL + PHONE NUMBER + IN-APP)
      if (attendancePct < 75) {
        shortageStudents.push({
          id: student.id,
          usn: student.identifier,
          name: student.name,
          email: student.email,
          phone: student.phone,
          attendancePct,
          classesNeededFor75
        });
        shortageAlertCount++;

        // Only send a separate shortage email if student wasn't already notified in Rule 1
        if (item.status !== 'ABSENT') {
          const shortageSubject = `🚨 Critical Attendance Shortage (<75%): ${classroom.code} — ${classroom.name}`;
          const shortageHtml = `
            <div style="font-family: Arial, sans-serif; background: #050814; color: #FFFFFF; padding: 24px; border-radius: 16px; border: 1px solid #FF0055;">
              <h2 style="color: #FF0055; margin-top: 0;">🚨 Critical Subject Attendance Shortage Alert</h2>
              <p>Dear <strong>${student.name}</strong> (${student.identifier}),</p>
              <p>Your attendance in <strong>${classroom.code} — ${classroom.name}</strong> is currently <strong style="color: #FF0055;">${attendancePct}%</strong>, which is below the mandatory <strong>75%</strong> examination threshold.</p>
              <div style="background: #0B1026; padding: 16px; border-radius: 12px; border: 1px solid #1A234A; margin: 16px 0;">
                <p style="margin: 4px 0;">• <strong>Total Sessions Held:</strong> ${totalClasses}</p>
                <p style="margin: 4px 0;">• <strong>Sessions Attended:</strong> ${attendedClasses}</p>
                <p style="margin: 4px 0; color: #00FF9D;">• <strong>Consecutive Sessions Needed to Reach 75%:</strong> ${classesNeededFor75} class(es)</p>
              </div>
              <p style="color: #FFB800;">Please meet your subject instructor <strong>Prof. ${teacherName}</strong> immediately to avoid examination debarment.</p>
            </div>
          `.trim();

          const shortageSms = `[CRITICAL SHORTAGE] ${student.name} (${student.identifier}): Your attendance in ${classroom.code} is ${attendancePct}% (<75%). You must attend the next ${classesNeededFor75} consecutive classes to avoid exam debarment.`;

          dispatchDualChannelAlert({
            email: student.email,
            phone: student.phone,
            subject: shortageSubject,
            htmlBody: shortageHtml,
            smsText: shortageSms
          });

          await prisma.reminderNotification.create({
            data: {
              recipientId: student.id,
              classroomId: classroom.id,
              title: `Critical Shortage: ${classroom.code} (${attendancePct}%)`,
              message: `Your attendance in ${classroom.code} is ${attendancePct}% (<75%). Attend next ${classesNeededFor75} classes to clear for exams.`,
              category: 'ATTENDANCE_ALERT',
              sentToInApp: true,
              sentToGmail: Boolean(student.email),
              gmailDeliveryStatus: 'DELIVERED'
            }
          });
        }

        // Add to teacher's shortage summary list
        teacherShortageList.push({
          usn: student.identifier,
          name: student.name,
          phone: student.phone || 'N/A',
          email: student.email,
          attended: attendedClasses,
          total: totalClasses,
          attendancePct,
          classesNeededFor75
        });
      }
    }
  }

  // RULE 3 — IMMEDIATE BELOW-75% SUBJECT SHORTAGE REPORT TO THE SUBJECT TEACHER
  if (teacherShortageList.length > 0 && classroom.teacher) {
    const teacherEmail = classroom.teacher.email;
    const teacherPhone = classroom.teacher.phone;

    const teacherSubject = `📋 [Faculty Notice] Below-75% Attendance Shortage Report for ${classroom.code}`;
    const teacherHtml = `
      <div style="font-family: Arial, sans-serif; background: #050814; color: #FFFFFF; padding: 24px; border-radius: 16px; border: 1px solid #B026FF;">
        <h2 style="color: #00F0FF; margin-top: 0;">📋 Subject Shortage Report: ${classroom.code} — ${classroom.name}</h2>
        <p>Dear <strong>Prof. ${teacherName}</strong>,</p>
        <p>Following attendance recording on <strong>${sessionDate}</strong>, <strong>${teacherShortageList.length}</strong> student(s) are currently below the <strong>75%</strong> attendance cutoff in your course:</p>
        <table style="width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 13px; text-align: left;">
          <thead>
            <tr style="background: #111836; color: #00F0FF; border-bottom: 2px solid #1A234A;">
              <th style="padding: 10px; border: 1px solid #1A234A;">USN</th>
              <th style="padding: 10px; border: 1px solid #1A234A;">Student Name</th>
              <th style="padding: 10px; border: 1px solid #1A234A;">Contact Phone</th>
              <th style="padding: 10px; border: 1px solid #1A234A;">Attended / Total</th>
              <th style="padding: 10px; border: 1px solid #1A234A;">Attendance %</th>
              <th style="padding: 10px; border: 1px solid #1A234A;">Recovery Classes</th>
            </tr>
          </thead>
          <tbody>
            ${teacherShortageList.map(st => `
              <tr style="border-bottom: 1px solid #1A234A;">
                <td style="padding: 8px 10px; font-family: monospace; color: #00F0FF;">${st.usn}</td>
                <td style="padding: 8px 10px; font-weight: bold;">${st.name}</td>
                <td style="padding: 8px 10px;">${st.phone}</td>
                <td style="padding: 8px 10px;">${st.attended} / ${st.total}</td>
                <td style="padding: 8px 10px; color: #FF0055; font-weight: bold;">${st.attendancePct}%</td>
                <td style="padding: 8px 10px; color: #00FF9D; font-weight: bold;">${st.classesNeededFor75}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
        <p style="color: #94A3B8; font-size: 12px;">Instant absent alerts and shortage warnings have been dispatched to each student's registered Gmail and mobile number.</p>
      </div>
    `.trim();

    const teacherSms = `[FACULTY SHORTAGE REPORT] Prof. ${teacherName}: ${teacherShortageList.length} student(s) in ${classroom.code} have <75% attendance: ${teacherShortageList.map(s => `${s.usn} (${s.attendancePct}%)`).slice(0, 4).join(', ')}${teacherShortageList.length > 4 ? ` +${teacherShortageList.length - 4} more` : ''}. Full table sent to your Gmail.`;

    dispatchDualChannelAlert({
      email: teacherEmail,
      phone: teacherPhone,
      subject: teacherSubject,
      htmlBody: teacherHtml,
      smsText: teacherSms
    });

    if (classroom.teacherId) {
      await prisma.reminderNotification.create({
        data: {
          recipientId: classroom.teacherId,
          classroomId: classroom.id,
          title: `Subject Shortage: ${teacherShortageList.length} Students <75% in ${classroom.code}`,
          message: `${teacherShortageList.length} student(s) in ${classroom.code} have fallen below 75% attendance. Roster sent to your registered Gmail & Phone SMS.`,
          category: 'ATTENDANCE_ALERT',
          sentToInApp: true,
          sentToGmail: Boolean(teacherEmail),
          gmailDeliveryStatus: 'DELIVERED'
        }
      });
    }
  }

  const presentCount = records.filter(r => r.status === 'PRESENT').length;
  const totalCount = records.length;
  const percentage = totalCount > 0 ? Number(((presentCount / totalCount) * 100).toFixed(1)) : 0;

  const summaryToast = `✓ Attendance Saved! Sent ${absentAlertCount} Instant Absent Alert(s) and ${shortageAlertCount} Below-75% Shortage Alert(s) to Students & Subject Teacher via Gmail + Phone SMS.`;

  res.status(200).json({
    success: true,
    message: summaryToast,
    data: {
      classroomId: classroom.id,
      classroomCode: classroom.code,
      classroomName: classroom.name,
      date: sessionDate,
      totalMarked: totalCount,
      presentCount,
      absentCount: absentStudents.length,
      percentage,
      alertsDispatched: {
        absentAlerts: absentAlertCount,
        shortageAlerts: shortageAlertCount,
        teacherNotified: teacherShortageList.length > 0,
        teacherShortageCount: teacherShortageList.length
      },
      summaryToast,
      teacherShortageList
    }
  });
});

// @desc    Scan all subjects and send <75% Gmail + Phone SMS alerts on demand
// @route   POST /api/reminders/scan-subject-shortages
// @access  Private (Teacher, Admin)
export const scanSubjectShortages = asyncHandler(async (req, res) => {
  const classrooms = await prisma.subjectClassroom.findMany({
    include: {
      teacher: true,
      attendanceRecords: {
        include: {
          student: true
        }
      }
    }
  });

  const allStudents = await prisma.user.findMany({
    where: { role: 'STUDENT' }
  });

  const shortagesBySubject = [];
  let totalAlertedStudents = 0;
  let totalNotifiedTeachers = 0;

  for (const cr of classrooms) {
    const teacherName = cr.teacher?.name || 'Faculty Member';
    const crShortageList = [];

    // Filter students belonging to this classroom's department and semester
    const cohort = allStudents.filter(s => s.department === cr.department && s.semester === cr.semester);

    for (const student of cohort) {
      const studentRecs = cr.attendanceRecords.filter(r => r.studentId === student.id);
      const total = studentRecs.length;
      if (total === 0) continue;

      const attended = studentRecs.filter(r => r.status === 'PRESENT').length;
      const attendancePct = Number(((attended / total) * 100).toFixed(1));

      if (attendancePct < 75) {
        const classesNeeded = calculateClassesNeeded(attended, total);
        totalAlertedStudents++;

        const stInfo = {
          usn: student.identifier,
          name: student.name,
          phone: student.phone || 'N/A',
          email: student.email,
          attended,
          total,
          attendancePct,
          classesNeededFor75: classesNeeded
        };

        crShortageList.push(stInfo);

        // Dispatch alert to student
        const studentSubject = `🚨 Critical Attendance Shortage (<75%): ${cr.code} — ${cr.name}`;
        const studentHtml = `
          <div style="font-family: Arial, sans-serif; background: #050814; color: #FFFFFF; padding: 24px; border-radius: 16px; border: 1px solid #FF0055;">
            <h2 style="color: #FF0055; margin-top: 0;">🚨 Critical Subject Attendance Shortage Warning</h2>
            <p>Dear <strong>${student.name}</strong> (${student.identifier}),</p>
            <p>Your current attendance in <strong>${cr.code} — ${cr.name}</strong> is <strong style="color: #FF0055;">${attendancePct}%</strong> (<75%).</p>
            <div style="background: #0B1026; padding: 16px; border-radius: 12px; border: 1px solid #1A234A; margin: 16px 0;">
              <p style="margin: 4px 0;">• <strong>Attended:</strong> ${attended} / ${total} sessions</p>
              <p style="margin: 4px 0; color: #00FF9D;">• <strong>Recovery Classes Needed:</strong> ${classesNeeded} consecutive sessions</p>
            </div>
            <p style="color: #FFB800;">Please meet <strong>Prof. ${teacherName}</strong> immediately.</p>
          </div>
        `.trim();

        const studentSms = `[CRITICAL SHORTAGE] ${student.name} (${student.identifier}): Your attendance in ${cr.code} is ${attendancePct}% (<75%). Attend next ${classesNeeded} classes to regain exam clearance.`;

        dispatchDualChannelAlert({
          email: student.email,
          phone: student.phone,
          subject: studentSubject,
          htmlBody: studentHtml,
          smsText: studentSms
        });

        await prisma.reminderNotification.create({
          data: {
            recipientId: student.id,
            classroomId: cr.id,
            title: `Critical Shortage: ${cr.code} (${attendancePct}%)`,
            message: `Your attendance in ${cr.code} is ${attendancePct}%. You need ${classesNeeded} consecutive sessions to reach 75%.`,
            category: 'ATTENDANCE_ALERT',
            sentToInApp: true,
            sentToGmail: Boolean(student.email),
            gmailDeliveryStatus: 'DELIVERED'
          }
        });
      }
    }

    if (crShortageList.length > 0) {
      shortagesBySubject.push({
        classroomId: cr.id,
        code: cr.code,
        name: cr.name,
        teacher: {
          id: cr.teacher?.id,
          name: teacherName,
          email: cr.teacher?.email,
          phone: cr.teacher?.phone
        },
        shortageCount: crShortageList.length,
        students: crShortageList
      });

      // Notify Teacher if email/phone exists
      if (cr.teacher) {
        totalNotifiedTeachers++;
        const teacherSubject = `📋 [Faculty Roster] ${crShortageList.length} Student(s) with <75% Shortage in ${cr.code}`;
        const teacherHtml = `
          <div style="font-family: Arial, sans-serif; background: #050814; color: #FFFFFF; padding: 24px; border-radius: 16px; border: 1px solid #B026FF;">
            <h2 style="color: #00F0FF; margin-top: 0;">📋 Subject Shortage Roster: ${cr.code} — ${cr.name}</h2>
            <p>Dear <strong>Prof. ${teacherName}</strong>,</p>
            <p>The on-demand institutional audit identified <strong>${crShortageList.length}</strong> student(s) below 75% attendance in your course:</p>
            <table style="width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 13px;">
              <thead>
                <tr style="background: #111836; color: #00F0FF; border-bottom: 2px solid #1A234A; text-align: left;">
                  <th style="padding: 10px; border: 1px solid #1A234A;">USN</th>
                  <th style="padding: 10px; border: 1px solid #1A234A;">Student Name</th>
                  <th style="padding: 10px; border: 1px solid #1A234A;">Contact Phone</th>
                  <th style="padding: 10px; border: 1px solid #1A234A;">Attended / Total</th>
                  <th style="padding: 10px; border: 1px solid #1A234A;">Attendance %</th>
                  <th style="padding: 10px; border: 1px solid #1A234A;">Recovery Classes</th>
                </tr>
              </thead>
              <tbody>
                ${crShortageList.map(st => `
                  <tr style="border-bottom: 1px solid #1A234A;">
                    <td style="padding: 8px 10px; font-family: monospace; color: #00F0FF;">${st.usn}</td>
                    <td style="padding: 8px 10px; font-weight: bold;">${st.name}</td>
                    <td style="padding: 8px 10px;">${st.phone}</td>
                    <td style="padding: 8px 10px;">${st.attended} / ${st.total}</td>
                    <td style="padding: 8px 10px; color: #FF0055; font-weight: bold;">${st.attendancePct}%</td>
                    <td style="padding: 8px 10px; color: #00FF9D; font-weight: bold;">${st.classesNeededFor75}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        `.trim();

        const teacherSms = `[FACULTY SHORTAGE REPORT] Prof. ${teacherName}: ${crShortageList.length} student(s) in ${cr.code} are below 75% attendance: ${crShortageList.map(s => `${s.usn} (${s.attendancePct}%)`).slice(0, 4).join(', ')}. Full report dispatched to your Gmail.`;

        dispatchDualChannelAlert({
          email: cr.teacher.email,
          phone: cr.teacher.phone,
          subject: teacherSubject,
          htmlBody: teacherHtml,
          smsText: teacherSms
        });

        if (cr.teacherId) {
          await prisma.reminderNotification.create({
            data: {
              recipientId: cr.teacherId,
              classroomId: cr.id,
              title: `Subject Shortage: ${crShortageList.length} Students <75% in ${cr.code}`,
              message: `${crShortageList.length} student(s) in ${cr.code} have <75% attendance. Detailed roster sent to your registered Gmail & Phone SMS.`,
              category: 'ATTENDANCE_ALERT',
              sentToInApp: true,
              sentToGmail: Boolean(cr.teacher.email),
              gmailDeliveryStatus: 'DELIVERED'
            }
          });
        }
      }
    }
  }

  res.status(200).json({
    success: true,
    message: `Scanned all subjects: Dispatched instant alerts to ${totalAlertedStudents} student(s) and ${totalNotifiedTeachers} faculty member(s) via Gmail & SMS.`,
    data: {
      totalAlertedStudents,
      totalNotifiedTeachers,
      shortagesBySubject
    }
  });
});

// @desc    Get detailed student attendance telemetry
// @route   GET /api/attendance/student/:studentId?
// @access  Private (Students can strictly ONLY access their own attendance)
export const getStudentAttendance = asyncHandler(async (req, res) => {
  const targetId = req.user.role === 'STUDENT'
    ? req.user.id
    : (req.params.studentId || req.user.id);

  const student = await prisma.user.findFirst({
    where: {
      OR: [
        { id: targetId },
        { identifier: targetId.toUpperCase() },
        { email: targetId.toLowerCase() }
      ]
    },
    include: {
      attendanceRecords: {
        include: {
          classroom: { select: { code: true, name: true, credits: true, teacher: { select: { name: true } } } },
          markedBy: { select: { name: true } }
        },
        orderBy: { date: 'desc' }
      }
    }
  });

  if (!student) {
    res.status(404);
    throw new Error('Student not found');
  }

  // Group by classroom
  const bySubject = {};
  student.attendanceRecords.forEach(r => {
    const code = r.classroom?.code || 'OTHER';
    if (!bySubject[code]) {
      bySubject[code] = {
        code,
        name: r.classroom?.name || code,
        credits: r.classroom?.credits || 3,
        total: 0,
        attended: 0,
        records: []
      };
    }
    bySubject[code].total += 1;
    if (r.status === 'PRESENT') {
      bySubject[code].attended += 1;
    }
    bySubject[code].records.push(r);
  });

  const subjectArray = Object.values(bySubject).map(sub => {
    const pct = sub.total > 0 ? Number(((sub.attended / sub.total) * 100).toFixed(1)) : 0;
    const isCritical = sub.total > 0 && pct < 75;
    const isWarning = sub.total > 0 && pct >= 75 && pct < 85;
    const recoveryNeeded = sub.total > 0 ? Math.max(0, Math.ceil((0.75 * sub.total - sub.attended) / 0.25)) : 0;

    return {
      ...sub,
      percentage: pct,
      isCritical,
      isWarning,
      recoveryNeeded
    };
  });

  // Overall calculations (no synthetic defaults when 0 sessions)
  const totalClasses = student.attendanceRecords.length;
  const attendedClasses = student.attendanceRecords.filter(r => r.status === 'PRESENT').length;
  const overallPercentage = totalClasses > 0 ? Number(((attendedClasses / totalClasses) * 100).toFixed(1)) : 0;

  res.status(200).json({
    success: true,
    data: {
      studentName: student.name,
      usn: student.identifier,
      overallPercentage,
      totalClasses,
      attendedClasses,
      isCriticalShortage: totalClasses > 0 && overallPercentage < 75,
      isWarning: totalClasses > 0 && overallPercentage >= 75 && overallPercentage < 85,
      recoveryNeeded: totalClasses > 0 ? Math.max(0, Math.ceil((0.75 * totalClasses - attendedClasses) / 0.25)) : 0,
      subjects: subjectArray
    }
  });
});

// @desc    Mark single student Present/Absent immediately; sends instant Gmail when marked Absent
// @route   POST /api/attendance/mark-single
// @access  Private (Teacher, Admin)
export const markSingleStudentAttendance = asyncHandler(async (req, res) => {
  const { classroomId, studentId, usn, date, session = 'Live Session', status = 'ABSENT' } = req.body;

  if (!classroomId || (!studentId && !usn)) {
    res.status(400);
    throw new Error('classroomId and student USN/ID are required');
  }

  const classroom = await prisma.subjectClassroom.findFirst({
    where: { OR: [{ id: classroomId }, { code: String(classroomId).toUpperCase() }] },
    include: { teacher: true }
  });

  if (!classroom) {
    res.status(404);
    throw new Error('Subject classroom not found');
  }

  const student = await prisma.user.findFirst({
    where: {
      OR: [
        { id: studentId || '' },
        { identifier: String(usn || '').toUpperCase() },
        { email: String(usn || '').toLowerCase() }
      ]
    }
  });

  if (!student) {
    res.status(404);
    throw new Error('Student not found');
  }

  const sessionDate = date || new Date().toISOString().split('T')[0];
  const targetStatus = String(status).toUpperCase() === 'PRESENT' ? 'PRESENT' : 'ABSENT';

  // Upsert today's record for the exact session slot so toggling Present <-> Absent doesn't duplicate
  const existing = await prisma.attendanceRecord.findFirst({
    where: {
      studentId: student.id,
      classroomId: classroom.id,
      date: sessionDate,
      session
    }
  });

  let record;
  if (existing) {
    record = await prisma.attendanceRecord.update({
      where: { id: existing.id },
      data: {
        status: targetStatus,
        markedById: req.user.id
      }
    });
  } else {
    record = await prisma.attendanceRecord.create({
      data: {
        studentId: student.id,
        classroomId: classroom.id,
        date: sessionDate,
        session,
        status: targetStatus,
        markedById: req.user.id
      }
    });
  }

  const allStudentRecords = await prisma.attendanceRecord.findMany({
    where: { studentId: student.id, classroomId: classroom.id }
  });

  const totalClasses = allStudentRecords.length;
  const attendedClasses = allStudentRecords.filter(r => r.status === 'PRESENT').length;
  const attendancePct = totalClasses > 0 ? Number(((attendedClasses / totalClasses) * 100).toFixed(1)) : 100;
  const isBelow75 = attendancePct < 75;
  const classesNeededFor75 = isBelow75 ? calculateClassesNeeded(attendedClasses, totalClasses) : 0;
  const exactNotice = `${student.name}, ${student.identifier} is absent for this particular ${classroom.name} class`;

  let gmailDispatched = false;
  let shortageAlertSent = false;

  if (targetStatus === 'ABSENT') {
    const emailSubject = `⚠️ Absent Notification: ${student.name} (${student.identifier}) — ${classroom.name} (${classroom.code})`;
    const emailHtml = `
      <div style="font-family: Arial, sans-serif; background: #050814; color: #FFFFFF; padding: 24px; border-radius: 16px; border: 2px solid #FF0055;">
        <h2 style="color: #FF0055; margin-top: 0;">⚠️ Instant Class Absence Notification</h2>
        <p style="font-size: 15px; background: #111836; padding: 14px; border-radius: 10px; border-left: 4px solid #FF0055;">
          <strong>${exactNotice}</strong>
        </p>
        <div style="background: #0B1026; padding: 16px; border-radius: 12px; border: 1px solid #1A234A; margin: 16px 0; font-size: 13px;">
          <p style="margin: 4px 0;">📚 <strong>Subject:</strong> ${classroom.code} — ${classroom.name}</p>
          <p style="margin: 4px 0;">📅 <strong>Date &amp; Session:</strong> ${sessionDate} (${session})</p>
          <p style="margin: 4px 0;">👨‍🏫 <strong>Marked By:</strong> ${req.user?.name || classroom.teacher?.name || 'Faculty Instructor'}</p>
          <p style="margin: 4px 0;">📊 <strong>Updated Subject Attendance:</strong> ${attendedClasses} / ${totalClasses} classes (<strong style="color: ${isBelow75 ? '#FF0055' : '#00FF9D'};">${attendancePct}%</strong>)</p>
          ${isBelow75 ? `<p style="margin: 8px 0 0; color: #FF0055;">🚨 <strong>EXAM &amp; TEST INELIGIBILITY NOTICE (&lt;75%):</strong> Your attendance in ${classroom.name} is ${attendancePct}% (&lt;75%). You are <strong>NOT eligible to attend Tests and External Exams</strong> until you attend the next <strong>${classesNeededFor75}</strong> consecutive classes.</p>` : ''}
        </div>
        <p style="color: #94A3B8; font-size: 12px;">Dispatched immediately when marked Absent via Smart Student Tracker Notification System.</p>
      </div>
    `.trim();

    const smsText = `[ABSENT ALERT] ${exactNotice} (${classroom.code}, ${sessionDate}). Attendance: ${attendedClasses}/${totalClasses} (${attendancePct}%).${isBelow75 ? ` NOT ELIGIBLE FOR TESTS & EXAMS (<75%). Attend next ${classesNeededFor75} classes.` : ''}`;

    dispatchDualChannelAlert({
      email: student.email,
      phone: student.phone,
      subject: emailSubject,
      htmlBody: emailHtml,
      smsText
    });
    gmailDispatched = Boolean(student.email);
    shortageAlertSent = isBelow75;

    await prisma.reminderNotification.create({
      data: {
        recipientId: student.id,
        classroomId: classroom.id,
        title: `Absent Alert: ${classroom.name} (${classroom.code})`,
        message: `${exactNotice} on ${sessionDate}. Subject attendance: ${attendancePct}% (${attendedClasses}/${totalClasses}).${isBelow75 ? ' Status: Below 75% — Not eligible for Tests & Exams.' : ''}`,
        category: 'ATTENDANCE_ALERT',
        sentToInApp: true,
        sentToGmail: Boolean(student.email),
        gmailDeliveryStatus: 'DELIVERED'
      }
    });
  }

  res.status(200).json({
    success: true,
    message: targetStatus === 'ABSENT'
      ? `✉️ Instant Gmail sent to ${student.email}: "${exactNotice}"`
      : `✓ Marked ${student.name} (${student.identifier}) Present in ${classroom.code}`,
    data: {
      recordId: record.id,
      usn: student.identifier,
      name: student.name,
      email: student.email,
      subjectCode: classroom.code,
      subjectName: classroom.name,
      status: targetStatus,
      attended: attendedClasses,
      total: totalClasses,
      attendancePct,
      isBelow75,
      classesNeededFor75,
      gmailDispatched,
      shortageAlertSent,
      exactNotice
    }
  });
});

// @desc    Add a custom attendance record (Admin / Teacher)
// @route   POST /api/attendance/record
// @access  Private (Admin, Teacher)
export const createAttendanceRecord = asyncHandler(async (req, res) => {
  const { usn, studentId, subjectCode, classroomId, date, session = 'Morning', status = 'PRESENT' } = req.body;

  const student = await prisma.user.findFirst({
    where: {
      OR: [
        { id: studentId || '' },
        { identifier: String(usn || '').trim().toUpperCase() },
        { email: String(usn || '').trim().toLowerCase() }
      ]
    }
  });
  if (!student) {
    res.status(404);
    throw new Error('Student not found');
  }

  const classroom = await prisma.subjectClassroom.findFirst({
    where: {
      OR: [
        { id: classroomId || '' },
        { code: String(subjectCode || '').trim().toUpperCase() }
      ]
    }
  });
  if (!classroom) {
    res.status(404);
    throw new Error('Subject classroom not found');
  }

  const validStatuses = ['PRESENT', 'ABSENT', 'LATE'];
  const cleanStatus = validStatuses.includes(String(status).toUpperCase()) ? String(status).toUpperCase() : 'PRESENT';
  const sessionDate = date || new Date().toISOString().split('T')[0];

  const created = await prisma.attendanceRecord.create({
    data: {
      studentId: student.id,
      classroomId: classroom.id,
      date: String(sessionDate).trim(),
      session: String(session || 'Morning').trim(),
      status: cleanStatus,
      markedById: req.user.id
    },
    include: { classroom: true, student: true }
  });

  res.status(201).json({
    success: true,
    message: `Added ${cleanStatus} attendance record for ${student.identifier} in ${classroom.code} (${sessionDate}).`,
    data: created
  });
});

// @desc    Update a specific attendance record by ID (Admin / Teacher)
// @route   PUT /api/attendance/record/:id
// @access  Private (Admin, Teacher)
export const updateAttendanceRecord = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status, date, session } = req.body;

  const existing = await prisma.attendanceRecord.findUnique({
    where: { id },
    include: { classroom: true, student: true }
  });

  if (!existing) {
    res.status(404);
    throw new Error('Attendance record not found');
  }

  const validStatuses = ['PRESENT', 'ABSENT', 'LATE'];
  const nextStatus = status && validStatuses.includes(String(status).toUpperCase())
    ? String(status).toUpperCase()
    : existing.status;

  const updated = await prisma.attendanceRecord.update({
    where: { id },
    data: {
      status: nextStatus,
      date: date !== undefined ? String(date).trim() : undefined,
      session: session !== undefined ? String(session).trim() : undefined,
      markedById: req.user.id
    },
    include: { classroom: true, student: true }
  });

  res.status(200).json({
    success: true,
    message: `Updated attendance record for ${updated.student?.identifier || 'student'} in ${updated.classroom?.code || 'course'} to ${updated.status}.`,
    data: updated
  });
});

// @desc    Delete a specific attendance record by ID (Admin)
// @route   DELETE /api/attendance/record/:id
// @access  Private (Admin)
export const deleteAttendanceRecord = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const existing = await prisma.attendanceRecord.findUnique({ where: { id } });

  if (!existing) {
    res.status(404);
    throw new Error('Attendance record not found');
  }

  await prisma.attendanceRecord.delete({ where: { id } });
  res.status(200).json({
    success: true,
    message: 'Attendance record deleted successfully.'
  });
});
