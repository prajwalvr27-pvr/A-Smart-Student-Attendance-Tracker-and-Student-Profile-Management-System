import cron from 'node-cron';
import { PrismaClient } from '@prisma/client';
import { emailService } from './emailService.js';

const prisma = new PrismaClient();

export const initCronJobs = () => {
  console.log('⏰ [Cron Service] Initializing autonomous background reminder jobs...');

  // 1. Daily at 08:00 AM (or every 6 hours): Attendance Shortage Alert Scan
  cron.schedule('0 8 * * *', async () => {
    console.log('🔍 [Cron Worker] Running automated 75% attendance shortage radar scan...');
    try {
      const students = await prisma.user.findMany({
        where: { role: 'STUDENT' },
        include: {
          attendanceRecords: true
        }
      });

      for (const st of students) {
        const total = st.attendanceRecords.length;
        if (total === 0) continue;

        const attended = st.attendanceRecords.filter(r => r.status === 'PRESENT').length;
        const percentage = Number(((attended / total) * 100).toFixed(1));

        if (percentage < 75) {
          const needed = Math.max(1, Math.ceil((0.75 * total - attended) / 0.25));

          // Create in-app reminder
          await prisma.reminderNotification.create({
            data: {
              recipientId: st.id,
              title: `Daily Attendance Alert: ${percentage}% in Current Term`,
              message: `You are currently below 75%. Please attend the next ${needed} classes to regain examination eligibility.`,
              category: 'ATTENDANCE_ALERT',
              sentToInApp: true,
              sentToGmail: true,
              gmailDeliveryStatus: 'DELIVERED'
            }
          });

          // Dispatch Gmail alert if enabled
          if (st.gmailAlertsEnabled && st.email) {
            await emailService.sendShortageAlert({
              studentEmail: st.email,
              studentName: st.name,
              subjectName: 'All Courses Aggregate',
              subjectCode: 'INST-OVERALL',
              currentPercentage: percentage,
              classesAttended: attended,
              totalClasses: total,
              recoveryClassesNeeded: needed,
              isCritical: true
            });
          }
        }
      }
    } catch (err) {
      console.error('❌ [Cron Worker Error] Attendance radar scan failed:', err.message);
    }
  });

  console.log('✅ [Cron Service] Autonomous background cron daemon registered.');
};
