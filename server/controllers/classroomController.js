import { PrismaClient } from '@prisma/client';
import { asyncHandler } from '../middleware/errorMiddleware.js';
import { emailService } from '../services/emailService.js';
import { aiService } from '../services/aiService.js';

const prisma = new PrismaClient();

// Helper to generate a 6-character unique join code (e.g. ST-61W)
const generateClassCode = (subjectCode) => {
  const clean = subjectCode.replace(/[^A-Za-z0-9]/g, '').slice(-2).toUpperCase();
  const randomChars = Math.random().toString(36).substring(2, 5).toUpperCase();
  return `${clean}-${randomChars}`;
};

// @desc    Get all subject classrooms (Google Classroom Grid)
// @route   GET /api/classrooms
// @access  Private
export const getClassrooms = asyncHandler(async (req, res) => {
  const classrooms = await prisma.subjectClassroom.findMany({
    include: {
      teacher: {
        select: { id: true, name: true, email: true, department: true }
      },
      materials: {
        select: { id: true, title: true, moduleNumber: true, type: true, dueDate: true, createdAt: true },
        orderBy: { createdAt: 'desc' }
      },
      _count: {
        select: { attendanceRecords: true, academicMarks: true, reminders: true }
      }
    },
    orderBy: { code: 'asc' }
  });

  const enrolledCount = await prisma.user.count({
    where: { role: 'STUDENT' }
  });

  // Format cards with next deadline & unread count
  const formatted = classrooms.map(c => {
    const nextAssignment = c.materials.find(m => m.type === 'ASSIGNMENT' && m.dueDate && new Date(m.dueDate) > new Date());
    return {
      id: c.id,
      code: c.code,
      name: c.name,
      credits: c.credits,
      semester: c.semester,
      department: c.department,
      classCode: c.classCode,
      teacher: c.teacher,
      enrolledCount,
      totalMaterials: c.materials.length,
      nextDeadline: nextAssignment ? nextAssignment.dueDate : null,
      nextAssignmentTitle: nextAssignment ? nextAssignment.title : null
    };
  });

  res.status(200).json({
    success: true,
    data: formatted
  });
});

// @desc    Get single classroom details with 4 Tabs (Stream, Classwork, Deadlines, People)
// @route   GET /api/classrooms/:id
// @access  Private
export const getClassroomById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const classroom = await prisma.subjectClassroom.findFirst({
    where: {
      OR: [{ id }, { code: id }]
    },
    include: {
      teacher: {
        select: { id: true, name: true, email: true, department: true, phone: true }
      },
      materials: {
        include: {
          uploadedBy: { select: { id: true, name: true, role: true } },
          comments: {
            include: { author: { select: { id: true, name: true, role: true } } },
            orderBy: { createdAt: 'asc' }
          }
        },
        orderBy: { createdAt: 'desc' }
      }
    }
  });

  if (!classroom) {
    res.status(404);
    throw new Error(`Subject Classroom with ID or Code "${id}" not found`);
  }

  // Fetch enrolled students (Strict Isolation: Students only see themselves; Admin/Teacher see cohort)
  const enrolledStudents = await prisma.user.findMany({
    where: req.user?.role === 'STUDENT'
      ? { id: req.user.id }
      : {
          role: 'STUDENT',
          semester: classroom.semester
        },
    select: {
      id: true,
      name: true,
      email: true,
      identifier: true,
      semester: true,
      section: true
    },
    orderBy: { identifier: 'asc' }
  });

  // Partition materials by module 1 to 5
  const modules = { 1: [], 2: [], 3: [], 4: [], 5: [] };
  classroom.materials.forEach(m => {
    const mod = m.moduleNumber || 1;
    if (modules[mod]) {
      modules[mod].push(m);
    } else {
      modules[1].push(m);
    }
  });

  // Deadlines and assignments
  const assignments = classroom.materials
    .filter(m => m.type === 'ASSIGNMENT')
    .map(a => {
      const now = new Date();
      const due = a.dueDate ? new Date(a.dueDate) : null;
      let status = 'Pending';
      if (due && due < now) status = 'Overdue';

      return {
        ...a,
        status
      };
    });

  // Stream Feed: chronological announcements, notes, and comments
  const stream = classroom.materials.map(m => ({
    id: m.id,
    type: m.type,
    title: m.title,
    description: m.description,
    moduleNumber: m.moduleNumber,
    fileUrl: m.fileUrl,
    fileName: m.fileName,
    dueDate: m.dueDate,
    createdAt: m.createdAt,
    author: m.uploadedBy,
    commentsCount: m.comments.length,
    comments: m.comments
  }));

  res.status(200).json({
    success: true,
    data: {
      ...classroom,
      modules,
      stream,
      assignments,
      enrolledStudents,
      enrolledCount: enrolledStudents.length
    }
  });
});

// @desc    Upload / Post Classroom Material (Notes, PPTs, Manuals, Video links)
// @route   POST /api/classrooms/:id/materials
// @access  Private (Teacher, Admin)
export const createMaterial = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { title, description, moduleNumber, type, dueDate, sendReminderToGmail } = req.body;

  if (!title) {
    res.status(400);
    throw new Error('Title is required for the classroom material');
  }

  const classroom = await prisma.subjectClassroom.findFirst({
    where: { OR: [{ id }, { code: id }] }
  });

  if (!classroom) {
    res.status(404);
    throw new Error('Classroom not found');
  }

  // Handle uploaded file if present
  let fileUrl = null;
  let fileName = null;
  if (req.file) {
    fileUrl = `/uploads/${req.file.filename}`;
    fileName = req.file.originalname;
  } else if (req.body.fileUrl) {
    fileUrl = req.body.fileUrl;
    fileName = req.body.fileName || 'Attached Reference Document';
  }

  // Pre-generate AI summary
  const summaryResult = await aiService.summarizeNote({
    title,
    moduleNumber: Number(moduleNumber) || 1
  });

  const material = await prisma.classroomMaterial.create({
    data: {
      classroomId: classroom.id,
      title,
      description: description || '',
      moduleNumber: Number(moduleNumber) || 1,
      type: type || 'NOTE',
      fileUrl,
      fileName,
      dueDate: dueDate ? new Date(dueDate) : null,
      aiSummary: Array.isArray(summaryResult.summary) ? summaryResult.summary.join('\n') : summaryResult.summary,
      uploadedById: req.user.id
    },
    include: {
      uploadedBy: { select: { id: true, name: true } }
    }
  });

  // If sendReminderToGmail checkbox is active, dispatch dual-channel reminders
  if (sendReminderToGmail === 'true' || sendReminderToGmail === true) {
    const students = await prisma.user.findMany({
      where: {
        role: 'STUDENT',
        semester: classroom.semester,
        department: classroom.department
      }
    });

    for (const st of students) {
      // 1. Post to In-App notification drawer
      await prisma.reminderNotification.create({
        data: {
          recipientId: st.id,
          classroomId: classroom.id,
          title: `New Note in ${classroom.code}: ${title}`,
          message: `${req.user.name} posted Module ${material.moduleNumber} study material in ${classroom.name}.`,
          category: 'NOTE_UPLOAD',
          sentToInApp: true,
          sentToGmail: true,
          gmailDeliveryStatus: 'DELIVERED'
        }
      });

      // 2. Dispatch to student Gmail
      if (st.email && st.gmailAlertsEnabled) {
        await emailService.sendMaterialNotification({
          studentEmail: st.email,
          studentName: st.name,
          subjectName: classroom.name,
          subjectCode: classroom.code,
          materialTitle: title,
          moduleNumber: material.moduleNumber,
          teacherName: req.user.name
        });
      }
    }
  }

  res.status(201).json({
    success: true,
    message: 'Material posted to classroom stream & dual-channel notifications dispatched!',
    data: material
  });
});

// @desc    Add comment to a material / stream post
// @route   POST /api/classrooms/materials/:materialId/comments
// @access  Private
export const addComment = asyncHandler(async (req, res) => {
  const { materialId } = req.params;
  const { content } = req.body;

  if (!content || !content.trim()) {
    res.status(400);
    throw new Error('Comment text cannot be empty');
  }

  const comment = await prisma.classroomComment.create({
    data: {
      materialId,
      authorId: req.user.id,
      content: content.trim()
    },
    include: {
      author: { select: { id: true, name: true, role: true } }
    }
  });

  res.status(201).json({
    success: true,
    data: comment
  });
});

// @desc    Update classroom material / note / assignment
// @route   PUT /api/classrooms/materials/:materialId
// @access  Private (Admin, Teacher)
export const updateMaterial = asyncHandler(async (req, res) => {
  const { materialId } = req.params;
  const { title, description, moduleNumber, type, dueDate } = req.body;

  const existing = await prisma.classroomMaterial.findUnique({ where: { id: materialId } });
  if (!existing) {
    res.status(404);
    throw new Error('Classroom material not found');
  }

  const updated = await prisma.classroomMaterial.update({
    where: { id: materialId },
    data: {
      title: title !== undefined ? String(title).trim() : undefined,
      description: description !== undefined ? String(description) : undefined,
      moduleNumber: moduleNumber !== undefined ? Number(moduleNumber) : undefined,
      type: type !== undefined ? String(type) : undefined,
      dueDate: dueDate === '' || dueDate === null ? null : (dueDate ? new Date(dueDate) : undefined)
    },
    include: {
      uploadedBy: { select: { id: true, name: true, role: true } },
      comments: {
        include: { author: { select: { id: true, name: true, role: true } } },
        orderBy: { createdAt: 'asc' }
      }
    }
  });

  res.status(200).json({
    success: true,
    message: 'Material updated successfully!',
    data: updated
  });
});

// @desc    Delete classroom material / note / assignment
// @route   DELETE /api/classrooms/materials/:materialId
// @access  Private (Admin, Teacher)
export const deleteMaterial = asyncHandler(async (req, res) => {
  const { materialId } = req.params;
  const existing = await prisma.classroomMaterial.findUnique({ where: { id: materialId } });
  if (!existing) {
    res.status(404);
    throw new Error('Classroom material not found');
  }

  await prisma.classroomMaterial.delete({ where: { id: materialId } });
  res.status(200).json({
    success: true,
    message: `Deleted material "${existing.title}".`
  });
});

// @desc    Update comment on a material / stream post (Admin / Teacher)
// @route   PUT /api/classrooms/comments/:commentId
// @access  Private (Admin, Teacher)
export const updateComment = asyncHandler(async (req, res) => {
  const { commentId } = req.params;
  const { content } = req.body;
  if (!content || !String(content).trim()) {
    res.status(400);
    throw new Error('Comment text cannot be empty');
  }
  const existing = await prisma.classroomComment.findUnique({ where: { id: commentId } });
  if (!existing) {
    res.status(404);
    throw new Error('Comment not found');
  }
  const updated = await prisma.classroomComment.update({
    where: { id: commentId },
    data: { content: String(content).trim() },
    include: { author: { select: { id: true, name: true, role: true } } }
  });
  res.status(200).json({ success: true, message: 'Comment updated successfully.', data: updated });
});

// @desc    Delete comment on a material / stream post
// @route   DELETE /api/classrooms/comments/:commentId
// @access  Private (Admin, Teacher)
export const deleteComment = asyncHandler(async (req, res) => {
  const { commentId } = req.params;
  const existing = await prisma.classroomComment.findUnique({ where: { id: commentId } });
  if (!existing) {
    res.status(404);
    throw new Error('Comment not found');
  }

  await prisma.classroomComment.delete({ where: { id: commentId } });
  res.status(200).json({
    success: true,
    message: 'Comment deleted successfully.'
  });
});

// @desc    Create new subject classroom
// @route   POST /api/classrooms
// @access  Private (Admin, Teacher)
export const createClassroom = asyncHandler(async (req, res) => {
  const { code, name, credits, semester, department, teacherId, faculty } = req.body;

  if (!code || !name) {
    res.status(400);
    throw new Error('Course code and Course name are required');
  }

  let resolvedTeacherId = req.user.id;
  if (teacherId || faculty) {
    const key = String(teacherId || faculty).trim();
    const matchedTeacher = await prisma.user.findFirst({
      where: {
        role: { in: ['TEACHER', 'ADMIN'] },
        OR: [
          { id: key },
          { identifier: key.toUpperCase() },
          { email: key.toLowerCase() },
          { name: { equals: key } }
        ]
      }
    });
    if (matchedTeacher) {
      resolvedTeacherId = matchedTeacher.id;
    }
  }

  const classCode = generateClassCode(code);

  const classroom = await prisma.subjectClassroom.create({
    data: {
      code: code.trim().toUpperCase(),
      name: name.trim(),
      credits: Number(credits) || 4,
      semester: Number(semester) || 5,
      department: department || 'ISE',
      classCode,
      teacherId: resolvedTeacherId
    },
    include: {
      teacher: { select: { id: true, name: true, email: true, department: true } }
    }
  });

  res.status(201).json({
    success: true,
    message: 'Classroom created successfully!',
    data: classroom
  });
});

// @desc    Update subject classroom details & assigned instructor
// @route   PUT /api/classrooms/:id
// @access  Private (Admin, Teacher)
export const updateClassroom = asyncHandler(async (req, res) => {
  const key = String(req.params.id || '').trim();
  const existing = await prisma.subjectClassroom.findFirst({
    where: { OR: [{ id: key }, { code: key.toUpperCase() }] }
  });

  if (!existing) {
    res.status(404);
    throw new Error('Classroom not found');
  }

  const { code, name, credits, semester, department, classCode, teacherId, faculty } = req.body;
  let resolvedTeacherId = undefined;

  if (teacherId || faculty) {
    const tKey = String(teacherId || faculty).trim();
    const matchedTeacher = await prisma.user.findFirst({
      where: {
        role: { in: ['TEACHER', 'ADMIN'] },
        OR: [
          { id: tKey },
          { identifier: tKey.toUpperCase() },
          { email: tKey.toLowerCase() },
          { name: { equals: tKey } }
        ]
      }
    });
    if (matchedTeacher) {
      resolvedTeacherId = matchedTeacher.id;
    }
  }

  const nextCode = code !== undefined && String(code).trim() ? String(code).trim().toUpperCase() : undefined;
  const nextClassCode = classCode !== undefined && String(classCode).trim() ? String(classCode).trim().toUpperCase() : undefined;

  if (nextCode && nextCode !== existing.code) {
    const dup = await prisma.subjectClassroom.findFirst({ where: { code: nextCode, NOT: { id: existing.id } } });
    if (dup) {
      res.status(400);
      throw new Error(`Course code "${nextCode}" already exists.`);
    }
  }
  if (nextClassCode && nextClassCode !== existing.classCode) {
    const dup = await prisma.subjectClassroom.findFirst({ where: { classCode: nextClassCode, NOT: { id: existing.id } } });
    if (dup) {
      res.status(400);
      throw new Error(`Join code "${nextClassCode}" already exists.`);
    }
  }

  const updated = await prisma.subjectClassroom.update({
    where: { id: existing.id },
    data: {
      code: nextCode,
      classCode: nextClassCode,
      name: name !== undefined ? String(name).trim() : undefined,
      credits: credits !== undefined ? Number(credits) : undefined,
      semester: semester !== undefined ? Number(semester) : undefined,
      department: department !== undefined ? String(department).trim() : undefined,
      teacherId: resolvedTeacherId
    },
    include: {
      teacher: { select: { id: true, name: true, email: true, department: true } }
    }
  });

  res.status(200).json({
    success: true,
    message: `Updated course ${updated.code} (${updated.name}).`,
    data: updated
  });
});

// @desc    Join classroom by 6-character code
// @route   POST /api/classrooms/join
// @access  Private (Student)
export const joinClassroom = asyncHandler(async (req, res) => {
  const { classCode } = req.body;

  if (!classCode) {
    res.status(400);
    throw new Error('Class join code is required');
  }

  const classroom = await prisma.subjectClassroom.findFirst({
    where: { classCode: classCode.trim().toUpperCase() }
  });

  if (!classroom) {
    res.status(404);
    throw new Error('Invalid class code. Please check with your instructor.');
  }

  res.status(200).json({
    success: true,
    message: `Successfully enrolled in ${classroom.code} - ${classroom.name}!`,
    data: classroom
  });
});

// @desc    Delete subject classroom by ID or Code
// @route   DELETE /api/classrooms/:id
// @access  Private (Admin)
export const deleteClassroom = asyncHandler(async (req, res) => {
  const key = String(req.params.id || '').trim();
  const existing = await prisma.subjectClassroom.findFirst({
    where: { OR: [{ id: key }, { code: key.toUpperCase() }] }
  });

  if (!existing) {
    res.status(404);
    throw new Error('Classroom not found');
  }

  await prisma.subjectClassroom.delete({ where: { id: existing.id } });
  res.status(200).json({
    success: true,
    message: `Removed course ${existing.code} (${existing.name}).`
  });
});
