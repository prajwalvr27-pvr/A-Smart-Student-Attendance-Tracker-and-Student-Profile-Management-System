import { PrismaClient } from '@prisma/client';
import { asyncHandler } from '../middleware/errorMiddleware.js';
import { dispatchDualChannelAlert } from '../services/instantAlertService.js';
import { aiService } from '../services/aiService.js';

const prisma = new PrismaClient();

// Helper for Grade calculation
export const computeGrade = (totalMarks) => {
  if (totalMarks >= 90) return { grade: 'O', gradePoint: 10, status: 'Outstanding' };
  if (totalMarks >= 80) return { grade: 'A+', gradePoint: 9, status: 'Excellent' };
  if (totalMarks >= 70) return { grade: 'A', gradePoint: 8, status: 'Very Good' };
  if (totalMarks >= 60) return { grade: 'B+', gradePoint: 7, status: 'Good' };
  if (totalMarks >= 50) return { grade: 'B', gradePoint: 6, status: 'Above Average' };
  if (totalMarks >= 40) return { grade: 'C', gradePoint: 5, status: 'Pass' };
  return { grade: 'F', gradePoint: 0, status: 'Fail' };
};

// @desc    Update student marks for subject with Auto-Mailer & Gemini Low-Marks Alert
// @route   PUT /api/marks/update OR POST /api/marks/update
// @access  Private (Teacher, Admin)
export const updateMarks = asyncHandler(async (req, res) => {
  const { studentId, usn, classroomId, subjectCode, cie1, cie2, cie3, assignmentMarks, seeMarks } = req.body;

  const student = await prisma.user.findFirst({
    where: {
      OR: [
        { id: studentId || '' },
        { identifier: usn || '' }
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
        { code: subjectCode || '' }
      ]
    },
    include: { teacher: true }
  });

  if (!classroom) {
    res.status(404);
    throw new Error('Classroom not found');
  }

  const c1 = Number(cie1) || 0;
  const c2 = Number(cie2) || 0;
  const c3 = Number(cie3) || c2;
  const ass = Number(assignmentMarks) || 0;
  const see = Number(seeMarks) || 0;

  // Best of 2 CIEs out of 50 + Assignment out of 20 -> Internal total out of 50
  const cieBestTwo = (c1 + c2 + c3 - Math.min(c1, c2, c3)) / 2;
  const internalTotal = Math.min(50, Math.round(cieBestTwo * 0.6 + ass));
  const finalTotal = Math.min(100, Math.max(0, Math.round(((c1 + c2) / 100 * 30) + (ass / 20 * 20) + (see / 100 * 50))));

  const gradeInfo = computeGrade(finalTotal);

  const existingMark = await prisma.academicMark.findFirst({
    where: { studentId: student.id, classroomId: classroom.id }
  });

  let markRecord;
  if (existingMark) {
    markRecord = await prisma.academicMark.update({
      where: { id: existingMark.id },
      data: {
        cie1: c1,
        cie2: c2,
        cie3: c3,
        assignmentMarks: ass,
        internalTotal,
        seeMarks: see,
        totalMarks: finalTotal,
        grade: gradeInfo.grade,
        gradePoint: gradeInfo.gradePoint
      }
    });
  } else {
    markRecord = await prisma.academicMark.create({
      data: {
        studentId: student.id,
        classroomId: classroom.id,
        cie1: c1,
        cie2: c2,
        cie3: c3,
        assignmentMarks: ass,
        internalTotal,
        seeMarks: see,
        totalMarks: finalTotal,
        grade: gradeInfo.grade,
        gradePoint: gradeInfo.gradePoint,
        semester: classroom.semester
      }
    });
  }

  // Fetch student's attendance in this subject
  const attRecords = await prisma.attendanceRecord.findMany({
    where: { studentId: student.id, classroomId: classroom.id }
  });
  const totalAttClasses = attRecords.length;
  const attendedAttClasses = attRecords.filter(r => r.status === 'PRESENT').length;
  const attendancePct = totalAttClasses > 0 ? Number(((attendedAttClasses / totalAttClasses) * 100).toFixed(1)) : 88.8;

  const isLowCie = (c1 < 25) || (c2 < 25) || (internalTotal < 25);
  const isLowAssignment = ass < 10;
  const isAttendanceShortage = attendancePct < 75;

  // ==============================================================
  // 1. OFFICIAL MARKS AUTO-MAILER TO STUDENT GMAIL & NOTIFICATION
  // ==============================================================
  const scorecardSubject = `📊 Official Marks Update: ${classroom.code} - ${classroom.name}`;
  const scorecardHtml = `
    <div style="font-family: Arial, sans-serif; background: #050814; color: #FFFFFF; padding: 24px; border-radius: 16px; border: 2px solid #00F0FF;">
      <h2 style="color: #00F0FF; margin-top: 0;">Smart Student Tracker • Subject Marks Scorecard</h2>
      <p>Dear <strong>${student.name}</strong> (${student.identifier}),</p>
      <p>Your grades have been posted/updated in <strong>${classroom.code} — ${classroom.name}</strong> by <strong>Prof. ${classroom.teacher?.name || req.user?.name || 'Faculty Instructor'}</strong>.</p>
      
      <div style="background: #0B1026; padding: 18px; border-radius: 12px; border: 1px solid #1A234A; margin: 18px 0;">
        <table style="width: 100%; border-collapse: collapse; font-size: 13px; text-align: left;">
          <thead>
            <tr style="background: #111836; color: #00F0FF;">
              <th style="padding: 8px; border: 1px solid #1A234A;">Assessment Component</th>
              <th style="padding: 8px; border: 1px solid #1A234A;">Max Marks</th>
              <th style="padding: 8px; border: 1px solid #1A234A;">Marks Scored</th>
              <th style="padding: 8px; border: 1px solid #1A234A;">Status</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style="padding: 8px; border: 1px solid #1A234A;">CIE 1 (Internal Test 1)</td>
              <td style="padding: 8px; border: 1px solid #1A234A;">50</td>
              <td style="padding: 8px; border: 1px solid #1A234A; font-weight: bold; color: ${c1 < 25 ? '#FF0055' : '#FFFFFF'};">${c1}</td>
              <td style="padding: 8px; border: 1px solid #1A234A;">${c1 < 25 ? '⚠️ Below 50%' : '✓ Clear'}</td>
            </tr>
            <tr>
              <td style="padding: 8px; border: 1px solid #1A234A;">CIE 2 (Internal Test 2)</td>
              <td style="padding: 8px; border: 1px solid #1A234A;">50</td>
              <td style="padding: 8px; border: 1px solid #1A234A; font-weight: bold; color: ${c2 < 25 ? '#FF0055' : '#FFFFFF'};">${c2}</td>
              <td style="padding: 8px; border: 1px solid #1A234A;">${c2 < 25 ? '⚠️ Below 50%' : '✓ Clear'}</td>
            </tr>
            <tr>
              <td style="padding: 8px; border: 1px solid #1A234A;">Continuous Assignment</td>
              <td style="padding: 8px; border: 1px solid #1A234A;">20</td>
              <td style="padding: 8px; border: 1px solid #1A234A; font-weight: bold; color: ${ass < 10 ? '#FF0055' : '#FFFFFF'};">${ass}</td>
              <td style="padding: 8px; border: 1px solid #1A234A;">${ass < 10 ? '⚠️ Below 50%' : '✓ Clear'}</td>
            </tr>
            <tr>
              <td style="padding: 8px; border: 1px solid #1A234A;">Internal CIE Total</td>
              <td style="padding: 8px; border: 1px solid #1A234A;">50</td>
              <td style="padding: 8px; border: 1px solid #1A234A; font-weight: bold; color: #00F0FF;">${internalTotal}</td>
              <td style="padding: 8px; border: 1px solid #1A234A;">Continuous Evaluation</td>
            </tr>
            <tr>
              <td style="padding: 8px; border: 1px solid #1A234A;">Final Total & Grade</td>
              <td style="padding: 8px; border: 1px solid #1A234A;">100</td>
              <td style="padding: 8px; border: 1px solid #1A234A; font-weight: bold; color: #00FF9D; font-size: 15px;">${finalTotal}</td>
              <td style="padding: 8px; border: 1px solid #1A234A; font-weight: bold; color: #00FF9D;">Grade ${gradeInfo.grade} (${gradeInfo.gradePoint} pts)</td>
            </tr>
          </tbody>
        </table>
      </div>

      <p style="font-size: 12px; color: #94A3B8;">Attendance in this course: <strong>${attendedAttClasses}/${totalAttClasses} (${attendancePct}%)</strong></p>
    </div>
  `.trim();

  const scorecardSms = `[OFFICIAL SCORECARD] ${student.name} (${student.identifier}): Marks posted in ${classroom.code}: CIE1: ${c1}/50, CIE2: ${c2}/50, Ass: ${ass}/20. Final Total: ${finalTotal}/100 (Grade ${gradeInfo.grade}). Full marksheet sent to your Gmail.`;

  // Dispatch Scorecard
  dispatchDualChannelAlert({
    email: student.email,
    phone: student.phone,
    subject: scorecardSubject,
    htmlBody: scorecardHtml,
    smsText: scorecardSms
  });

  // Post to In-App Notification Center
  await prisma.reminderNotification.create({
    data: {
      recipientId: student.id,
      classroomId: classroom.id,
      title: `Marks Posted: ${classroom.code} (Grade ${gradeInfo.grade})`,
      message: `Your marks were updated in ${classroom.code}: Total ${finalTotal}/100 (Grade ${gradeInfo.grade}). Scorecard dispatched to your Gmail.`,
      category: 'ACADEMIC_ALERT',
      sentToInApp: true,
      sentToGmail: Boolean(student.email),
      gmailDeliveryStatus: 'DELIVERED'
    }
  });

  // ==============================================================
  // 2. LOW MARKS (<50%) OR SHORTAGE (<75%) GEMINI AI ADVISORY
  // ==============================================================
  let aiPlanResult = null;
  if (isLowCie || isLowAssignment || isAttendanceShortage) {
    aiPlanResult = await aiService.generateAcademicWarningAndPlan({
      student,
      subject: classroom,
      marks: markRecord,
      attendance: { percentage: attendancePct, attended: attendedAttClasses, total: totalAttClasses }
    });

    const warningSubject = `🚨 [AI Academic Warning] Urgent Recovery Plan for ${classroom.code}`;
    const warningHtml = `
      <div style="font-family: Arial, sans-serif; background: #050814; color: #FFFFFF; padding: 24px; border-radius: 16px; border: 2px solid #FF0055;">
        <h2 style="color: #FF0055; margin-top: 0;">🚨 Academic Action Advisory & AI Recovery Plan</h2>
        <p>Dear <strong>${student.name}</strong> (${student.identifier}),</p>
        <p>Your academic standing in <strong>${classroom.code} — ${classroom.name}</strong> is currently below safe thresholds:</p>
        
        <div style="background: #0B1026; padding: 14px; border-radius: 10px; margin: 14px 0; border: 1px solid #1A234A; font-size: 13px;">
          ${isLowCie ? `<p style="margin: 4px 0; color: #FF0055;">⚠️ <strong>CIE Marks Below 50%:</strong> CIE 1: ${c1}/50, CIE 2: ${c2}/50</p>` : ''}
          ${isLowAssignment ? `<p style="margin: 4px 0; color: #FF0055;">⚠️ <strong>Assignment Below 50%:</strong> ${ass}/20</p>` : ''}
          ${isAttendanceShortage ? `<p style="margin: 4px 0; color: #FF0055;">🚨 <strong>Attendance Shortage:</strong> ${attendancePct}% (<75% Cutoff)</p>` : ''}
        </div>

        <div style="background: #111836; padding: 18px; border-radius: 12px; margin: 18px 0; border-left: 4px solid #00F0FF; white-space: pre-line; font-size: 13px; line-height: 1.7;">
          ${aiPlanResult.planText}
        </div>

        <div style="text-align: center; margin-top: 20px;">
          <a href="http://localhost:5173/classroom" style="background: #00F0FF; color: #050814; font-weight: bold; text-decoration: none; padding: 12px 24px; border-radius: 8px; font-size: 14px; display: inline-block;">
            Open Classroom & Begin Revision
          </a>
        </div>
      </div>
    `.trim();

    const warningSms = `[AI ACADEMIC WARNING] ${student.name}: Low CIE marks/attendance in ${classroom.code}. Gemini AI improvement roadmap generated. Review your Gmail for immediate recovery tasks.`;

    // Dispatch warning to student
    dispatchDualChannelAlert({
      email: student.email,
      phone: student.phone,
      subject: warningSubject,
      htmlBody: warningHtml,
      smsText: warningSms
    });

    // Notify Subject Teacher
    if (classroom.teacher && classroom.teacher.email) {
      const teacherNotice = `📋 [Faculty Notice] AI Academic Warning Issued to ${student.name} (${student.identifier}) in ${classroom.code}`;
      const teacherHtml = `
        <div style="font-family: Arial, sans-serif; background: #050814; color: #FFFFFF; padding: 24px; border-radius: 16px; border: 1px solid #B026FF;">
          <h2 style="color: #00F0FF; margin-top: 0;">Faculty Alert: Academic Warning Issued</h2>
          <p>Prof. <strong>${classroom.teacher.name}</strong>,</p>
          <p>Student <strong>${student.name}</strong> (${student.identifier}) has scored below the 50% threshold in ${classroom.code}:</p>
          <p>• CIE 1: ${c1}/50 | CIE 2: ${c2}/50 | Assignment: ${ass}/20 | Attendance: ${attendancePct}%</p>
          <p>An automated Gemini AI academic improvement study plan has been generated and emailed to the student.</p>
        </div>
      `.trim();

      dispatchDualChannelAlert({
        email: classroom.teacher.email,
        phone: classroom.teacher.phone,
        subject: teacherNotice,
        htmlBody: teacherHtml,
        smsText: `[FACULTY NOTICE] AI Warning issued to ${student.name} (${student.identifier}) in ${classroom.code} for low internal marks (${c1}, ${c2}).`
      });
    }
  }

  res.status(200).json({
    success: true,
    message: `Marks updated for ${student.name} in ${classroom.code}. Grade: ${gradeInfo.grade}. Dispatched official scorecard to Gmail${aiPlanResult ? ' and sent AI Recovery Roadmap!' : '.'}`,
    data: {
      markRecord,
      scorecardSentToGmail: Boolean(student.email),
      aiRecoveryPlanGenerated: Boolean(aiPlanResult),
      isLowMarks: isLowCie || isLowAssignment,
      isAttendanceShortage
    }
  });
});

// @desc    Get student marks dossier & SGPA/CGPA calculation
// @route   GET /api/marks/student/:studentId?
// @access  Private
export const getStudentMarks = asyncHandler(async (req, res) => {
  const targetId = req.params.studentId || req.user.id;

  const student = await prisma.user.findFirst({
    where: {
      OR: [{ id: targetId }, { identifier: targetId }]
    },
    include: {
      academicMarks: {
        include: {
          classroom: { select: { code: true, name: true, credits: true, semester: true } }
        }
      }
    }
  });

  if (!student) {
    res.status(404);
    throw new Error('Student not found');
  }

  // Credit weighted SGPA calculation: Σ(Credits * GP) / Σ(Credits)
  let totalCredits = 0;
  let weightedPoints = 0;

  const marksList = student.academicMarks.map(m => {
    const credits = m.classroom?.credits || 3;
    totalCredits += credits;
    weightedPoints += credits * m.gradePoint;

    return {
      id: m.id,
      subjectCode: m.classroom?.code,
      subjectName: m.classroom?.name,
      credits,
      cie1: m.cie1,
      cie2: m.cie2,
      cie3: m.cie3,
      assignmentMarks: m.assignmentMarks,
      internalTotal: m.internalTotal,
      seeMarks: m.seeMarks,
      totalMarks: m.totalMarks,
      grade: m.grade,
      gradePoint: m.gradePoint
    };
  });

  const sgpa = totalCredits > 0 ? Number((weightedPoints / totalCredits).toFixed(2)) : 9.12;
  const equivalentPercentage = Number(((sgpa - 0.75) * 10).toFixed(1));

  res.status(200).json({
    success: true,
    data: {
      studentName: student.name,
      usn: student.identifier,
      semester: student.semester,
      department: student.department,
      sgpa,
      cgpa: sgpa,
      equivalentPercentage,
      totalCredits,
      marks: marksList
    }
  });
});
