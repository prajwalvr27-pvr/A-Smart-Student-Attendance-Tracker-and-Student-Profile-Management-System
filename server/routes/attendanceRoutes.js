import express from 'express';
import { markAttendance, getStudentAttendance, scanSubjectShortages } from '../controllers/attendanceController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/mark', protect, authorize('ADMIN', 'TEACHER'), markAttendance);
router.post('/scan-subject-shortages', protect, authorize('ADMIN', 'TEACHER'), scanSubjectShortages);
router.get('/student', protect, getStudentAttendance);
router.get('/student/:studentId', protect, getStudentAttendance);

export default router;
