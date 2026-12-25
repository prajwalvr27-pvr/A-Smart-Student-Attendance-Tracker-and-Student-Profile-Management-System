import express from 'express';
import {
  updateMarks,
  bulkUpdateMarks,
  notifyIneligibleStudents,
  deleteMarkRecord,
  getStudentMarks
} from '../controllers/marksController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

// Support both PUT and POST for marks updates
router.put('/update', protect, authorize('ADMIN', 'TEACHER'), updateMarks);
router.post('/update', protect, authorize('ADMIN', 'TEACHER'), updateMarks);
router.put('/bulk-update', protect, authorize('ADMIN', 'TEACHER'), bulkUpdateMarks);
router.post('/bulk-update', protect, authorize('ADMIN', 'TEACHER'), bulkUpdateMarks);
router.post('/notify-ineligible', protect, authorize('ADMIN', 'TEACHER'), notifyIneligibleStudents);
router.delete('/record/:id', protect, authorize('ADMIN'), deleteMarkRecord);
router.delete('/:usn/:subjectCode', protect, authorize('ADMIN'), deleteMarkRecord);

router.get('/student', protect, getStudentMarks);
router.get('/student/:studentId', protect, getStudentMarks);

export default router;
