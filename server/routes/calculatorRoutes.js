import express from 'express';
import { predictAttendance, calculateSgpaCgpa } from '../controllers/calculatorController.js';

const router = express.Router();

router.post('/attendance-predict', predictAttendance);
router.post('/sgpa-cgpa', calculateSgpaCgpa);

export default router;
