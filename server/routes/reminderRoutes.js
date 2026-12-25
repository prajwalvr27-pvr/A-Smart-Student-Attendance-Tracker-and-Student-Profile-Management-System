import express from 'express';
import {
  getReminders,
  sendReminder,
  triggerShortageAlerts,
  markAsRead,
  updateReminder,
  deleteReminder,
  clearReminders
} from '../controllers/reminderController.js';
import { scanSubjectShortages } from '../controllers/attendanceController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', protect, getReminders);
router.post('/send', protect, authorize('ADMIN', 'TEACHER'), sendReminder);
router.post('/trigger-shortage-alerts', protect, authorize('ADMIN', 'TEACHER'), triggerShortageAlerts);
router.post('/scan-subject-shortages', protect, authorize('ADMIN', 'TEACHER'), scanSubjectShortages);
router.put('/:id/read', protect, markAsRead);
router.put('/:id', protect, authorize('ADMIN', 'TEACHER'), updateReminder);
router.delete('/:id', protect, authorize('ADMIN', 'TEACHER'), deleteReminder);
router.delete('/', protect, clearReminders);

export default router;
