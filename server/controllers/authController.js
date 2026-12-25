import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { asyncHandler } from '../middleware/errorMiddleware.js';
import { emailService } from '../services/emailService.js';
import { createAndSendOtp, verifyOtp as verifyOtpCode, isValidGmail } from '../services/otpService.js';

const prisma = new PrismaClient();
const JWT_SECRET = process.env.JWT_SECRET || 'smart-student-tracker-super-secret-jwt-key-2026';

const generateToken = (id) => {
  return jwt.sign({ id }, JWT_SECRET, { expiresIn: '30d' });
};

// Build complete individualized telemetry dossier for a specific student
export async function buildStudentDossier(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      attendanceRecords: {
        include: {
          classroom: { select: { code: true, name: true, credits: true, teacher: { select: { name: true } } } },
          markedBy: { select: { name: true } }
        },
        orderBy: { date: 'desc' }
      },
      academicMarks: {
        include: {
          classroom: { select: { code: true, name: true, credits: true, semester: true } }
        }
      },
      comments: {
        include: {
          material: { select: { title: true, classroom: { select: { code: true } } } }
        },
        orderBy: { createdAt: 'desc' },
        take: 10
      }
    }
  });

  if (!user) return null;

  // Group attendance per subject
  const attendance = {};
  user.attendanceRecords.forEach((rec) => {
    const code = rec.classroom?.code || 'OTHER';
    if (!attendance[code]) {
      attendance[code] = { attended: 0, total: 0, percentage: 0 };
    }
    attendance[code].total += 1;
    if (rec.status === 'PRESENT') {
      attendance[code].attended += 1;
    }
  });

  Object.keys(attendance).forEach((code) => {
    const item = attendance[code];
    item.percentage = item.total > 0 ? Number(((item.attended / item.total) * 100).toFixed(1)) : 0;
  });

  const totalClasses = user.attendanceRecords.length;
  const attendedClasses = user.attendanceRecords.filter((r) => r.status === 'PRESENT').length;
  const overallAttendance = totalClasses > 0 ? Number(((attendedClasses / totalClasses) * 100).toFixed(1)) : 0;

  const attendanceHistory = user.attendanceRecords.map((rec) => ({
    id: rec.id,
    date: rec.date,
    subjectCode: rec.classroom?.code || 'COURSE',
    subjectName: rec.classroom?.name || 'Course Session',
    faculty: rec.markedBy?.name || rec.classroom?.teacher?.name || 'Faculty Instructor',
    session: rec.session || 'Morning',
    status: rec.status
  }));

  // Group marks per subject and compute credit-weighted SGPA
  const marks = {};
  let totalCredits = 0;
  let weightedPoints = 0;

  user.academicMarks.forEach((m) => {
    const code = m.classroom?.code || 'OTHER';
    const credits = m.classroom?.credits || 3;
    totalCredits += credits;
    weightedPoints += credits * (m.gradePoint || 0);

    const hasLab = ['BCS502', 'BAIL504', 'BIS586'].includes(code);
    const assignTest1 = m.assignTest1 || m.unitTest1 || 0;
    const assignTest2 = m.assignTest2 || m.unitTest2 || 0;
    const ia1 = m.ia1 || Number((m.cie1 / 2).toFixed(1));
    const ia2 = m.ia2 || Number((m.cie2 / 2).toFixed(1));
    const assignSum = m.assignSum || Number((assignTest1 + assignTest2).toFixed(1));
    const iaSum = m.iaSum || Number((ia1 + ia2).toFixed(1));
    const bothAvg = m.bothAvg || Number(((assignSum + iaSum) / 2).toFixed(1));
    const subAtt = attendance[code];
    const hasSubAtt = Boolean(subAtt && subAtt.total > 0);
    const attPct = hasSubAtt ? subAtt.percentage : null;

    marks[code] = {
      unitTest1: m.unitTest1 || assignTest1,
      unitTest2: m.unitTest2 || assignTest2,
      assignTest1,
      ia1,
      assignTest2,
      ia2,
      labMarks: m.labMarks || 0,
      hasLab,
      assignSum,
      iaSum,
      assignAvg: Number((assignSum / 2).toFixed(1)),
      iaAvg: Number((iaSum / 2).toFixed(1)),
      bothAvg,
      attendancePct: attPct,
      hasAttendanceData: hasSubAtt,
      isEligible: m.isEligible ?? ((!hasSubAtt || attPct >= 75) && assignSum / 2 >= 10 && iaSum / 2 >= 10 && bothAvg >= 20),
      cie1: m.cie1,
      cie2: m.cie2,
      cie3: m.cie3,
      assignment: m.assignmentMarks,
      internalTotal: m.internalTotal,
      see: m.seeMarks,
      total: m.totalMarks,
      grade: m.grade,
      gradePoint: m.gradePoint,
      credits,
      subjectName: m.classroom?.name || code
    };
  });

  const sgpa = totalCredits > 0 ? Number((weightedPoints / totalCredits).toFixed(2)) : 0;
  const cgpa = sgpa;

  // Parse student's personalized activities JSON and append live course activity
  let parsedActivities = [];
  if (user.activities) {
    try {
      parsedActivities = JSON.parse(user.activities);
    } catch {
      parsedActivities = [];
    }
  }

  user.comments.forEach((c) => {
    parsedActivities.push({
      id: `comment-${c.id}`,
      date: new Date(c.createdAt).toISOString().split('T')[0],
      category: 'Classroom Discussion',
      title: `Posted comment in ${c.material?.classroom?.code || 'Classroom'}`,
      detail: c.content,
      status: 'Posted'
    });
  });

  return {
    id: user.id,
    usn: user.identifier,
    identifier: user.identifier,
    name: user.name,
    email: user.email,
    role: user.role.toLowerCase(),
    department: user.department,
    semester: user.semester,
    section: user.section,
    phone: user.phone || '',
    skills: user.skills ? user.skills.split(',').map((s) => s.trim()).filter(Boolean) : [],
    achievements: user.achievements ? user.achievements.split(',').map((s) => s.trim()).filter(Boolean) : [],
    activities: parsedActivities,
    attendance,
    attendanceHistory,
    overallAttendance,
    totalClasses,
    attendedClasses,
    hasAttendanceData: totalClasses > 0,
    hasMarksData: user.academicMarks.length > 0,
    marks,
    sgpa,
    cgpa,
    totalCredits,
    gmailAlertsEnabled: user.gmailAlertsEnabled
  };
}

// @desc    Authenticate user by Gmail / Subject Code / identifier & password
// @route   POST /api/auth/login
// @access  Public
export const login = asyncHandler(async (req, res) => {
  const { identifier, password, role } = req.body;

  if (!identifier || !String(identifier).trim()) {
    res.status(400);
    throw new Error('Please provide your Gmail, Subject Code, USN, or Faculty ID');
  }

  if (!password || !String(password).trim()) {
    res.status(400);
    throw new Error('Password is required');
  }

  const rawId = String(identifier).trim();
  const cleanPass = String(password).trim();
  const upperId = rawId.toUpperCase();
  const lowerId = rawId.toLowerCase();

  // Check if identifier is a Subject Code (e.g. BCS501) OR a subject college Gmail (e.g. bcs501@sdmit.in)
  const allClassrooms = await prisma.subjectClassroom.findMany({
    include: { teacher: true },
    orderBy: { code: 'asc' }
  });

  const emailPrefix = lowerId.endsWith('@sdmit.in') || lowerId.endsWith('@college.edu')
    ? lowerId.split('@')[0].toUpperCase()
    : null;

  const matchedSubjectClassroom = allClassrooms.find(
    (c) => c.code.toUpperCase() === upperId || (emailPrefix && c.code.toUpperCase() === emailPrefix)
  );

  let user = null;
  let connectedSubjectCode = null;
  let connectedClassroomId = null;

  if (matchedSubjectClassroom && matchedSubjectClassroom.teacher) {
    if (role && String(role).toLowerCase() !== 'teacher' && String(role).toLowerCase() !== 'admin') {
      res.status(401);
      throw new Error(`Subject code ${matchedSubjectClassroom.code} is a Faculty credential. Please switch to the Teacher login tab.`);
    }

    const isSubjectPassValid =
      cleanPass.toUpperCase() === matchedSubjectClassroom.code.toUpperCase() ||
      cleanPass === 'sdmit.in' ||
      cleanPass === 'faculty2026' ||
      (await bcrypt.compare(cleanPass, matchedSubjectClassroom.teacher.passwordHash));

    if (!isSubjectPassValid) {
      res.status(401);
      throw new Error(`Invalid password for ${matchedSubjectClassroom.code}. Enter Subject Code "${matchedSubjectClassroom.code}" as password.`);
    }

    user = matchedSubjectClassroom.teacher;
    connectedSubjectCode = matchedSubjectClassroom.code;
    connectedClassroomId = matchedSubjectClassroom.id;
  } else {
    // Handle college.edu <-> sdmit.in faculty Gmail alias cleanly
    const altFacultyEmail = lowerId.endsWith('@college.edu')
      ? lowerId.replace('@college.edu', '@sdmit.in')
      : lowerId.endsWith('@sdmit.in')
        ? lowerId.replace('@sdmit.in', '@college.edu')
        : null;

    const orClauses = [
      { email: lowerId },
      { identifier: upperId },
      { identifier: rawId },
      { name: rawId }
    ];
    if (altFacultyEmail) {
      orClauses.push({ email: altFacultyEmail });
    }

    user = await prisma.user.findFirst({
      where: { OR: orClauses }
    });

    if (!user) {
      res.status(401);
      throw new Error(`No registered account found for "${rawId}". Students use @sdmit.in Gmail; Teachers use Subject Code (e.g. BCS501) or College Gmail.`);
    }

    // Enforce role alignment when logging in through a specific role tab
    if (role && user.role.toLowerCase() !== String(role).toLowerCase()) {
      res.status(401);
      throw new Error(`These credentials belong to a ${user.role} account. Please switch to the ${user.role} login tab.`);
    }

    const isMatch = await bcrypt.compare(cleanPass, user.passwordHash);
    const matchingSubjectViaPass = allClassrooms.find(
      (c) => c.code.toUpperCase() === cleanPass.toUpperCase()
    );
    const isFacultyOrAdminDemo =
      (user.role === 'ADMIN' && cleanPass === 'Admin@123') ||
      (user.role === 'TEACHER' && (cleanPass === 'faculty2026' || cleanPass === 'sdmit.in' || Boolean(matchingSubjectViaPass)));

    if (!isMatch && !isFacultyOrAdminDemo) {
      res.status(401);
      throw new Error(
        user.role === 'STUDENT'
          ? 'Invalid password. Student Gmail password is sdmit.in'
          : 'Invalid credentials. Enter Faculty password, sdmit.in, or a ISE Subject Code.'
      );
    }

    if (user.role === 'TEACHER') {
      const assigned = matchingSubjectViaPass || allClassrooms.find((c) => c.teacherId === user.id) || allClassrooms[0];
      connectedSubjectCode = assigned?.code || 'BCS501';
      connectedClassroomId = assigned?.id || null;
    }
  }

  const token = generateToken(user.id);

  // If Student logged in, attach their complete personalized dossier fetched via Gmail/USN
  const studentDossier = user.role === 'STUDENT' ? await buildStudentDossier(user.id) : null;

  res.status(200).json({
    success: true,
    message: connectedSubjectCode
      ? `Welcome back, ${user.name}! Connected to ${connectedSubjectCode} & All 5th Sem ISE Classrooms.`
      : `Welcome back, ${user.name}!`,
    data: {
      id: user.id,
      name: user.name,
      email: user.email,
      identifier: user.identifier,
      role: user.role.toLowerCase(),
      department: user.department,
      semester: user.semester,
      section: user.section,
      phone: user.phone,
      connectedSubjectCode,
      connectedClassroomId,
      taughtClassrooms: user.role === 'TEACHER'
        ? allClassrooms.map((c) => ({ id: c.id, code: c.code, name: c.name }))
        : undefined,
      skills: user.skills ? user.skills.split(',').map((s) => s.trim()).filter(Boolean) : [],
      achievements: user.achievements ? user.achievements.split(',').map((s) => s.trim()).filter(Boolean) : [],
      gmailAlertsEnabled: user.gmailAlertsEnabled,
      studentDossier,
      token
    }
  });
});

// @desc    Get Gmail OAuth 2.0 OTP transport status
// @route   GET /api/auth/otp/status
// @access  Public
export const getOtpStatus = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    data: emailService.getTransportStatus()
  });
});

// @desc    Send 6-digit OTP to a Gmail address via OAuth 2.0
// @route   POST /api/auth/otp/send
// @access  Public
export const sendOtp = asyncHandler(async (req, res) => {
  const { email, purpose = 'VERIFY' } = req.body;
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanPurpose = String(purpose || 'VERIFY').trim().toUpperCase();

  if (!isValidGmail(cleanEmail)) {
    res.status(400);
    throw new Error('Please enter a valid Gmail address (@gmail.com or @sdmit.in).');
  }

  let recipientName = 'User';
  const existingUser = await prisma.user.findUnique({ where: { email: cleanEmail } });

  if (cleanPurpose === 'LOGIN') {
    if (!existingUser) {
      res.status(404);
      throw new Error(`No account found for "${cleanEmail}". Please Sign Up first.`);
    }
    recipientName = existingUser.name;
  } else if (cleanPurpose === 'SIGNUP') {
    if (existingUser) {
      res.status(400);
      throw new Error(`An account with "${cleanEmail}" already exists. Please Sign In instead.`);
    }
  } else if (existingUser) {
    recipientName = existingUser.name;
  }

  try {
    const result = await createAndSendOtp({
      email: cleanEmail,
      purpose: cleanPurpose,
      recipientName
    });

    res.status(200).json({
      success: true,
      message: result.mode === 'OAUTH2_LIVE'
        ? `6-digit OTP sent to ${cleanEmail} via Gmail OAuth 2.0!`
        : result.mode === 'SMTP_APP_PASSWORD'
          ? `6-digit OTP sent to ${cleanEmail} via Gmail SMTP!`
          : `Dev mode: OTP generated for ${cleanEmail} (check server console or configure Gmail OAuth 2.0 in .env for live inbox delivery).`,
      data: result
    });
  } catch (err) {
    res.status(err.statusCode || 500);
    throw err;
  }
});

// @desc    Verify 6-digit Gmail OTP (and sign in immediately when purpose === 'LOGIN')
// @route   POST /api/auth/otp/verify
// @access  Public
export const verifyOtpHandler = asyncHandler(async (req, res) => {
  const { email, otp, purpose = 'VERIFY' } = req.body;
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanPurpose = String(purpose || 'VERIFY').trim().toUpperCase();

  if (!isValidGmail(cleanEmail)) {
    res.status(400);
    throw new Error('Please enter a valid Gmail address (@gmail.com or @sdmit.in).');
  }

  const check = verifyOtpCode({ email: cleanEmail, otp, consume: true });
  if (!check.valid) {
    res.status(400);
    throw new Error(check.reason);
  }

  if (cleanPurpose === 'LOGIN') {
    const user = await prisma.user.findUnique({ where: { email: cleanEmail } });
    if (!user) {
      res.status(404);
      throw new Error('Account not found for this Gmail.');
    }

    const token = generateToken(user.id);
    const studentDossier = user.role === 'STUDENT' ? await buildStudentDossier(user.id) : null;
    let allClassrooms = [];
    if (user.role === 'TEACHER') {
      allClassrooms = await prisma.subjectClassroom.findMany({
        orderBy: { code: 'asc' },
        select: { id: true, code: true, name: true }
      });
    }

    return res.status(200).json({
      success: true,
      verified: true,
      message: `OTP verified! Welcome back, ${user.name}.`,
      data: {
        id: user.id,
        name: user.name,
        email: user.email,
        identifier: user.identifier,
        role: user.role.toLowerCase(),
        department: user.department,
        semester: user.semester,
        section: user.section,
        phone: user.phone || '',
        connectedSubjectCode: user.role === 'TEACHER' ? (allClassrooms[0]?.code || 'BCS501') : null,
        connectedClassroomId: user.role === 'TEACHER' ? (allClassrooms[0]?.id || null) : null,
        taughtClassrooms: user.role === 'TEACHER' ? allClassrooms : undefined,
        skills: user.skills ? user.skills.split(',').map((s) => s.trim()).filter(Boolean) : [],
        achievements: user.achievements ? user.achievements.split(',').map((s) => s.trim()).filter(Boolean) : [],
        gmailAlertsEnabled: user.gmailAlertsEnabled,
        studentDossier,
        token
      }
    });
  }

  const verificationToken = jwt.sign(
    { email: cleanEmail, purpose: cleanPurpose, otpVerified: true },
    JWT_SECRET,
    { expiresIn: '15m' }
  );

  res.status(200).json({
    success: true,
    verified: true,
    message: `Gmail ${cleanEmail} verified successfully via OTP!`,
    data: {
      email: cleanEmail,
      verified: true,
      verificationToken
    }
  });
});

// @desc    Authenticate or auto-register Student/Teacher via verified Firebase Google ID Token
// @route   POST /api/auth/google
// @access  Public
export const googleLogin = asyncHandler(async (req, res) => {
  const { idToken, role = 'STUDENT' } = req.body;

  if (!idToken || typeof idToken !== 'string') {
    res.status(400);
    throw new Error('Firebase Google ID token is required.');
  }

  const firebaseApiKey = (process.env.FIREBASE_API_KEY || process.env.VITE_FIREBASE_API_KEY || '').trim();
  const expectedProjectId = (process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_PROJECT_ID || 'smart-student-tracker-54d6f').trim();

  if (!firebaseApiKey) {
    res.status(500);
    throw new Error('Firebase API key is not configured on the server.');
  }

  // Verify the ID token directly with Firebase Identity Toolkit
  const verifyRes = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseApiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken }),
      signal: AbortSignal.timeout(10000)
    }
  );

  const verifyJson = await verifyRes.json().catch(() => ({}));
  if (!verifyRes.ok || !Array.isArray(verifyJson?.users) || verifyJson.users.length === 0) {
    res.status(401);
    throw new Error(verifyJson?.error?.message || 'Invalid or expired Firebase Google token.');
  }

  const fbUser = verifyJson.users[0];

  // Confirm token audience matches our Firebase project
  try {
    const parts = idToken.split('.');
    if (parts.length === 3) {
      const payloadJson = Buffer.from(parts[1], 'base64url').toString('utf8');
      const payload = JSON.parse(payloadJson);
      if (expectedProjectId && payload.aud && payload.aud !== expectedProjectId) {
        res.status(401);
        throw new Error('Google token does not belong to this Firebase project.');
      }
    }
  } catch (err) {
    if (res.statusCode === 401) throw err;
  }

  const cleanEmail = String(fbUser.email || '').trim().toLowerCase();
  if (!cleanEmail || !fbUser.emailVerified) {
    res.status(401);
    throw new Error('Please use a verified Google email account.');
  }

  const displayName = String(fbUser.displayName || cleanEmail.split('@')[0] || 'Google User').trim();
  const requestedRole = String(role || 'STUDENT').trim().toUpperCase();

  let user = await prisma.user.findUnique({ where: { email: cleanEmail } });
  let isNewAccount = false;

  if (!user) {
    // Auto-provision new Student or Teacher account (never auto-create ADMIN)
    const assignedRole = requestedRole === 'TEACHER' ? 'TEACHER' : 'STUDENT';
    let identifier = '';
    if (assignedRole === 'STUDENT') {
      const existingCount = await prisma.user.count({ where: { role: 'STUDENT' } });
      let num = Math.max(54, existingCount + 2);
      identifier = `4SU24IS${String(num).padStart(3, '0')}`;
      while (await prisma.user.findUnique({ where: { identifier } })) {
        num++;
        identifier = `4SU24IS${String(num).padStart(3, '0')}`;
      }
    } else {
      let num = Math.floor(200 + Math.random() * 700);
      identifier = `FAC-ISE-${num}`;
      while (await prisma.user.findUnique({ where: { identifier } })) {
        num = Math.floor(200 + Math.random() * 799);
        identifier = `FAC-ISE-${num}`;
      }
    }

    const randomPassword = crypto.randomBytes(24).toString('hex');
    const passwordHash = await bcrypt.hash(randomPassword, 10);

    user = await prisma.user.create({
      data: {
        name: displayName,
        email: cleanEmail,
        identifier,
        passwordHash,
        role: assignedRole,
        department: 'ISE',
        semester: 5,
        section: 'A',
        phone: null,
        skills: assignedRole === 'TEACHER' ? 'Assistant Professor' : '',
        achievements: '',
        activities: '[]',
        gmailAlertsEnabled: true
      }
    });
    isNewAccount = true;

    await prisma.reminderNotification.create({
      data: {
        recipientId: user.id,
        title: 'Welcome via Google Sign-In!',
        message: `Your ${user.role.toLowerCase()} account (${user.identifier}) was created and linked to ${user.email}.`,
        category: 'ANNOUNCEMENT',
        sentToInApp: true,
        sentToGmail: true,
        gmailDeliveryStatus: 'DELIVERED'
      }
    });

    emailService.sendEmail({
      to: user.email,
      subject: 'Welcome to Smart Student Tracker — Google Sign-In Active!',
      html: `
        <div style="font-family: Arial, sans-serif; background: #050814; color: #FFFFFF; padding: 24px; border-radius: 16px; border: 1px solid #00F0FF;">
          <h2 style="color: #00F0FF; margin-top: 0;">Welcome, ${user.name}!</h2>
          <p>Your <strong>${user.role}</strong> account (${user.identifier}) is now active via Google Sign-In.</p>
        </div>
      `
    }).catch(() => {});
  }

  const token = generateToken(user.id);
  const studentDossier = user.role === 'STUDENT' ? await buildStudentDossier(user.id) : null;

  let allClassrooms = [];
  if (user.role === 'TEACHER') {
    allClassrooms = await prisma.subjectClassroom.findMany({
      orderBy: { code: 'asc' },
      select: { id: true, code: true, name: true }
    });
  }

  res.status(isNewAccount ? 201 : 200).json({
    success: true,
    isNewAccount,
    message: isNewAccount
      ? `Account created with Google! Welcome, ${user.name} (${user.identifier}).`
      : `Welcome back, ${user.name}!`,
    data: {
      id: user.id,
      name: user.name,
      email: user.email,
      identifier: user.identifier,
      role: user.role.toLowerCase(),
      department: user.department,
      semester: user.semester,
      section: user.section,
      phone: user.phone || '',
      connectedSubjectCode: user.role === 'TEACHER' ? (allClassrooms[0]?.code || 'BCS501') : null,
      connectedClassroomId: user.role === 'TEACHER' ? (allClassrooms[0]?.id || null) : null,
      taughtClassrooms: user.role === 'TEACHER' ? allClassrooms : undefined,
      skills: user.skills ? user.skills.split(',').map((s) => s.trim()).filter(Boolean) : [],
      achievements: user.achievements ? user.achievements.split(',').map((s) => s.trim()).filter(Boolean) : [],
      gmailAlertsEnabled: user.gmailAlertsEnabled,
      studentDossier,
      token
    }
  });
});

// @desc    Self-service Sign-Up using Gmail (@gmail.com or @sdmit.in)
// @route   POST /api/auth/signup  (alias: /api/auth/register)
// @access  Public
export const signup = asyncHandler(async (req, res) => {
  const {
    name,
    email,
    password,
    role = 'STUDENT',
    identifier,
    department = 'ISE',
    semester = 5,
    section = 'A',
    phone = ''
  } = req.body;

  const cleanName = String(name || '').trim();
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanPass = String(password || '');
  const cleanRole = String(role || 'STUDENT').trim().toUpperCase();

  if (!cleanName || cleanName.length < 2) {
    res.status(400);
    throw new Error('Please enter your full name (minimum 2 characters).');
  }

  if (!cleanEmail || !/^[^\s@]+@(gmail\.com|sdmit\.in)$/i.test(cleanEmail)) {
    res.status(400);
    throw new Error('Please sign up using a valid Gmail address (@gmail.com or @sdmit.in).');
  }

  if (!cleanPass || cleanPass.length < 6) {
    res.status(400);
    throw new Error('Password must be at least 6 characters long.');
  }

  if (!['STUDENT', 'TEACHER'].includes(cleanRole)) {
    res.status(400);
    throw new Error('Self sign-up is available for Student and Teacher accounts only. Admin accounts are managed centrally.');
  }

  const cleanDept = String(department || 'ISE').trim().toUpperCase() || 'ISE';
  const cleanSem = Math.min(8, Math.max(1, Number(semester) || 5));
  const cleanSec = String(section || 'A').trim().toUpperCase() || 'A';
  const cleanPhone = String(phone || '').trim();

  // Check if Gmail is already registered
  const existingEmail = await prisma.user.findUnique({ where: { email: cleanEmail } });
  if (existingEmail) {
    res.status(400);
    throw new Error(`An account with Gmail "${cleanEmail}" already exists. Please Sign In instead.`);
  }

  // Resolve or auto-generate unique USN / Faculty ID
  let cleanIdentifier = String(identifier || '').trim().toUpperCase();
  if (!cleanIdentifier) {
    if (cleanRole === 'STUDENT') {
      const existingCount = await prisma.user.count({ where: { role: 'STUDENT' } });
      let candidateNum = Math.max(54, existingCount + 2);
      cleanIdentifier = `4SU24IS${String(candidateNum).padStart(3, '0')}`;
      while (await prisma.user.findUnique({ where: { identifier: cleanIdentifier } })) {
        candidateNum++;
        cleanIdentifier = `4SU24IS${String(candidateNum).padStart(3, '0')}`;
      }
    } else {
      let candidateNum = Math.floor(200 + Math.random() * 700);
      cleanIdentifier = `FAC-${cleanDept}-${candidateNum}`;
      while (await prisma.user.findUnique({ where: { identifier: cleanIdentifier } })) {
        candidateNum = Math.floor(200 + Math.random() * 799);
        cleanIdentifier = `FAC-${cleanDept}-${candidateNum}`;
      }
    }
  } else {
    const existingId = await prisma.user.findUnique({ where: { identifier: cleanIdentifier } });
    if (existingId) {
      res.status(400);
      throw new Error(`${cleanRole === 'STUDENT' ? 'USN' : 'Faculty ID'} "${cleanIdentifier}" is already registered.`);
    }
  }

  const passwordHash = await bcrypt.hash(cleanPass, 10);

  const createdUser = await prisma.user.create({
    data: {
      name: cleanName,
      email: cleanEmail,
      identifier: cleanIdentifier,
      passwordHash,
      role: cleanRole,
      department: cleanDept,
      semester: cleanSem,
      section: cleanSec,
      phone: cleanPhone || null,
      skills: cleanRole === 'TEACHER' ? 'Assistant Professor' : '',
      achievements: '',
      activities: '[]',
      gmailAlertsEnabled: true
    }
  });

  // Non-blocking welcome email to registered Gmail
  emailService.sendEmail({
    to: createdUser.email,
    subject: 'Welcome to Smart Student Tracker — Account Created!',
    html: `
      <div style="font-family: Arial, sans-serif; background: #050814; color: #FFFFFF; padding: 24px; border-radius: 16px; border: 1px solid #00F0FF;">
        <h2 style="color: #00F0FF; margin-top: 0;">Welcome, ${createdUser.name}!</h2>
        <p>Your <strong>${createdUser.role}</strong> account has been successfully created using Gmail.</p>
        <div style="background: #0B1026; padding: 14px; border-radius: 10px; border: 1px solid #1A234A; margin: 16px 0; font-size: 13px;">
          <p style="margin: 4px 0;"><strong>Gmail:</strong> ${createdUser.email}</p>
          <p style="margin: 4px 0;"><strong>${createdUser.role === 'STUDENT' ? 'USN' : 'Faculty ID'}:</strong> ${createdUser.identifier}</p>
          <p style="margin: 4px 0;"><strong>Department:</strong> ${createdUser.department}${createdUser.role === 'STUDENT' ? ` • Sem ${createdUser.semester} (Sec ${createdUser.section})` : ''}</p>
        </div>
        <p style="color: #94A3B8; font-size: 12px;">Smart Student Tracker • Dual-Channel Gmail Alerts Active</p>
      </div>
    `
  }).catch(() => {});

  // Welcome in-app notification
  await prisma.reminderNotification.create({
    data: {
      recipientId: createdUser.id,
      title: 'Welcome to Smart Student Tracker!',
      message: `Your ${createdUser.role.toLowerCase()} account (${createdUser.identifier}) is active with Gmail alerts enabled for ${createdUser.email}.`,
      category: 'ANNOUNCEMENT',
      sentToInApp: true,
      sentToGmail: true,
      gmailDeliveryStatus: 'DELIVERED'
    }
  });

  const token = generateToken(createdUser.id);
  const studentDossier = cleanRole === 'STUDENT' ? await buildStudentDossier(createdUser.id) : null;

  let allClassrooms = [];
  if (cleanRole === 'TEACHER') {
    allClassrooms = await prisma.subjectClassroom.findMany({
      orderBy: { code: 'asc' },
      select: { id: true, code: true, name: true }
    });
  }

  res.status(201).json({
    success: true,
    message: `Account created successfully! Welcome, ${createdUser.name} (${createdUser.identifier}).`,
    data: {
      id: createdUser.id,
      name: createdUser.name,
      email: createdUser.email,
      identifier: createdUser.identifier,
      role: createdUser.role.toLowerCase(),
      department: createdUser.department,
      semester: createdUser.semester,
      section: createdUser.section,
      phone: createdUser.phone || '',
      connectedSubjectCode: cleanRole === 'TEACHER' ? (allClassrooms[0]?.code || 'BCS501') : null,
      connectedClassroomId: cleanRole === 'TEACHER' ? (allClassrooms[0]?.id || null) : null,
      taughtClassrooms: cleanRole === 'TEACHER' ? allClassrooms : undefined,
      skills: [],
      achievements: [],
      gmailAlertsEnabled: true,
      studentDossier,
      token
    }
  });
});

// @desc    Get current user profile & overall telemetry
// @route   GET /api/auth/me
// @access  Private
export const getMe = asyncHandler(async (req, res) => {
  if (req.user.role === 'STUDENT') {
    const dossier = await buildStudentDossier(req.user.id);
    if (!dossier) {
      res.status(404);
      throw new Error('Student profile not found');
    }
    return res.status(200).json({ success: true, data: dossier });
  }

  const user = await prisma.user.findUnique({ where: { id: req.user.id } });
  if (!user) {
    res.status(404);
    throw new Error('User profile not found');
  }

  res.status(200).json({
    success: true,
    data: {
      ...user,
      role: user.role.toLowerCase(),
      skills: user.skills ? user.skills.split(',').map((s) => s.trim()).filter(Boolean) : [],
      achievements: user.achievements ? user.achievements.split(',').map((s) => s.trim()).filter(Boolean) : []
    }
  });
});

// @desc    Get student's full activities, attendance, tests, assignments, IA marks, SGPA & CGPA
// @route   GET /api/auth/student-dashboard
// @access  Private (Authenticated student's own dossier; ADMIN/TEACHER can pass ?studentId= or ?usn=)
export const getStudentDashboard = asyncHandler(async (req, res) => {
  let targetUserId = req.user.id;
  const requestedId = req.query.studentId || req.query.usn;
  if (requestedId && (req.user.role === 'ADMIN' || req.user.role === 'TEACHER')) {
    const key = String(requestedId).trim();
    const matched = await prisma.user.findFirst({
      where: {
        OR: [
          { id: key },
          { identifier: key.toUpperCase() },
          { email: key.toLowerCase() }
        ]
      }
    });
    if (!matched) {
      res.status(404);
      throw new Error('Student not found');
    }
    targetUserId = matched.id;
  }

  const dossier = await buildStudentDossier(targetUserId);
  if (!dossier) {
    res.status(404);
    throw new Error('Student dossier not found');
  }

  // Fetch notifications strictly belonging to this student (+ general broadcasts)
  const notifications = await prisma.reminderNotification.findMany({
    where: {
      OR: [{ recipientId: targetUserId }, { recipientId: null }]
    },
    orderBy: { createdAt: 'desc' },
    take: 20
  });

  res.status(200).json({
    success: true,
    data: {
      student: dossier,
      notifications
    }
  });
});

// @desc    Get all students (Admin & Teacher only — strictly blocked for Students)
// @route   GET /api/auth/students
// @access  Private (Admin, Teacher)
export const getAllStudents = asyncHandler(async (req, res) => {
  const students = await prisma.user.findMany({
    where: { role: 'STUDENT' },
    orderBy: { identifier: 'asc' },
    include: {
      attendanceRecords: {
        include: { classroom: { select: { code: true, name: true } } },
        orderBy: { date: 'desc' }
      },
      academicMarks: {
        include: { classroom: { select: { code: true, name: true, credits: true } } }
      }
    }
  });

  const formatted = students.map((st) => {
    const attendance = {};
    st.attendanceRecords.forEach((rec) => {
      const code = rec.classroom?.code || 'OTHER';
      if (!attendance[code]) attendance[code] = { attended: 0, total: 0, percentage: 0 };
      attendance[code].total += 1;
      if (rec.status === 'PRESENT') attendance[code].attended += 1;
    });
    Object.keys(attendance).forEach((code) => {
      const a = attendance[code];
      a.percentage = a.total > 0 ? Number(((a.attended / a.total) * 100).toFixed(1)) : 0;
    });

    const totalClasses = st.attendanceRecords.length;
    const attendedClasses = st.attendanceRecords.filter((r) => r.status === 'PRESENT').length;
    const overallAttendance = totalClasses > 0 ? Number(((attendedClasses / totalClasses) * 100).toFixed(1)) : 0;

    const marks = {};
    let totalCredits = 0;
    let weightedPoints = 0;
    st.academicMarks.forEach((m) => {
      const code = m.classroom?.code || 'OTHER';
      const credits = m.classroom?.credits || 3;
      totalCredits += credits;
      weightedPoints += credits * (m.gradePoint || 0);
      const hasLab = ['BCS502', 'BAIL504', 'BIS586'].includes(code);
      const assignTest1 = m.assignTest1 || m.unitTest1 || 0;
      const assignTest2 = m.assignTest2 || m.unitTest2 || 0;
      const ia1 = m.ia1 || Number((m.cie1 / 2).toFixed(1));
      const ia2 = m.ia2 || Number((m.cie2 / 2).toFixed(1));
      const assignSum = m.assignSum || Number((assignTest1 + assignTest2).toFixed(1));
      const iaSum = m.iaSum || Number((ia1 + ia2).toFixed(1));
      const bothAvg = m.bothAvg || Number(((assignSum + iaSum) / 2).toFixed(1));
      const subAtt = attendance[code];
      const hasSubAtt = Boolean(subAtt && subAtt.total > 0);
      const attPct = hasSubAtt ? subAtt.percentage : null;

      marks[code] = {
        unitTest1: m.unitTest1 || assignTest1,
        unitTest2: m.unitTest2 || assignTest2,
        assignTest1,
        ia1,
        assignTest2,
        ia2,
        labMarks: m.labMarks || 0,
        hasLab,
        assignSum,
        iaSum,
        assignAvg: Number((assignSum / 2).toFixed(1)),
        iaAvg: Number((iaSum / 2).toFixed(1)),
        bothAvg,
        attendancePct: attPct,
        hasAttendanceData: hasSubAtt,
        isEligible: m.isEligible ?? ((!hasSubAtt || attPct >= 75) && assignSum / 2 >= 10 && iaSum / 2 >= 10 && bothAvg >= 20),
        cie1: m.cie1,
        cie2: m.cie2,
        cie3: m.cie3,
        assignment: m.assignmentMarks,
        internalTotal: m.internalTotal,
        see: m.seeMarks,
        total: m.totalMarks,
        grade: m.grade,
        gradePoint: m.gradePoint
      };
    });

    const sgpa = totalCredits > 0 ? Number((weightedPoints / totalCredits).toFixed(2)) : 0;
    const cgpa = sgpa;

    let activities = [];
    if (st.activities) {
      try {
        activities = JSON.parse(st.activities);
      } catch {
        activities = [];
      }
    }

    const attendanceHistory = (st.attendanceRecords || []).map((rec) => ({
      id: rec.id,
      date: rec.date,
      subjectCode: rec.classroom?.code || 'COURSE',
      subjectName: rec.classroom?.name || 'Course Session',
      session: rec.session || 'Morning',
      status: rec.status
    }));

    return {
      id: st.id,
      usn: st.identifier,
      name: st.name,
      email: st.email,
      phone: st.phone || '',
      department: st.department,
      semester: st.semester,
      section: st.section,
      avatar: null,
      sgpa,
      cgpa,
      totalClasses,
      attendedClasses,
      hasAttendanceData: totalClasses > 0,
      hasMarksData: st.academicMarks.length > 0,
      skills: st.skills ? st.skills.split(',').map((s) => s.trim()).filter(Boolean) : [],
      achievements: st.achievements ? st.achievements.split(',').map((s) => s.trim()).filter(Boolean) : [],
      activities,
      attendance,
      attendanceHistory,
      overallAttendance,
      gmailAlertsEnabled: st.gmailAlertsEnabled,
      marks
    };
  });

  res.status(200).json({
    success: true,
    count: formatted.length,
    data: formatted
  });
});

// @desc    Update profile preferences & Gmail alerts toggle
// @route   PUT /api/auth/profile
// @access  Private
export const updateProfile = asyncHandler(async (req, res) => {
  const { phone, skills, achievements, gmailAlertsEnabled, email } = req.body;

  const updatedUser = await prisma.user.update({
    where: { id: req.user.id },
    data: {
      phone: phone !== undefined ? phone : undefined,
      email: email ? email.trim().toLowerCase() : undefined,
      skills: Array.isArray(skills) ? skills.join(', ') : skills,
      achievements: Array.isArray(achievements) ? achievements.join(', ') : achievements,
      gmailAlertsEnabled: gmailAlertsEnabled !== undefined ? Boolean(gmailAlertsEnabled) : undefined
    }
  });

  res.status(200).json({
    success: true,
    message: 'Profile preferences updated successfully!',
    data: updatedUser
  });
});

// @desc    Send test reminder to user's Gmail
// @route   POST /api/auth/test-gmail
// @access  Private
export const sendTestGmail = asyncHandler(async (req, res) => {
  const user = req.user;
  const result = await emailService.sendTestEmail(user.email, user.name);

  res.status(200).json({
    success: true,
    message: `Test verification reminder dispatched to ${user.email}`,
    data: result
  });
});

// @desc    Create a new student in SQLite DB
// @route   POST /api/auth/students
// @access  Private (Admin, Teacher)
export const createStudent = asyncHandler(async (req, res) => {
  const {
    usn,
    name,
    email,
    phone = '',
    department = 'ISE',
    semester = 5,
    section = 'A',
    skills = [],
    achievements = [],
    activities = [],
    gmailAlertsEnabled = true,
    newPassword,
    password
  } = req.body;

  if (!usn || !name || !email) {
    res.status(400);
    throw new Error('USN, Name, and Email are required');
  }

  const cleanUsn = String(usn).trim().toUpperCase();
  const cleanEmail = String(email).trim().toLowerCase();

  const existing = await prisma.user.findFirst({
    where: { OR: [{ identifier: cleanUsn }, { email: cleanEmail }] }
  });

  if (existing) {
    res.status(400);
    throw new Error(`Account with USN/ID "${cleanUsn}" or Email "${cleanEmail}" already exists.`);
  }

  const rawPass = String(newPassword || password || 'sdmit.in').trim() || 'sdmit.in';
  const passwordHash = await bcrypt.hash(rawPass, 10);
  const created = await prisma.user.create({
    data: {
      name: String(name).trim(),
      email: cleanEmail,
      identifier: cleanUsn,
      passwordHash,
      role: 'STUDENT',
      department: String(department || 'ISE').trim(),
      semester: Number(semester) || 5,
      section: String(section || 'A').trim().toUpperCase(),
      phone: String(phone || '').trim() || null,
      skills: Array.isArray(skills) ? skills.join(', ') : String(skills || ''),
      achievements: Array.isArray(achievements) ? achievements.join(', ') : String(achievements || ''),
      activities: Array.isArray(activities) ? JSON.stringify(activities) : (String(activities || '[]') || '[]'),
      gmailAlertsEnabled: Boolean(gmailAlertsEnabled)
    }
  });

  const dossier = await buildStudentDossier(created.id);
  res.status(201).json({
    success: true,
    message: `Enrolled ${created.name} (${created.identifier}) into database.`,
    data: dossier
  });
});

// @desc    Update a student's profile details in SQLite DB (Admin / Teacher)
// @route   PUT /api/auth/students/:identifier
// @access  Private (Admin, Teacher)
export const updateStudentRecord = asyncHandler(async (req, res) => {
  const targetKey = String(req.params.identifier || '').trim();
  const existing = await prisma.user.findFirst({
    where: {
      role: req.user?.role === 'ADMIN' ? undefined : 'STUDENT',
      OR: [{ id: targetKey }, { identifier: targetKey }, { identifier: targetKey.toUpperCase() }, { email: targetKey.toLowerCase() }]
    }
  });

  if (!existing) {
    res.status(404);
    throw new Error('Student record not found');
  }

  const { usn, identifier, name, email, phone, role, department, semester, section, skills, achievements, activities, gmailAlertsEnabled, newPassword } = req.body;
  const nextUsn = (usn ?? identifier) !== undefined && String(usn ?? identifier).trim()
    ? String(usn ?? identifier).trim().toUpperCase()
    : undefined;
  const nextEmail = email !== undefined && String(email).trim()
    ? String(email).trim().toLowerCase()
    : undefined;

  if (nextUsn && nextUsn !== existing.identifier) {
    const dupId = await prisma.user.findFirst({
      where: { identifier: nextUsn, NOT: { id: existing.id } }
    });
    if (dupId) {
      res.status(400);
      throw new Error(`USN / ID "${nextUsn}" is already assigned to ${dupId.name}.`);
    }
  }

  if (nextEmail && nextEmail !== existing.email) {
    const dupEmail = await prisma.user.findFirst({
      where: { email: nextEmail, NOT: { id: existing.id } }
    });
    if (dupEmail) {
      res.status(400);
      throw new Error(`Email "${nextEmail}" is already assigned to ${dupEmail.name}.`);
    }
  }

  const updateData = {
    identifier: nextUsn,
    name: name !== undefined ? String(name).trim() : undefined,
    email: nextEmail,
    phone: phone !== undefined ? (String(phone).trim() || null) : undefined,
    department: department !== undefined ? String(department).trim() : undefined,
    semester: semester !== undefined ? Number(semester) : undefined,
    section: section !== undefined ? String(section).trim().toUpperCase() : undefined,
    skills: skills !== undefined ? (Array.isArray(skills) ? skills.join(', ') : String(skills)) : undefined,
    achievements: achievements !== undefined ? (Array.isArray(achievements) ? achievements.join(', ') : String(achievements)) : undefined,
    activities: activities !== undefined ? (Array.isArray(activities) ? JSON.stringify(activities) : String(activities)) : undefined,
    gmailAlertsEnabled: gmailAlertsEnabled !== undefined ? Boolean(gmailAlertsEnabled) : undefined
  };

  if (req.user?.role === 'ADMIN') {
    if (role !== undefined && ['ADMIN', 'TEACHER', 'STUDENT'].includes(String(role).toUpperCase())) {
      updateData.role = String(role).toUpperCase();
    }
    if (newPassword && String(newPassword).trim()) {
      updateData.passwordHash = await bcrypt.hash(String(newPassword).trim(), 10);
    }
  }

  await prisma.user.update({
    where: { id: existing.id },
    data: updateData
  });

  const dossier = await buildStudentDossier(existing.id);
  res.status(200).json({
    success: true,
    message: `Updated dossier for ${dossier.name} (${dossier.usn}).`,
    data: dossier
  });
});

// @desc    Delete a student from SQLite DB
// @route   DELETE /api/auth/students/:identifier
// @access  Private (Admin)
export const deleteStudent = asyncHandler(async (req, res) => {
  const targetKey = String(req.params.identifier || '').trim();
  const existing = await prisma.user.findFirst({
    where: {
      role: 'STUDENT',
      OR: [{ id: targetKey }, { identifier: targetKey.toUpperCase() }, { email: targetKey.toLowerCase() }]
    }
  });

  if (!existing) {
    res.status(404);
    throw new Error('Student not found');
  }

  await prisma.user.delete({ where: { id: existing.id } });
  res.status(200).json({
    success: true,
    message: `Removed ${existing.name} (${existing.identifier}) from database.`
  });
});

// @desc    Get all faculty teachers from SQLite DB
// @route   GET /api/auth/teachers
// @access  Private (Admin, Teacher)
export const getAllTeachers = asyncHandler(async (req, res) => {
  const teachers = await prisma.user.findMany({
    where: { role: 'TEACHER' },
    include: {
      taughtClassrooms: { select: { code: true, name: true } }
    },
    orderBy: { identifier: 'asc' }
  });

  const formatted = teachers.map((t) => ({
    id: t.identifier,
    dbId: t.id,
    name: t.name,
    email: t.email,
    role: t.role.toLowerCase(),
    department: t.department,
    designation: t.skills || 'Assistant Professor',
    phone: t.phone || '',
    gmailAlertsEnabled: t.gmailAlertsEnabled,
    subjects: (t.taughtClassrooms || []).map((c) => c.code),
    avatar: null
  }));

  res.status(200).json({
    success: true,
    count: formatted.length,
    data: formatted
  });
});

// @desc    Create new faculty teacher in SQLite DB
// @route   POST /api/auth/teachers
// @access  Private (Admin)
export const createTeacher = asyncHandler(async (req, res) => {
  const { identifier: requestedId, name, email, department = 'ISE', designation = 'Assistant Professor', phone = '', subjects = [], gmailAlertsEnabled = true, newPassword } = req.body;

  if (!name || !email) {
    res.status(400);
    throw new Error('Faculty Name and Email are required');
  }

  const cleanEmail = String(email).trim().toLowerCase();
  const cleanId = requestedId && String(requestedId).trim()
    ? String(requestedId).trim().toUpperCase()
    : `FAC-${String(department || 'ISE').toUpperCase()}-${Math.floor(200 + Math.random() * 700)}`;

  const existing = await prisma.user.findFirst({
    where: { OR: [{ email: cleanEmail }, { identifier: cleanId }] }
  });
  if (existing) {
    res.status(400);
    throw new Error(`Account with email "${cleanEmail}" or ID "${cleanId}" already exists.`);
  }

  const passwordHash = await bcrypt.hash(newPassword && String(newPassword).trim() ? String(newPassword).trim() : 'faculty2026', 10);

  const created = await prisma.user.create({
    data: {
      name: String(name).trim(),
      email: cleanEmail,
      identifier: cleanId,
      passwordHash,
      role: 'TEACHER',
      department: String(department || 'ISE').trim(),
      phone: String(phone || '').trim() || null,
      skills: String(designation || 'Assistant Professor'),
      gmailAlertsEnabled: Boolean(gmailAlertsEnabled)
    }
  });

  // Assign requested subject classrooms to this teacher if provided
  const subjectCodes = Array.isArray(subjects)
    ? subjects.map(s => String(s).trim().toUpperCase()).filter(Boolean)
    : typeof subjects === 'string'
      ? subjects.split(',').map(s => s.trim().toUpperCase()).filter(Boolean)
      : [];

  if (subjectCodes.length > 0) {
    await prisma.subjectClassroom.updateMany({
      where: { code: { in: subjectCodes } },
      data: { teacherId: created.id }
    });
  }

  const assignedClassrooms = await prisma.subjectClassroom.findMany({
    where: { teacherId: created.id },
    select: { code: true }
  });

  res.status(201).json({
    success: true,
    message: `Appointed ${created.name} (${created.identifier}).`,
    data: {
      id: created.identifier,
      dbId: created.id,
      name: created.name,
      email: created.email,
      role: created.role.toLowerCase(),
      department: created.department,
      designation,
      phone: created.phone || '',
      gmailAlertsEnabled: created.gmailAlertsEnabled,
      subjects: assignedClassrooms.map(c => c.code),
      avatar: null
    }
  });
});

// @desc    Update faculty teacher details & assigned classrooms in SQLite DB
// @route   PUT /api/auth/teachers/:id
// @access  Private (Admin)
export const updateTeacher = asyncHandler(async (req, res) => {
  const key = String(req.params.id || '').trim();
  const existing = await prisma.user.findFirst({
    where: {
      role: 'TEACHER',
      OR: [{ id: key }, { identifier: key }, { identifier: key.toUpperCase() }, { email: key.toLowerCase() }]
    }
  });

  if (!existing) {
    res.status(404);
    throw new Error('Faculty member not found');
  }

  const { identifier, name, email, role, department, designation, phone, subjects, gmailAlertsEnabled, newPassword } = req.body;
  const nextId = identifier !== undefined && String(identifier).trim() ? String(identifier).trim().toUpperCase() : undefined;
  const nextEmail = email !== undefined && String(email).trim() ? String(email).trim().toLowerCase() : undefined;

  if (nextId && nextId !== existing.identifier) {
    const dupId = await prisma.user.findFirst({ where: { identifier: nextId, NOT: { id: existing.id } } });
    if (dupId) {
      res.status(400);
      throw new Error(`Faculty ID "${nextId}" is already assigned to ${dupId.name}.`);
    }
  }
  if (nextEmail && nextEmail !== existing.email) {
    const dupEmail = await prisma.user.findFirst({ where: { email: nextEmail, NOT: { id: existing.id } } });
    if (dupEmail) {
      res.status(400);
      throw new Error(`Email "${nextEmail}" is already assigned to ${dupEmail.name}.`);
    }
  }

  const updateData = {
    identifier: nextId,
    name: name !== undefined ? String(name).trim() : undefined,
    email: nextEmail,
    role: role !== undefined && ['ADMIN', 'TEACHER', 'STUDENT'].includes(String(role).toUpperCase())
      ? String(role).toUpperCase()
      : undefined,
    department: department !== undefined ? String(department).trim() : undefined,
    phone: phone !== undefined ? (String(phone).trim() || null) : undefined,
    skills: designation !== undefined ? String(designation).trim() : undefined,
    gmailAlertsEnabled: gmailAlertsEnabled !== undefined ? Boolean(gmailAlertsEnabled) : undefined
  };

  if (newPassword && String(newPassword).trim()) {
    updateData.passwordHash = await bcrypt.hash(String(newPassword).trim(), 10);
  }

  const updated = await prisma.user.update({
    where: { id: existing.id },
    data: updateData
  });

  // Update classroom assignments if subjects array/string was explicitly provided
  if (subjects !== undefined) {
    const subjectCodes = Array.isArray(subjects)
      ? subjects.map(s => String(s).trim().toUpperCase()).filter(Boolean)
      : String(subjects).split(',').map(s => s.trim().toUpperCase()).filter(Boolean);

    if (subjectCodes.length > 0) {
      await prisma.subjectClassroom.updateMany({
        where: { code: { in: subjectCodes } },
        data: { teacherId: updated.id }
      });
    }
  }

  const assignedClassrooms = await prisma.subjectClassroom.findMany({
    where: { teacherId: updated.id },
    select: { code: true }
  });

  res.status(200).json({
    success: true,
    message: `Updated faculty ${updated.name} (${updated.identifier}).`,
    data: {
      id: updated.identifier,
      dbId: updated.id,
      name: updated.name,
      email: updated.email,
      role: updated.role.toLowerCase(),
      department: updated.department,
      designation: updated.skills || 'Assistant Professor',
      phone: updated.phone || '',
      gmailAlertsEnabled: updated.gmailAlertsEnabled,
      subjects: assignedClassrooms.map(c => c.code),
      avatar: null
    }
  });
});

// @desc    Admin: Get ALL users (Admins, Teachers, Students)
// @route   GET /api/auth/users
// @access  Private (Admin)
export const getAllUsers = asyncHandler(async (req, res) => {
  const users = await prisma.user.findMany({
    select: {
      id: true,
      identifier: true,
      name: true,
      email: true,
      role: true,
      department: true,
      semester: true,
      section: true,
      phone: true,
      skills: true,
      achievements: true,
      gmailAlertsEnabled: true,
      createdAt: true
    },
    orderBy: [{ role: 'asc' }, { identifier: 'asc' }]
  });

  res.status(200).json({
    success: true,
    count: users.length,
    data: users.map(u => ({ ...u, role: u.role.toLowerCase() }))
  });
});

// @desc    Admin: Create ANY user account (ADMIN, TEACHER, STUDENT)
// @route   POST /api/auth/users
// @access  Private (Admin)
export const createUserByAdmin = asyncHandler(async (req, res) => {
  const {
    identifier,
    usn,
    name,
    email,
    role = 'STUDENT',
    department = 'ISE',
    semester = 5,
    section = 'A',
    phone = '',
    skills = '',
    achievements = '',
    gmailAlertsEnabled = true,
    newPassword,
    password
  } = req.body;

  const cleanRole = String(role || 'STUDENT').toUpperCase();
  if (!['ADMIN', 'TEACHER', 'STUDENT'].includes(cleanRole)) {
    res.status(400);
    throw new Error('Role must be ADMIN, TEACHER, or STUDENT');
  }
  const cleanName = String(name || '').trim();
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanId = String(identifier || usn || '').trim();
  if (!cleanName || !cleanEmail || !cleanId) {
    res.status(400);
    throw new Error('Identifier (USN / Faculty ID / Admin ID), Name, and Email are required');
  }

  const normalizedId = cleanRole === 'ADMIN' ? cleanId : cleanId.toUpperCase();
  const dup = await prisma.user.findFirst({
    where: { OR: [{ email: cleanEmail }, { identifier: normalizedId }] }
  });
  if (dup) {
    res.status(400);
    throw new Error(`User with Email "${cleanEmail}" or ID "${normalizedId}" already exists.`);
  }

  const defaultPass = cleanRole === 'ADMIN' ? 'Admin@123' : cleanRole === 'TEACHER' ? 'faculty2026' : 'sdmit.in';
  const passwordHash = await bcrypt.hash(String(newPassword || password || defaultPass).trim() || defaultPass, 10);

  const created = await prisma.user.create({
    data: {
      identifier: normalizedId,
      name: cleanName,
      email: cleanEmail,
      passwordHash,
      role: cleanRole,
      department: String(department || 'ISE').trim(),
      semester: Number(semester) || 5,
      section: String(section || 'A').trim().toUpperCase(),
      phone: String(phone || '').trim() || null,
      skills: Array.isArray(skills) ? skills.join(', ') : String(skills || ''),
      achievements: Array.isArray(achievements) ? achievements.join(', ') : String(achievements || ''),
      activities: '[]',
      gmailAlertsEnabled: Boolean(gmailAlertsEnabled)
    }
  });

  res.status(201).json({
    success: true,
    message: `Created ${created.role} account ${created.name} (${created.identifier}).`,
    data: {
      id: created.id,
      identifier: created.identifier,
      name: created.name,
      email: created.email,
      role: created.role.toLowerCase(),
      department: created.department,
      semester: created.semester,
      section: created.section,
      phone: created.phone || '',
      skills: created.skills || '',
      achievements: created.achievements || '',
      gmailAlertsEnabled: created.gmailAlertsEnabled
    }
  });
});

// @desc    Admin update any user account (identifier/USN, email, role, password, flags, etc.)
// @route   PUT /api/auth/users/:id
// @access  Private (Admin)
export const updateUserByAdmin = asyncHandler(async (req, res) => {
  const key = String(req.params.id || '').trim();
  const existing = await prisma.user.findFirst({
    where: {
      OR: [{ id: key }, { identifier: key }, { identifier: key.toUpperCase() }, { email: key.toLowerCase() }]
    }
  });

  if (!existing) {
    res.status(404);
    throw new Error('User not found');
  }

  const { identifier, usn, name, email, role, department, semester, section, phone, gmailAlertsEnabled, skills, achievements, newPassword } = req.body;
  const nextEmail = email !== undefined && String(email).trim() ? String(email).trim().toLowerCase() : undefined;
  const rawNextId = identifier ?? usn;
  const nextId = rawNextId !== undefined && String(rawNextId).trim()
    ? String(rawNextId).trim()
    : undefined;

  if (nextId && nextId !== existing.identifier) {
    const dupId = await prisma.user.findFirst({ where: { identifier: nextId, NOT: { id: existing.id } } });
    if (dupId) {
      res.status(400);
      throw new Error(`Identifier "${nextId}" is already in use by ${dupId.name}.`);
    }
  }
  if (nextEmail && nextEmail !== existing.email) {
    const dupEmail = await prisma.user.findFirst({ where: { email: nextEmail, NOT: { id: existing.id } } });
    if (dupEmail) {
      res.status(400);
      throw new Error(`Email "${nextEmail}" is already in use by ${dupEmail.name}.`);
    }
  }

  const updateData = {
    identifier: nextId,
    name: name !== undefined ? String(name).trim() : undefined,
    email: nextEmail,
    role: role !== undefined && ['ADMIN', 'TEACHER', 'STUDENT'].includes(String(role).toUpperCase())
      ? String(role).toUpperCase()
      : undefined,
    department: department !== undefined ? String(department).trim() : undefined,
    semester: semester !== undefined ? Number(semester) : undefined,
    section: section !== undefined ? String(section).trim().toUpperCase() : undefined,
    phone: phone !== undefined ? (String(phone).trim() || null) : undefined,
    gmailAlertsEnabled: gmailAlertsEnabled !== undefined ? Boolean(gmailAlertsEnabled) : undefined,
    skills: skills !== undefined ? (Array.isArray(skills) ? skills.join(', ') : String(skills)) : undefined,
    achievements: achievements !== undefined ? (Array.isArray(achievements) ? achievements.join(', ') : String(achievements)) : undefined
  };

  if (newPassword && String(newPassword).trim()) {
    updateData.passwordHash = await bcrypt.hash(String(newPassword).trim(), 10);
  }

  const updated = await prisma.user.update({
    where: { id: existing.id },
    data: updateData
  });

  res.status(200).json({
    success: true,
    message: `Updated user ${updated.name} (${updated.identifier}).`,
    data: {
      id: updated.id,
      identifier: updated.identifier,
      name: updated.name,
      email: updated.email,
      role: updated.role.toLowerCase(),
      department: updated.department,
      semester: updated.semester,
      section: updated.section,
      phone: updated.phone || '',
      skills: updated.skills || '',
      achievements: updated.achievements || '',
      gmailAlertsEnabled: updated.gmailAlertsEnabled
    }
  });
});

// @desc    Admin: Delete ANY user account
// @route   DELETE /api/auth/users/:id
// @access  Private (Admin)
export const deleteUserByAdmin = asyncHandler(async (req, res) => {
  const key = String(req.params.id || '').trim();
  const existing = await prisma.user.findFirst({
    where: {
      OR: [{ id: key }, { identifier: key }, { identifier: key.toUpperCase() }, { email: key.toLowerCase() }]
    }
  });

  if (!existing) {
    res.status(404);
    throw new Error('User not found');
  }

  if (existing.id === req.user.id) {
    res.status(400);
    throw new Error('You cannot delete the currently signed-in Admin account.');
  }

  await prisma.user.delete({ where: { id: existing.id } });
  res.status(200).json({
    success: true,
    message: `Deleted user ${existing.name} (${existing.identifier}).`
  });
});

// @desc    Admin reset any user's password
// @route   PUT /api/auth/users/:id/password
// @access  Private (Admin)
export const resetUserPassword = asyncHandler(async (req, res) => {
  const key = String(req.params.id || '').trim();
  const { password } = req.body;

  if (!password || String(password).trim().length < 4) {
    res.status(400);
    throw new Error('New password must be at least 4 characters');
  }

  const existing = await prisma.user.findFirst({
    where: {
      OR: [{ id: key }, { identifier: key.toUpperCase() }, { email: key.toLowerCase() }]
    }
  });

  if (!existing) {
    res.status(404);
    throw new Error('User not found');
  }

  const passwordHash = await bcrypt.hash(String(password).trim(), 10);
  await prisma.user.update({
    where: { id: existing.id },
    data: { passwordHash }
  });

  res.status(200).json({
    success: true,
    message: `Password reset successfully for ${existing.name} (${existing.identifier}).`
  });
});

// @desc    Delete faculty teacher from SQLite DB
// @route   DELETE /api/auth/teachers/:id
// @access  Private (Admin)
export const deleteTeacher = asyncHandler(async (req, res) => {
  const key = String(req.params.id || '').trim();
  const existing = await prisma.user.findFirst({
    where: {
      role: 'TEACHER',
      OR: [{ id: key }, { identifier: key.toUpperCase() }]
    }
  });

  if (!existing) {
    res.status(404);
    throw new Error('Faculty member not found');
  }

  await prisma.user.delete({ where: { id: existing.id } });
  res.status(200).json({
    success: true,
    message: `Decommissioned faculty ${existing.name} (${existing.identifier}).`
  });
});
