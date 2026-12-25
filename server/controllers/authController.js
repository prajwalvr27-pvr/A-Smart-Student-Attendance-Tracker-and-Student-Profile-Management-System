import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { asyncHandler } from '../middleware/errorMiddleware.js';
import { emailService } from '../services/emailService.js';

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
  const { usn, name, email, phone = '', department = 'ISE', semester = 5, section = 'A', skills = [], achievements = [] } = req.body;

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
    throw new Error(`Student with USN ${cleanUsn} or Email ${cleanEmail} already exists.`);
  }

  const passwordHash = await bcrypt.hash('sdmit.in', 10);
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
      phone: String(phone || '').trim(),
      skills: Array.isArray(skills) ? skills.join(', ') : String(skills || ''),
      achievements: Array.isArray(achievements) ? achievements.join(', ') : String(achievements || ''),
      activities: '[]',
      gmailAlertsEnabled: true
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
      role: 'STUDENT',
      OR: [{ id: targetKey }, { identifier: targetKey.toUpperCase() }, { email: targetKey.toLowerCase() }]
    }
  });

  if (!existing) {
    res.status(404);
    throw new Error('Student record not found');
  }

  const { usn, name, email, phone, department, semester, section, skills, achievements, activities, gmailAlertsEnabled, newPassword } = req.body;
  const updateData = {
    identifier: usn !== undefined && String(usn).trim() ? String(usn).trim().toUpperCase() : undefined,
    name: name !== undefined ? String(name).trim() : undefined,
    email: email !== undefined ? String(email).trim().toLowerCase() : undefined,
    phone: phone !== undefined ? String(phone).trim() : undefined,
    department: department !== undefined ? String(department).trim() : undefined,
    semester: semester !== undefined ? Number(semester) : undefined,
    section: section !== undefined ? String(section).trim().toUpperCase() : undefined,
    skills: skills !== undefined ? (Array.isArray(skills) ? skills.join(', ') : String(skills)) : undefined,
    achievements: achievements !== undefined ? (Array.isArray(achievements) ? achievements.join(', ') : String(achievements)) : undefined,
    activities: activities !== undefined ? (Array.isArray(activities) ? JSON.stringify(activities) : String(activities)) : undefined,
    gmailAlertsEnabled: gmailAlertsEnabled !== undefined ? Boolean(gmailAlertsEnabled) : undefined
  };

  if (newPassword && String(newPassword).trim() && req.user?.role === 'ADMIN') {
    updateData.passwordHash = await bcrypt.hash(String(newPassword).trim(), 10);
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
    department: t.department,
    designation: t.skills || 'Assistant Professor',
    phone: t.phone || '',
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
  const { name, email, department = 'ISE', designation = 'Assistant Professor', phone = '', subjects = [], newPassword } = req.body;

  if (!name || !email) {
    res.status(400);
    throw new Error('Faculty Name and Email are required');
  }

  const cleanEmail = String(email).trim().toLowerCase();
  const existing = await prisma.user.findFirst({ where: { email: cleanEmail } });
  if (existing) {
    res.status(400);
    throw new Error(`Account with email ${cleanEmail} already exists.`);
  }

  const identifier = `FAC-${String(department || 'ISE').toUpperCase()}-${Math.floor(200 + Math.random() * 700)}`;
  const passwordHash = await bcrypt.hash(newPassword && String(newPassword).trim() ? String(newPassword).trim() : 'faculty2026', 10);

  const created = await prisma.user.create({
    data: {
      name: String(name).trim(),
      email: cleanEmail,
      identifier,
      passwordHash,
      role: 'TEACHER',
      department: String(department || 'ISE').trim(),
      phone: String(phone || '').trim(),
      skills: String(designation || 'Assistant Professor'),
      gmailAlertsEnabled: true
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
      department: created.department,
      designation,
      phone: created.phone || '',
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
      OR: [{ id: key }, { identifier: key.toUpperCase() }, { email: key.toLowerCase() }]
    }
  });

  if (!existing) {
    res.status(404);
    throw new Error('Faculty member not found');
  }

  const { name, email, department, designation, phone, subjects, gmailAlertsEnabled, newPassword } = req.body;
  const updateData = {
    name: name !== undefined ? String(name).trim() : undefined,
    email: email !== undefined ? String(email).trim().toLowerCase() : undefined,
    department: department !== undefined ? String(department).trim() : undefined,
    phone: phone !== undefined ? String(phone).trim() : undefined,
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
      department: updated.department,
      designation: updated.skills || 'Assistant Professor',
      phone: updated.phone || '',
      subjects: assignedClassrooms.map(c => c.code),
      avatar: null
    }
  });
});

// @desc    Admin update any user account (role, email, flags, etc.)
// @route   PUT /api/auth/users/:id
// @access  Private (Admin)
export const updateUserByAdmin = asyncHandler(async (req, res) => {
  const key = String(req.params.id || '').trim();
  const existing = await prisma.user.findFirst({
    where: {
      OR: [{ id: key }, { identifier: key.toUpperCase() }, { email: key.toLowerCase() }]
    }
  });

  if (!existing) {
    res.status(404);
    throw new Error('User not found');
  }

  const { name, email, role, department, semester, section, phone, gmailAlertsEnabled, skills, achievements } = req.body;
  const updated = await prisma.user.update({
    where: { id: existing.id },
    data: {
      name: name !== undefined ? String(name).trim() : undefined,
      email: email !== undefined ? String(email).trim().toLowerCase() : undefined,
      role: role !== undefined && ['ADMIN', 'TEACHER', 'STUDENT'].includes(String(role).toUpperCase())
        ? String(role).toUpperCase()
        : undefined,
      department: department !== undefined ? String(department).trim() : undefined,
      semester: semester !== undefined ? Number(semester) : undefined,
      section: section !== undefined ? String(section).trim().toUpperCase() : undefined,
      phone: phone !== undefined ? String(phone).trim() : undefined,
      gmailAlertsEnabled: gmailAlertsEnabled !== undefined ? Boolean(gmailAlertsEnabled) : undefined,
      skills: skills !== undefined ? (Array.isArray(skills) ? skills.join(', ') : String(skills)) : undefined,
      achievements: achievements !== undefined ? (Array.isArray(achievements) ? achievements.join(', ') : String(achievements)) : undefined
    }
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
      gmailAlertsEnabled: updated.gmailAlertsEnabled
    }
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
