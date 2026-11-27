import express from 'express';
import { updateMarks, getStudentMarks } from '../controllers/marksController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

// Support both PUT and POST for marks updates
router.put('/update', protect, authorize('ADMIN', 'TEACHER'), updateMarks);
router.post('/update', protect, authorize('ADMIN', 'TEACHER'), updateMarks);

router.get('/student', protect, getStudentMarks);
router.get('/student/:studentId', protect, getStudentMarks);

export default router;
