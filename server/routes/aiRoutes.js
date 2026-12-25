import express from 'express';
import multer from 'multer';
import {
  getAiStatus,
  chatWithAi,
  analyzeClassroomPdf,
  autoNotifyShortageAndMarks,
  summarizeNote,
  generateQuiz,
  getRiskAnalysis,
  sendRecoveryPlan
} from '../controllers/aiController.js';
import { protect, optionalProtect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

// Memory storage for PDF uploads into the analyzer
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 }
});

router.get('/status', getAiStatus);
router.post('/chat', optionalProtect, chatWithAi);
router.post('/analyze-classroom-pdf', upload.single('file'), analyzeClassroomPdf);
router.post('/auto-notify-shortage-and-marks', protect, authorize('ADMIN', 'TEACHER'), autoNotifyShortageAndMarks);
router.post('/summarize-note', protect, summarizeNote);
router.post('/generate-quiz', protect, generateQuiz);
router.get('/risk-analysis', protect, authorize('ADMIN', 'TEACHER'), getRiskAnalysis);
router.post('/send-recovery-plan', protect, authorize('ADMIN', 'TEACHER'), sendRecoveryPlan);

export default router;
