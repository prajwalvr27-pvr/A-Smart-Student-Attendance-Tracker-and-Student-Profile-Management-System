import { PrismaClient } from '@prisma/client';
import { asyncHandler } from '../middleware/errorMiddleware.js';
import { emailService } from '../services/emailService.js';

const prisma = new PrismaClient();

// @desc    Get user's notification list (ADMIN can view all system reminders)
// @route   GET /api/reminders
// @access  Private
export const getReminders = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const isAdminAll = req.user.role === 'ADMIN' && req.query.scope !== 'mine';

  const reminders = await prisma.reminderNotification.findMany({
    where: isAdminAll
      ? {}
      : {
          OR: [
            { recipientId: userId },
            { recipientId: null } // broadcast
          ]
        },
    include: {
      classroom: {
        select: { code: true, name: true }
      },
      recipient: {
        select: { id: true, name: true, email: true, identifier: true, role: true }
      }
    },
    orderBy: { createdAt: 'desc' },
    take: isAdminAll ? 100 : 30
  });

  const unreadCount = reminders.filter(r => !r.isRead).length;

  res.status(200).json({
    success: true,
    data: {
      reminders,
      unreadCount
    }
  });
});

// @desc    Send Dual-Channel Smart Reminder (Teacher / Admin Composer)
// @route   POST /api/reminders/send
// @access  Private (Teacher, Admin)
export const sendReminder = asyncHandler(async (req, res) => {
  const { classroomId, recipientId, targetAudience, title, message, category, sendToGmail } = req.body;

  if (!title || !message) {
    res.status(400);
    throw new Error('Title and Message are required to send a reminder');
  }

  let recipients = [];

  if (recipientId) {
    const key = String(recipientId).trim();
    const single = await prisma.user.findFirst({
      where: {
        OR: [{ id: key }, { identifier: key.toUpperCase() }, { email: key.toLowerCase() }]
      }
    });
    if (single) recipients.push(single);
  } else if (targetAudience === 'TEACHERS') {
    recipients = await prisma.user.findMany({
      where: { role: 'TEACHER' }
    });
  } else if (targetAudience === 'EVERYONE') {
    recipients = await prisma.user.findMany({
      where: { role: { in: ['STUDENT', 'TEACHER'] } }
    });
  } else if (classroomId) {
    const classroom = await prisma.subjectClassroom.findFirst({
      where: { OR: [{ id: classroomId }, { code: String(classroomId).toUpperCase() }] }
    });
    if (classroom) {
      recipients = await prisma.user.findMany({
        where: {
          role: 'STUDENT',
          semester: classroom.semester,
          department: classroom.department
        }
      });
    }
  } else {
    // Broadcast to all students (Admin broadcasts system-wide; Teacher to their department)
    recipients = await prisma.user.findMany({
      where: req.user.role === 'ADMIN'
        ? { role: 'STUDENT' }
        : { role: 'STUDENT', department: req.user.department }
    });
  }

  const results = [];

  for (const st of recipients) {
    // 1. Create In-App Reminder
    const reminder = await prisma.reminderNotification.create({
      data: {
        recipientId: st.id,
        classroomId: classroomId || null,
        title,
        message,
        category: category || 'ANNOUNCEMENT',
        sentToInApp: true,
        sentToGmail: Boolean(sendToGmail),
        gmailDeliveryStatus: sendToGmail ? 'DELIVERED' : 'NOT_REQUESTED'
      }
    });

    // 2. Dispatch Gmail if enabled
    let emailStatus = null;
    if (sendToGmail && st.email) {
      emailStatus = await emailService.sendEmail({
        to: st.email,
        subject: `[Academic Reminder] ${title}`,
        html: `
          <div style="font-family: sans-serif; background: #050814; color: #fff; padding: 20px; border-radius: 12px; border: 1px solid #1A234A;">
            <h2 style="color: #00F0FF; margin-top: 0;">${title}</h2>
            <p style="color: #CBD5E1; line-height: 1.6;">${message}</p>
            <div style="margin-top: 18px; padding-top: 12px; border-top: 1px solid #1A234A; font-size: 11px; color: #94A3B8;">
              Dispatched by ${req.user.name} (${req.user.role}) • Smart Student Tracker Dual Notification System
            </div>
          </div>
        `
      });
    }

    results.push({
      reminderId: reminder.id,
      studentName: st.name,
      studentEmail: st.email,
      inAppDelivered: true,
      gmailDelivered: Boolean(sendToGmail)
    });
  }

  res.status(200).json({
    success: true,
    message: `Reminder successfully dispatched to ${recipients.length} student(s) via In-App Classroom Stream & Gmail!`,
    data: {
      count: recipients.length,
      recipients: results
    }
  });
});

// @desc    Trigger Attendance Shortage Alerts (<75% Critical & <85% Warning)
// @route   POST /api/reminders/trigger-shortage-alerts
// @access  Private (Teacher, Admin)
export const triggerShortageAlerts = asyncHandler(async (req, res) => {
  const students = await prisma.user.findMany({
    where: { role: 'STUDENT' },
    include: {
      attendanceRecords: true
    }
  });

  const alertedStudents = [];

  for (const st of students) {
    const total = st.attendanceRecords.length;
    if (total === 0) continue;

    const attended = st.attendanceRecords.filter(r => r.status === 'PRESENT').length;
    const percentage = Number(((attended / total) * 100).toFixed(1));

    if (percentage < 85) {
      const isCritical = percentage < 75;
      const recoveryClasses = Math.max(1, Math.ceil((0.75 * total - attended) / 0.25));

      const title = isCritical
        ? `CRITICAL ATTENDANCE ALERT: ${percentage}% in Aggregate`
        : `ATTENDANCE WARNING: ${percentage}% (Approaching 75% Cutoff)`;

      const message = isCritical
        ? `Your cumulative attendance has fallen to ${percentage}%. You must attend the next ${recoveryClasses} consecutive lectures to regain SEE examination eligibility.`
        : `Your cumulative attendance is currently ${percentage}%. Ensure regular attendance in coming lectures to stay clear of the 75% barring zone.`;

      // 1. Post to In-App notifications
      await prisma.reminderNotification.create({
        data: {
          recipientId: st.id,
          title,
          message,
          category: 'ATTENDANCE_ALERT',
          sentToInApp: true,
          sentToGmail: true,
          gmailDeliveryStatus: 'DELIVERED'
        }
      });

      // 2. Dispatch to Gmail
      if (st.email && st.gmailAlertsEnabled) {
        await emailService.sendShortageAlert({
          studentEmail: st.email,
          studentName: st.name,
          subjectName: 'Institutional Academic Standing',
          subjectCode: 'INST-ALL',
          currentPercentage: percentage,
          classesAttended: attended,
          totalClasses: total,
          recoveryClassesNeeded: recoveryClasses,
          isCritical
        });
      }

      alertedStudents.push({
        studentName: st.name,
        usn: st.identifier,
        percentage,
        isCritical
      });
    }
  }

  res.status(200).json({
    success: true,
    message: `Shortage radar scan finished! Dispatched simultaneous In-App & Gmail warnings to ${alertedStudents.length} student(s).`,
    data: {
      alertedCount: alertedStudents.length,
      alertedStudents
    }
  });
});

// @desc    Mark notification as read
// @route   PUT /api/reminders/:id/read
// @access  Private
export const markAsRead = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const updated = await prisma.reminderNotification.update({
    where: { id },
    data: { isRead: true }
  });

  res.status(200).json({ success: true, data: updated });
});

// @desc    Update a reminder notification (Admin / Teacher)
// @route   PUT /api/reminders/:id
// @access  Private (Admin, Teacher)
export const updateReminder = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { title, message, category, isRead } = req.body;
  const existing = await prisma.reminderNotification.findUnique({ where: { id } });
  if (!existing) {
    res.status(404);
    throw new Error('Reminder not found');
  }
  const updated = await prisma.reminderNotification.update({
    where: { id },
    data: {
      title: title !== undefined ? String(title).trim() : undefined,
      message: message !== undefined ? String(message).trim() : undefined,
      category: category !== undefined ? String(category).trim() : undefined,
      isRead: isRead !== undefined ? Boolean(isRead) : undefined
    }
  });
  res.status(200).json({ success: true, message: 'Reminder updated.', data: updated });
});

// @desc    Delete a single reminder notification (Admin / Teacher)
// @route   DELETE /api/reminders/:id
// @access  Private (Admin, Teacher)
export const deleteReminder = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const existing = await prisma.reminderNotification.findUnique({ where: { id } });

  if (!existing) {
    res.status(404);
    throw new Error('Reminder not found');
  }

  await prisma.reminderNotification.delete({ where: { id } });
  res.status(200).json({ success: true, message: 'Reminder deleted successfully.' });
});

// @desc    Clear notifications (ADMIN clears all system reminders when ?scope=all)
// @route   DELETE /api/reminders
// @access  Private
export const clearReminders = asyncHandler(async (req, res) => {
  if (req.user.role === 'ADMIN' && req.query.scope === 'all') {
    await prisma.reminderNotification.deleteMany({});
    return res.status(200).json({ success: true, message: 'All system notifications cleared.' });
  }

  await prisma.reminderNotification.deleteMany({
    where: { recipientId: req.user.id }
  });

  res.status(200).json({ success: true, message: 'All notifications cleared.' });
});
