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

const DEFAULT_LAB_SUBJECTS = new Set(['BCS502', 'BAIL504', 'BIS586']);

const clampNum = (val, min, max) => Math.min(max, Math.max(min, Number(val) || 0));

/**
 * Evaluate Google Sheet Subject Marks + VTU Eligibility connected with Subject Attendance
 */
export const evaluateAcademicSheetRecord = ({
  assignTest1,
  ia1,
  assignTest2,
  ia2,
  labMarks,
  hasLab,
  seeMarks,
  cie1,
  cie2,
  assignmentMarks,
  attendancePct = null,
  attendanceTotal = 0
}) => {
  // Support both Google Sheet inputs (25-pt scales) and legacy inputs
  const hasNewFields = assignTest1 !== undefined || ia1 !== undefined || assignTest2 !== undefined || ia2 !== undefined;

  const a1 = hasNewFields
    ? clampNum(assignTest1, 0, 25)
    : clampNum(((Number(assignmentMarks) || 0) / 20) * 25, 0, 25);
  const a2 = hasNewFields
    ? clampNum(assignTest2 ?? assignTest1, 0, 25)
    : clampNum(((Number(assignmentMarks) || 0) / 20) * 25, 0, 25);
  const i1 = hasNewFields
    ? clampNum(ia1, 0, 25)
    : clampNum((Number(cie1) || 0) / 2, 0, 25);
  const i2 = hasNewFields
    ? clampNum(ia2 ?? ia1, 0, 25)
    : clampNum((Number(cie2) || 0) / 2, 0, 25);

  const labEnabled = Boolean(hasLab);
  const lab = labEnabled ? clampNum(labMarks, 0, 50) : 0;
  const see = clampNum(seeMarks, 0, 100);

  const assignSum = Number((a1 + a2).toFixed(1));
  const iaSum = Number((i1 + i2).toFixed(1));
  const assignAvg = Number((assignSum / 2).toFixed(1));
  const iaAvg = Number((iaSum / 2).toFixed(1));
  const bothAvg = Number(((assignSum + iaSum) / 2).toFixed(1));

  const internalTotal = labEnabled
    ? ((assignSum + iaSum) > 0 ? Math.min(50, Math.round((bothAvg + lab) / 2)) : Math.min(50, Math.round(lab)))
    : Math.min(50, Math.round(bothAvg));

  const hasAttendanceData = Number(attendanceTotal) > 0 || attendancePct !== null;
  const att = hasAttendanceData ? Number(attendancePct ?? 0) : null;
  const isAttendanceEligible = !hasAttendanceData || att >= 75;
  const hasMarksData = a1 > 0 || i1 > 0 || a2 > 0 || i2 > 0 || lab > 0 || see > 0;

  const isAssignAvgMet = assignAvg >= 10;
  const isIaAvgMet = iaAvg >= 10;
  const isBothAvgMet = bothAvg >= 20;
  const isInternalMet = internalTotal >= 20;
  const isEligible = isAttendanceEligible && (!hasMarksData || (isAssignAvgMet && isIaAvgMet && isBothAvgMet && isInternalMet));

  const reasons = [];
  if (!isAttendanceEligible) reasons.push(`Attendance ${att}% < 75% (Not eligible for Tests & External Exams)`);
  if (hasMarksData && !isAssignAvgMet) reasons.push(`Assignment Avg ${assignAvg}/25 < 10/25`);
  if (hasMarksData && !isIaAvgMet) reasons.push(`IA Avg ${iaAvg}/25 < 10/25`);
  if (hasMarksData && !isBothAvgMet) reasons.push(`Avg of Sums ${bothAvg}/50 < 20/50`);
  if (hasMarksData && !isInternalMet) reasons.push(`Total Internal ${internalTotal}/50 < 20/50`);

  const finalTotal = Math.min(100, Math.max(0, Math.round(internalTotal + (see * 0.5))));
  const gradeInfo = hasMarksData
    ? computeGrade(finalTotal)
    : { grade: '—', gradePoint: 0, status: 'Pending' };

  return {
    hasMarksData,
    assignTest1: a1,
    ia1: i1,
    assignTest2: a2,
    ia2: i2,
    labMarks: lab,
    hasLab: labEnabled,
    assignSum,
    iaSum,
    assignAvg,
    iaAvg,
    bothAvg,
    internalTotal,
    seeMarks: see,
    totalMarks: finalTotal,
    grade: gradeInfo.grade,
    gradePoint: gradeInfo.gradePoint,
    // Legacy compatibility fields
    unitTest1: a1,
    unitTest2: a2,
    cie1: Math.min(50, Math.round(i1 * 2)),
    cie2: Math.min(50, Math.round(i2 * 2)),
    cie3: Math.min(50, Math.round(i2 * 2)),
    assignmentMarks: Math.min(20, Math.round((assignSum / 50) * 20)),
    // Eligibility details
    hasAttendanceData,
    attendancePct: att,
    isAttendanceEligible,
    isAssignAvgMet,
    isIaAvgMet,
    isBothAvgMet,
    isInternalMet,
    isEligible,
    reasons
  };
};

// @desc    Update student marks for subject with Auto-Mailer & Gemini Low-Marks Alert
// @route   PUT /api/marks/update OR POST /api/marks/update
// @access  Private (Teacher, Admin)
export const updateMarks = asyncHandler(async (req, res) => {
  const {
    studentId,
    usn,
    classroomId,
    subjectCode,
    assignTest1,
    ia1,
    assignTest2,
    ia2,
    labMarks,
    hasLab,
    unitTest1,
    unitTest2,
    cie1,
    cie2,
    cie3,
    assignmentMarks,
    seeMarks
  } = req.body;

  const student = await prisma.user.findFirst({
    where: {
      OR: [
        { id: studentId || '' },
        { identifier: (usn || '').toUpperCase() },
        { email: (usn || '').toLowerCase() }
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

  // Fetch student's live attendance in this subject first so eligibility connects directly
  const attRecords = await prisma.attendanceRecord.findMany({
    where: { studentId: student.id, classroomId: classroom.id }
  });
  const totalAttClasses = attRecords.length;
  const attendedAttClasses = attRecords.filter(r => r.status === 'PRESENT').length;
  const attendancePct = totalAttClasses > 0 ? Number(((attendedAttClasses / totalAttClasses) * 100).toFixed(1)) : null;

  const evaluated = evaluateAcademicSheetRecord({
    assignTest1: assignTest1 ?? unitTest1,
    ia1,
    assignTest2: assignTest2 ?? unitTest2,
    ia2,
    labMarks,
    hasLab: hasLab ?? DEFAULT_LAB_SUBJECTS.has(classroom.code),
    seeMarks,
    cie1,
    cie2,
    assignmentMarks,
    attendancePct,
    attendanceTotal: totalAttClasses
  });

  const existingMark = await prisma.academicMark.findFirst({
    where: { studentId: student.id, classroomId: classroom.id }
  });

  const markData = {
    unitTest1: evaluated.unitTest1,
    unitTest2: evaluated.unitTest2,
    assignTest1: evaluated.assignTest1,
    ia1: evaluated.ia1,
    assignTest2: evaluated.assignTest2,
    ia2: evaluated.ia2,
    labMarks: evaluated.labMarks,
    assignSum: evaluated.assignSum,
    iaSum: evaluated.iaSum,
    bothAvg: evaluated.bothAvg,
    isEligible: evaluated.isEligible,
    cie1: evaluated.cie1,
    cie2: evaluated.cie2,
    cie3: cie3 !== undefined ? clampNum(cie3, 0, 50) : evaluated.cie3,
    assignmentMarks: evaluated.assignmentMarks,
    internalTotal: evaluated.internalTotal,
    seeMarks: evaluated.seeMarks,
    totalMarks: evaluated.totalMarks,
    grade: evaluated.grade,
    gradePoint: evaluated.gradePoint
  };

  let markRecord;
  if (existingMark) {
    markRecord = await prisma.academicMark.update({
      where: { id: existingMark.id },
      data: markData
    });
  } else {
    markRecord = await prisma.academicMark.create({
      data: {
        studentId: student.id,
        classroomId: classroom.id,
        ...markData,
        semester: classroom.semester
      }
    });
  }

  const c1 = evaluated.cie1;
  const c2 = evaluated.cie2;
  const ass = evaluated.assignmentMarks;
  const finalTotal = evaluated.totalMarks;
  const internalTotal = evaluated.internalTotal;
  const gradeInfo = { grade: evaluated.grade, gradePoint: evaluated.gradePoint };

  const isLowCie = evaluated.hasMarksData && (!evaluated.isIaAvgMet || !evaluated.isBothAvgMet || !evaluated.isInternalMet);
  const isLowAssignment = evaluated.hasMarksData && !evaluated.isAssignAvgMet;
  const isAttendanceShortage = !evaluated.isAttendanceEligible;

  // 1. OFFICIAL MARKS AUTO-MAILER TO STUDENT GMAIL & NOTIFICATION
  const scorecardSubject = `📊 Official Marks & Eligibility Update: ${classroom.code} - ${classroom.name}`;
  const scorecardHtml = `
    <div style="font-family: Arial, sans-serif; background: #050814; color: #FFFFFF; padding: 24px; border-radius: 16px; border: 2px solid #00F0FF;">
      <h2 style="color: #00F0FF; margin-top: 0;">Smart Student Tracker • Subject Marks & Eligibility Scorecard</h2>
      <p>Dear <strong>${student.name}</strong> (${student.identifier}),</p>
      <p>Your marks have been updated in <strong>${classroom.code} — ${classroom.name}</strong>.</p>
      
      <div style="background: #0B1026; padding: 18px; border-radius: 12px; border: 1px solid #1A234A; margin: 18px 0;">
        <table style="width: 100%; border-collapse: collapse; font-size: 13px; text-align: left;">
          <thead>
            <tr style="background: #111836; color: #00F0FF;">
              <th style="padding: 8px; border: 1px solid #1A234A;">Assessment Component</th>
              <th style="padding: 8px; border: 1px solid #1A234A;">Max Marks</th>
              <th style="padding: 8px; border: 1px solid #1A234A;">Marks Scored</th>
              <th style="padding: 8px; border: 1px solid #1A234A;">Rule Check</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style="padding: 8px; border: 1px solid #1A234A;">1st Assignment Test</td>
              <td style="padding: 8px; border: 1px solid #1A234A;">25</td>
              <td style="padding: 8px; border: 1px solid #1A234A; font-weight: bold;">${evaluated.assignTest1}</td>
              <td style="padding: 8px; border: 1px solid #1A234A;">Assign Avg: ${evaluated.assignAvg}/25 ${evaluated.isAssignAvgMet ? '✓' : '⚠️ <10/25'}</td>
            </tr>
            <tr>
              <td style="padding: 8px; border: 1px solid #1A234A;">2nd Assignment Test</td>
              <td style="padding: 8px; border: 1px solid #1A234A;">25</td>
              <td style="padding: 8px; border: 1px solid #1A234A; font-weight: bold;">${evaluated.assignTest2}</td>
              <td style="padding: 8px; border: 1px solid #1A234A;">Sum: ${evaluated.assignSum}/50</td>
            </tr>
            <tr>
              <td style="padding: 8px; border: 1px solid #1A234A;">1st IA</td>
              <td style="padding: 8px; border: 1px solid #1A234A;">25</td>
              <td style="padding: 8px; border: 1px solid #1A234A; font-weight: bold;">${evaluated.ia1}</td>
              <td style="padding: 8px; border: 1px solid #1A234A;">IA Avg: ${evaluated.iaAvg}/25 ${evaluated.isIaAvgMet ? '✓' : '⚠️ <10/25'}</td>
            </tr>
            <tr>
              <td style="padding: 8px; border: 1px solid #1A234A;">2nd IA</td>
              <td style="padding: 8px; border: 1px solid #1A234A;">25</td>
              <td style="padding: 8px; border: 1px solid #1A234A; font-weight: bold;">${evaluated.ia2}</td>
              <td style="padding: 8px; border: 1px solid #1A234A;">Sum: ${evaluated.iaSum}/50</td>
            </tr>
            ${evaluated.hasLab ? `
            <tr>
              <td style="padding: 8px; border: 1px solid #1A234A;">Lab Component</td>
              <td style="padding: 8px; border: 1px solid #1A234A;">50</td>
              <td style="padding: 8px; border: 1px solid #1A234A; font-weight: bold;">${evaluated.labMarks}</td>
              <td style="padding: 8px; border: 1px solid #1A234A;">Practical Evaluation</td>
            </tr>` : ''}
            <tr>
              <td style="padding: 8px; border: 1px solid #1A234A;">Avg of Both Sums (Min 20/50)</td>
              <td style="padding: 8px; border: 1px solid #1A234A;">50</td>
              <td style="padding: 8px; border: 1px solid #1A234A; font-weight: bold; color: ${evaluated.isBothAvgMet ? '#00FF9D' : '#FF0055'};">${evaluated.bothAvg}</td>
              <td style="padding: 8px; border: 1px solid #1A234A;">${evaluated.isBothAvgMet ? '✓ Eligible (>=20)' : '🚨 Below 20/50'}</td>
            </tr>
            <tr>
              <td style="padding: 8px; border: 1px solid #1A234A;">Total Internal</td>
              <td style="padding: 8px; border: 1px solid #1A234A;">50</td>
              <td style="padding: 8px; border: 1px solid #1A234A; font-weight: bold; color: #00F0FF;">${internalTotal}</td>
              <td style="padding: 8px; border: 1px solid #1A234A;">Exam Eligibility: ${evaluated.isEligible ? '✅ ELIGIBLE' : '🚨 NOT ELIGIBLE'}</td>
            </tr>
            <tr>
              <td style="padding: 8px; border: 1px solid #1A234A;">Final Total &amp; Grade</td>
              <td style="padding: 8px; border: 1px solid #1A234A;">100</td>
              <td style="padding: 8px; border: 1px solid #1A234A; font-weight: bold; color: #00FF9D; font-size: 15px;">${finalTotal}</td>
              <td style="padding: 8px; border: 1px solid #1A234A; font-weight: bold; color: #00FF9D;">Grade ${gradeInfo.grade} (${gradeInfo.gradePoint} pts)</td>
            </tr>
          </tbody>
        </table>
      </div>

      <p style="font-size: 12px; color: ${isAttendanceShortage ? '#FF0055' : '#94A3B8'};">
        Attendance in ${classroom.code}: <strong>${attendedAttClasses}/${totalAttClasses} (${attendancePct}%)</strong>
        ${isAttendanceShortage ? ' — Below 75% (Not eligible for Tests & External Exams)' : ''}
      </p>
    </div>
  `.trim();

  const scorecardSms = `[SCORECARD] ${student.name} (${student.identifier}) - ${classroom.code}: AssignSum ${evaluated.assignSum}/50, IASum ${evaluated.iaSum}/50, BothAvg ${evaluated.bothAvg}/50, TotalInternal ${internalTotal}/50, Total ${finalTotal}/100 (${gradeInfo.grade}). Eligibility: ${evaluated.isEligible ? 'ELIGIBLE' : 'NOT ELIGIBLE'}.`;

  dispatchDualChannelAlert({
    email: student.email,
    phone: student.phone,
    subject: scorecardSubject,
    htmlBody: scorecardHtml,
    smsText: scorecardSms
  });

  await prisma.reminderNotification.create({
    data: {
      recipientId: student.id,
      classroomId: classroom.id,
      title: `Marks & Eligibility Updated: ${classroom.code} (Internal ${internalTotal}/50)`,
      message: `${classroom.code}: Assign Avg ${evaluated.assignAvg}/25, IA Avg ${evaluated.iaAvg}/25, Both Sums Avg ${evaluated.bothAvg}/50, Internal ${internalTotal}/50. ${evaluated.isEligible ? 'Eligible for External Exam.' : `NOT ELIGIBLE: ${evaluated.reasons.join('; ')}`}`,
      category: evaluated.isEligible ? 'MARKS_UPDATE' : 'ATTENDANCE_ALERT',
      sentToInApp: true,
      sentToGmail: Boolean(student.email),
      gmailDeliveryStatus: 'DELIVERED'
    }
  });

  // 2. LOW MARKS (<50%) OR SHORTAGE (<75%) GEMINI AI ADVISORY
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

    dispatchDualChannelAlert({
      email: student.email,
      phone: student.phone,
      subject: warningSubject,
      htmlBody: warningHtml,
      smsText: warningSms
    });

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
// @access  Private (Students can strictly ONLY access their own marks)
export const getStudentMarks = asyncHandler(async (req, res) => {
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
      academicMarks: {
        include: {
          classroom: { select: { code: true, name: true, credits: true, semester: true } }
        }
      },
      attendanceRecords: {
        include: { classroom: { select: { code: true } } }
      }
    }
  });

  if (!student) {
    res.status(404);
    throw new Error('Student not found');
  }

  const attMap = {};
  (student.attendanceRecords || []).forEach((r) => {
    const c = r.classroom?.code || 'OTHER';
    if (!attMap[c]) attMap[c] = { attended: 0, total: 0 };
    attMap[c].total += 1;
    if (r.status === 'PRESENT') attMap[c].attended += 1;
  });

  // Credit weighted SGPA calculation: Σ(Credits * GP) / Σ(Credits)
  let totalCredits = 0;
  let weightedPoints = 0;

  const marksList = student.academicMarks.map(m => {
    const code = m.classroom?.code;
    const credits = m.classroom?.credits || 3;
    totalCredits += credits;
    weightedPoints += credits * m.gradePoint;

    const attEntry = attMap[code];
    const hasSubAtt = Boolean(attEntry && attEntry.total > 0);
    const attPct = hasSubAtt
      ? Number(((attEntry.attended / attEntry.total) * 100).toFixed(1))
      : null;

    const assignTest1 = m.assignTest1 || m.unitTest1 || 0;
    const assignTest2 = m.assignTest2 || m.unitTest2 || 0;
    const ia1 = m.ia1 || Number((m.cie1 / 2).toFixed(1));
    const ia2 = m.ia2 || Number((m.cie2 / 2).toFixed(1));
    const assignSum = m.assignSum || Number((assignTest1 + assignTest2).toFixed(1));
    const iaSum = m.iaSum || Number((ia1 + ia2).toFixed(1));
    const bothAvg = m.bothAvg || Number(((assignSum + iaSum) / 2).toFixed(1));

    return {
      id: m.id,
      subjectCode: code,
      subjectName: m.classroom?.name,
      credits,
      hasLab: DEFAULT_LAB_SUBJECTS.has(code),
      unitTest1: m.unitTest1 || assignTest1,
      unitTest2: m.unitTest2 || assignTest2,
      assignTest1,
      ia1,
      assignTest2,
      ia2,
      labMarks: m.labMarks || 0,
      assignSum,
      iaSum,
      assignAvg: Number((assignSum / 2).toFixed(1)),
      iaAvg: Number((iaSum / 2).toFixed(1)),
      bothAvg,
      hasAttendanceData: hasSubAtt,
      attendancePct: attPct,
      isEligible: m.isEligible ?? ((!hasSubAtt || attPct >= 75) && assignSum / 2 >= 10 && iaSum / 2 >= 10 && bothAvg >= 20),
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

  const sgpa = totalCredits > 0 ? Number((weightedPoints / totalCredits).toFixed(2)) : 0;
  const cgpa = sgpa;
  const equivalentPercentage = sgpa > 0.75 ? Number(((sgpa - 0.75) * 10).toFixed(1)) : 0;

  res.status(200).json({
    success: true,
    data: {
      studentName: student.name,
      usn: student.identifier,
      email: student.email,
      semester: student.semester,
      department: student.department,
      sgpa,
      cgpa,
      equivalentPercentage,
      totalCredits,
      marks: marksList
    }
  });
});

// @desc    Bulk update Google Sheet marks for an entire subject roster & trigger Smart Reminders for ineligible students
// @route   PUT /api/marks/bulk-update OR POST /api/marks/bulk-update
// @access  Private (Teacher, Admin)
export const bulkUpdateMarks = asyncHandler(async (req, res) => {
  const { subjectCode, classroomId, hasLab, entries = [], sendSmartReminders = true } = req.body;

  if ((!subjectCode && !classroomId) || !Array.isArray(entries) || entries.length === 0) {
    res.status(400);
    throw new Error('subjectCode/classroomId and a non-empty entries array are required');
  }

  const classroom = await prisma.subjectClassroom.findFirst({
    where: { OR: [{ id: classroomId || '' }, { code: String(subjectCode || '').toUpperCase() }] },
    include: { teacher: true }
  });

  if (!classroom) {
    res.status(404);
    throw new Error('Subject classroom not found');
  }

  const labFlag = hasLab !== undefined ? Boolean(hasLab) : DEFAULT_LAB_SUBJECTS.has(classroom.code);

  const students = await prisma.user.findMany({
    where: { role: 'STUDENT' },
    include: {
      attendanceRecords: {
        where: { classroomId: classroom.id }
      },
      academicMarks: {
        where: { classroomId: classroom.id }
      }
    }
  });

  const byUsn = new Map(students.map((s) => [s.identifier.toUpperCase(), s]));
  const byId = new Map(students.map((s) => [s.id, s]));

  let savedCount = 0;
  let ineligibleCount = 0;
  let remindedCount = 0;
  const ineligibleDetails = [];

  for (const row of entries) {
    const student = byUsn.get(String(row.usn || '').toUpperCase()) || byId.get(row.studentId);
    if (!student) continue;

    const totalAtt = student.attendanceRecords.length;
    const attendedAtt = student.attendanceRecords.filter((r) => r.status === 'PRESENT').length;
    const attendancePct = totalAtt > 0 ? Number(((attendedAtt / totalAtt) * 100).toFixed(1)) : null;

    const evaluated = evaluateAcademicSheetRecord({
      assignTest1: row.assignTest1,
      ia1: row.ia1,
      assignTest2: row.assignTest2,
      ia2: row.ia2,
      labMarks: row.labMarks,
      hasLab: labFlag,
      seeMarks: row.seeMarks ?? row.see,
      attendancePct,
      attendanceTotal: totalAtt
    });

    const dataPayload = {
      unitTest1: evaluated.unitTest1,
      unitTest2: evaluated.unitTest2,
      assignTest1: evaluated.assignTest1,
      ia1: evaluated.ia1,
      assignTest2: evaluated.assignTest2,
      ia2: evaluated.ia2,
      labMarks: evaluated.labMarks,
      assignSum: evaluated.assignSum,
      iaSum: evaluated.iaSum,
      bothAvg: evaluated.bothAvg,
      isEligible: evaluated.isEligible,
      cie1: evaluated.cie1,
      cie2: evaluated.cie2,
      cie3: evaluated.cie3,
      assignmentMarks: evaluated.assignmentMarks,
      internalTotal: evaluated.internalTotal,
      seeMarks: evaluated.seeMarks,
      totalMarks: evaluated.totalMarks,
      grade: evaluated.grade,
      gradePoint: evaluated.gradePoint
    };

    const existing = student.academicMarks[0];
    if (existing) {
      await prisma.academicMark.update({ where: { id: existing.id }, data: dataPayload });
    } else {
      await prisma.academicMark.create({
        data: {
          studentId: student.id,
          classroomId: classroom.id,
          semester: classroom.semester,
          ...dataPayload
        }
      });
    }
    savedCount++;

    if (!evaluated.isEligible) {
      ineligibleCount++;
      ineligibleDetails.push({
        usn: student.identifier,
        name: student.name,
        email: student.email,
        attendancePct,
        bothAvg: evaluated.bothAvg,
        reasons: evaluated.reasons
      });

      if (sendSmartReminders) {
        const subject = `🚨 Smart Reminder: Test & Exam Eligibility Alert in ${classroom.code} — ${classroom.name}`;
        const html = `
          <div style="font-family: Arial, sans-serif; background: #050814; color: #FFFFFF; padding: 24px; border-radius: 16px; border: 2px solid #FF0055;">
            <h2 style="color: #FF0055; margin-top: 0;">🚨 Exam & Test Eligibility Smart Reminder</h2>
            <p>Dear <strong>${student.name}</strong> (${student.identifier}),</p>
            <p>Based on your attendance &amp; internal assessment sheet in <strong>${classroom.code} — ${classroom.name}</strong>, you are currently flagged as <strong style="color: #FF0055;">NOT ELIGIBLE</strong>:</p>
            <ul style="background: #0B1026; padding: 14px 24px; border-radius: 10px; border: 1px solid #1A234A; line-height: 1.7;">
              ${evaluated.reasons.map(r => `<li style="color: #FF8A9E;">${r}</li>`).join('')}
            </ul>
            <p style="font-size: 13px; color: #CBD5E1;">
              Summary: Attendance: <strong>${attendancePct}%</strong> | 1st Assign+2nd Assign Avg: <strong>${evaluated.assignAvg}/25</strong> | 1st IA+2nd IA Avg: <strong>${evaluated.iaAvg}/25</strong> | Avg of Both Sums: <strong>${evaluated.bothAvg}/50</strong> | Total Internal: <strong>${evaluated.internalTotal}/50</strong>.
            </p>
          </div>
        `.trim();

        dispatchDualChannelAlert({
          email: student.email,
          phone: student.phone,
          subject,
          htmlBody: html,
          smsText: `[ELIGIBILITY ALERT] ${student.name} (${student.identifier}) in ${classroom.code}: ${evaluated.reasons.join(' | ')}.`
        });

        await prisma.reminderNotification.create({
          data: {
            recipientId: student.id,
            classroomId: classroom.id,
            title: `Ineligible for Tests/Exam: ${classroom.code}`,
            message: `${evaluated.reasons.join('. ')}. Dispatched via Smart Reminder System.`,
            category: 'ATTENDANCE_ALERT',
            sentToInApp: true,
            sentToGmail: Boolean(student.email),
            gmailDeliveryStatus: 'DELIVERED'
          }
        });
        remindedCount++;
      }
    }
  }

  res.status(200).json({
    success: true,
    message: `✓ Saved Google Sheet marks for ${savedCount} students in ${classroom.code}. Dispatched ${remindedCount} Smart Reminder Gmail alert(s) for <75% attendance or low internal eligibility.`,
    data: {
      subjectCode: classroom.code,
      savedCount,
      ineligibleCount,
      remindedCount,
      ineligibleDetails
    }
  });
});

// @desc    Trigger Smart Reminders via Gmail for students barred (<75% attendance or below minimum internal avg)
// @route   POST /api/marks/notify-ineligible
// @access  Private (Teacher, Admin)
export const notifyIneligibleStudents = asyncHandler(async (req, res) => {
  const { subjectCode = 'BCS501', usns = null } = req.body;

  const classroom = await prisma.subjectClassroom.findFirst({
    where: { OR: [{ code: String(subjectCode).toUpperCase() }, { id: subjectCode }] }
  });

  if (!classroom) {
    res.status(404);
    throw new Error('Subject classroom not found');
  }

  const students = await prisma.user.findMany({
    where: {
      role: 'STUDENT',
      ...(Array.isArray(usns) && usns.length > 0 ? { identifier: { in: usns.map(u => String(u).toUpperCase()) } } : {})
    },
    include: {
      attendanceRecords: { where: { classroomId: classroom.id } },
      academicMarks: { where: { classroomId: classroom.id } }
    }
  });

  const alerted = [];
  for (const st of students) {
    const totalAtt = st.attendanceRecords.length;
    const attendedAtt = st.attendanceRecords.filter((r) => r.status === 'PRESENT').length;
    const attendancePct = totalAtt > 0 ? Number(((attendedAtt / totalAtt) * 100).toFixed(1)) : null;
    const m = st.academicMarks[0];

    const evaluated = evaluateAcademicSheetRecord({
      assignTest1: m?.assignTest1 ?? m?.unitTest1 ?? 0,
      ia1: m?.ia1 ?? (m ? m.cie1 / 2 : 0),
      assignTest2: m?.assignTest2 ?? m?.unitTest2 ?? 0,
      ia2: m?.ia2 ?? (m ? m.cie2 / 2 : 0),
      labMarks: m?.labMarks ?? 0,
      hasLab: DEFAULT_LAB_SUBJECTS.has(classroom.code),
      seeMarks: m?.seeMarks ?? 0,
      attendancePct,
      attendanceTotal: totalAtt
    });

    if ((totalAtt > 0 && attendancePct < 75) || (evaluated.hasMarksData && !evaluated.isEligible) || (Array.isArray(usns) && usns.length > 0)) {
      const reasonText = evaluated.reasons.length > 0
        ? evaluated.reasons.join('; ')
        : `Attendance ${attendancePct !== null ? `${attendancePct}%` : 'No sessions'} / Internal ${evaluated.internalTotal}/50 review`;

      dispatchDualChannelAlert({
        email: st.email,
        phone: st.phone,
        subject: `🚨 Smart Reminder: ${classroom.code} Test & Exam Eligibility Notice`,
        htmlBody: `
          <div style="font-family: Arial, sans-serif; background: #050814; color: #FFFFFF; padding: 24px; border-radius: 16px; border: 2px solid #FF0055;">
            <h2 style="color: #FF0055; margin-top: 0;">🚨 Smart Reminder: Test &amp; Exam Eligibility</h2>
            <p>Dear <strong>${st.name}</strong> (${st.identifier}),</p>
            <p>Course: <strong>${classroom.code} — ${classroom.name}</strong></p>
            <p style="color: #FF8A9E; font-weight: bold;">${reasonText}</p>
            <p>Students with attendance below 75% are NOT eligible to attend tests and exams. Minimum average required is 10/25 per test/IA and 20/50 average of both sums.</p>
          </div>
        `.trim(),
        smsText: `[SMART REMINDER] ${st.name} (${st.identifier}) ${classroom.code}: ${reasonText}.`
      });

      await prisma.reminderNotification.create({
        data: {
          recipientId: st.id,
          classroomId: classroom.id,
          title: `Smart Reminder: ${classroom.code} Eligibility Alert`,
          message: reasonText,
          category: 'ATTENDANCE_ALERT',
          sentToInApp: true,
          sentToGmail: Boolean(st.email),
          gmailDeliveryStatus: 'DELIVERED'
        }
      });

      alerted.push({ usn: st.identifier, name: st.name, email: st.email, attendancePct, reasonText });
    }
  }

  res.status(200).json({
    success: true,
    message: `✉️ Smart Reminder Gmail alerts sent to ${alerted.length} student(s) in ${classroom.code}.`,
    data: { alertedCount: alerted.length, alerted }
  });
});

// @desc    Delete / reset a student's academic marks record (Admin)
// @route   DELETE /api/marks/record/:id OR DELETE /api/marks/:usn/:subjectCode
// @access  Private (Admin)
export const deleteMarkRecord = asyncHandler(async (req, res) => {
  const { id, usn, subjectCode } = req.params;

  let existing = null;
  if (id) {
    existing = await prisma.academicMark.findUnique({ where: { id } });
  } else if (usn && subjectCode) {
    const student = await prisma.user.findFirst({
      where: {
        OR: [{ id: usn }, { identifier: String(usn).toUpperCase() }]
      }
    });
    const classroom = await prisma.subjectClassroom.findFirst({
      where: {
        OR: [{ id: subjectCode }, { code: String(subjectCode).toUpperCase() }]
      }
    });
    if (student && classroom) {
      existing = await prisma.academicMark.findFirst({
        where: { studentId: student.id, classroomId: classroom.id }
      });
    }
  }

  if (!existing) {
    res.status(404);
    throw new Error('Academic mark record not found');
  }

  await prisma.academicMark.delete({ where: { id: existing.id } });
  res.status(200).json({
    success: true,
    message: 'Academic mark record cleared successfully.'
  });
});
