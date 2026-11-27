import express from 'express';
import {
  markAttendance,
  markSingleStudentAttendance,
  getStudentAttendance,
  scanSubjectShortages
} from '../controllers/attendanceController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/mark', protect, authorize('ADMIN', 'TEACHER'), markAttendance);
router.post('/mark-single', protect, authorize('ADMIN', 'TEACHER'), markSingleStudentAttendance);
router.post('/scan-subject-shortages', protect, authorize('ADMIN', 'TEACHER'), scanSubjectShortages);
router.get('/student', protect, getStudentAttendance);
router.get('/student/:studentId', protect, getStudentAttendance);

export default router;
