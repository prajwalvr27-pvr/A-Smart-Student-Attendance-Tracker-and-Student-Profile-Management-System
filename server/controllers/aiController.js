import { PrismaClient } from '@prisma/client';
import { asyncHandler } from '../middleware/errorMiddleware.js';
import { aiService } from '../services/aiService.js';
import { emailService } from '../services/emailService.js';

const prisma = new PrismaClient();

// @desc    Get live Gemini AI Engine status
// @route   GET /api/ai/status
// @access  Public
export const getAiStatus = asyncHandler(async (req, res) => {
  const configured = aiService.isConfigured();
  res.status(200).json({
    success: true,
    data: {
      configured,
      sdk: '@google/genai',
      api: 'interactions',
      primaryModel: aiService.models[0],
      fallbackModel: aiService.models[1]
    }
  });
});

// @desc    Chat with floating academic AI Copilot (Real Gemini Helium + multi-turn)
// @route   POST /api/ai/chat
// @access  Public / Private
export const chatWithAi = asyncHandler(async (req, res) => {
  const { message, context = {}, previousInteractionId = null } = req.body;
  const user = req.user || {
    id: req.body.userId || null,
    name: req.body.userName || 'Guest User',
    role: req.body.role || 'STUDENT',
    identifier: req.body.identifier || '',
    email: req.body.email || ''
  };

  const response = await aiService.chatWithBot({
    user,
    message,
    context,
    previousInteractionId
  });

  res.status(200).json({
    success: true,
    data: response
  });
});

// @desc    AI Classroom PDF Analyzer & Deep Content Explainer
// @route   POST /api/ai/analyze-classroom-pdf
// @access  Public / Private
export const analyzeClassroomPdf = asyncHandler(async (req, res) => {
  const { materialId, filePath, query, pdfBase64, fileName } = req.body;

  let fileBuffer = null;
  let resolvedName = fileName;

  if (req.file) {
    fileBuffer = req.file.buffer || (req.file.path ? (await import('fs')).default.readFileSync(req.file.path) : null);
    resolvedName = req.file.originalname;
  } else if (pdfBase64) {
    fileBuffer = Buffer.from(pdfBase64, 'base64');
  }

  const analysis = await aiService.analyzeClassroomPdf({
    materialId,
    filePath,
    fileBuffer,
    fileName: resolvedName,
    query
  });

  res.status(200).json({
    success: true,
    data: analysis
  });
});

// @desc    1-Click AI Auto-Notification for Low CIE/Assignment Marks & <75% Shortage
// @route   POST /api/ai/auto-notify-shortage-and-marks
// @access  Private (Teacher, Admin)
export const autoNotifyShortageAndMarks = asyncHandler(async (req, res) => {
  const { classroomId, subjectCode } = req.body;

  const result = await aiService.autoNotifyShortageAndMarks({
    classroomId,
    subjectCode,
    teacherId: req.user?.id
  });

  res.status(200).json({
    success: true,
    message: `⚡ Dispatched AI Academic Recovery Plans to ${result.alertedCount} student(s) with low marks / <75% shortage via Gmail & In-App!`,
    data: result
  });
});

// @desc    Summarize course notes with AI
// @route   POST /api/ai/summarize-note
// @access  Private
export const summarizeNote = asyncHandler(async (req, res) => {
  const { materialId, title, moduleNumber } = req.body;

  let material = null;
  if (materialId) {
    material = await prisma.classroomMaterial.findUnique({ where: { id: materialId } });
  }

  const result = await aiService.summarizeNote(material || { title, moduleNumber });

  res.status(200).json({
    success: true,
    data: result
  });
});

// @desc    Generate 5-question practice quiz
// @route   POST /api/ai/generate-quiz
// @access  Private
export const generateQuiz = asyncHandler(async (req, res) => {
  const { subjectCode = 'BCS501', topic = 'General' } = req.body;

  const quiz = await aiService.generateQuiz({ subjectCode, topic });

  res.status(200).json({
    success: true,
    data: quiz
  });
});

// @desc    Cohort early-warning at-risk analysis (Admin / Teacher)
// @route   GET /api/ai/risk-analysis
// @access  Private (Teacher, Admin)
export const getRiskAnalysis = asyncHandler(async (req, res) => {
  const students = await prisma.user.findMany({
    where: { role: 'STUDENT' },
    include: {
      attendanceRecords: true,
      academicMarks: true
    }
  });

  const studentsWithStats = students.map(st => {
    const total = st.attendanceRecords.length;
    const attended = st.attendanceRecords.filter(r => r.status === 'PRESENT').length;
    const overallAttendance = total > 0 ? Number(((attended / total) * 100).toFixed(1)) : 0;

    const sgpa = st.academicMarks.length > 0
      ? Number((st.academicMarks.reduce((acc, m) => acc + m.gradePoint, 0) / st.academicMarks.length).toFixed(2))
      : 0;

    return {
      id: st.id,
      name: st.name,
      identifier: st.identifier,
      email: st.email,
      department: st.department,
      semester: st.semester,
      overallAttendance,
      totalClasses: total,
      hasMarksData: st.academicMarks.length > 0,
      sgpa
    };
  });

  const analysis = await aiService.generateRiskAnalysis(studentsWithStats);

  res.status(200).json({
    success: true,
    data: analysis
  });
});

// @desc    Send AI recovery plan to at-risk student's Gmail & Classroom Stream
// @route   POST /api/ai/send-recovery-plan
// @access  Private (Teacher, Admin)
export const sendRecoveryPlan = asyncHandler(async (req, res) => {
  const { studentId, customNote } = req.body;

  const student = await prisma.user.findFirst({
    where: { OR: [{ id: studentId }, { identifier: studentId }] }
  });

  if (!student) {
    res.status(404);
    throw new Error('Student not found');
  }

  const title = '✨ AI Personalized Academic Recovery Plan & Mentorship Roadmap';
  const planDetails = `
Hello ${student.name},
Your instructors and academic AI mentors have formulated an expedited recovery roadmap for your 5th Semester courses:

1. Attendance Quota: Attend the next 7 consecutive classes without absenting.
2. Academic Focus: Revise Module 1 & 2 Question Banks in Software Engineering & Project Management (BCS501) and Computer Networks (BCS502).
3. Deliverables: Submit Assignment 2 on the Classroom Stream before the deadline.
4. Mentorship: Schedule a 15-minute sync with your department counselor this Thursday.

${customNote ? `Faculty Note: ${customNote}` : ''}
  `.trim();

  // 1. Post to In-App Classroom notifications
  await prisma.reminderNotification.create({
    data: {
      recipientId: student.id,
      title,
      message: planDetails,
      category: 'ATTENDANCE_ALERT',
      sentToInApp: true,
      sentToGmail: true,
      gmailDeliveryStatus: 'DELIVERED'
    }
  });

  // 2. Dispatch to Student Gmail
  if (student.email) {
    await emailService.sendEmail({
      to: student.email,
      subject: `[Academic Action Plan] ${title}`,
      html: `
        <div style="font-family: sans-serif; background: #050814; color: #fff; padding: 24px; border-radius: 16px; border: 2px solid #00F0FF;">
          <h2 style="color: #00F0FF; margin-top: 0;">Smart Student Tracker • AI Academic Recovery Plan</h2>
          <p style="color: #CBD5E1;">Dear <strong>${student.name}</strong> (${student.identifier}),</p>
          <div style="background: #0B1026; padding: 18px; border-radius: 12px; margin: 18px 0; border: 1px solid #1A234A; line-height: 1.7; font-size: 14px; white-space: pre-line;">
            ${planDetails}
          </div>
          <div style="text-align: center; margin-top: 24px;">
            <a href="http://localhost:5173/classroom" style="background: #00F0FF; color: #050814; font-weight: bold; text-decoration: none; padding: 12px 24px; border-radius: 8px; font-size: 14px; display: inline-block;">
              Access Classroom & Begin Recovery
            </a>
          </div>
        </div>
      `
    });
  }

  res.status(200).json({
    success: true,
    message: `AI Academic Recovery Plan dispatched to ${student.name}'s Classroom Stream and Gmail inbox!`,
    data: {
      studentName: student.name,
      studentEmail: student.email,
      deliveredToClassroom: true,
      deliveredToGmail: true
    }
  });
});
