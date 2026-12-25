import express from 'express';
import {
  markAttendance,
  markSingleStudentAttendance,
  createAttendanceRecord,
  updateAttendanceRecord,
  deleteAttendanceRecord,
  getStudentAttendance,
  scanSubjectShortages
} from '../controllers/attendanceController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/mark', protect, authorize('ADMIN', 'TEACHER'), markAttendance);
router.post('/mark-single', protect, authorize('ADMIN', 'TEACHER'), markSingleStudentAttendance);
router.post('/record', protect, authorize('ADMIN', 'TEACHER'), createAttendanceRecord);
router.put('/record/:id', protect, authorize('ADMIN', 'TEACHER'), updateAttendanceRecord);
router.delete('/record/:id', protect, authorize('ADMIN'), deleteAttendanceRecord);
router.post('/scan-subject-shortages', protect, authorize('ADMIN', 'TEACHER'), scanSubjectShortages);
router.get('/student', protect, getStudentAttendance);
router.get('/student/:studentId', protect, getStudentAttendance);

export default router;
