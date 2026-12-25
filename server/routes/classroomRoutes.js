import express from 'express';
import multer from 'multer';
import path from 'path';
import {
  getClassrooms,
  getClassroomById,
  createMaterial,
  updateMaterial,
  deleteMaterial,
  addComment,
  updateComment,
  deleteComment,
  createClassroom,
  updateClassroom,
  deleteClassroom,
  joinClassroom
} from '../controllers/classroomController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

// Multer storage for uploaded course notes
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'server/uploads/');
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const base = path.basename(file.originalname, ext).replace(/[^a-zA-Z0-9]/g, '_');
    cb(null, `${base}_${Date.now()}${ext}`);
  }
});
const upload = multer({ storage, limits: { fileSize: 25 * 1024 * 1024 } }); // 25MB max

router.get('/', protect, getClassrooms);
router.post('/', protect, authorize('ADMIN', 'TEACHER'), createClassroom);
router.put('/:id', protect, authorize('ADMIN', 'TEACHER'), updateClassroom);
router.delete('/:id', protect, authorize('ADMIN'), deleteClassroom);
router.post('/join', protect, joinClassroom);
router.get('/:id', protect, getClassroomById);
router.post('/:id/materials', protect, authorize('ADMIN', 'TEACHER'), upload.single('file'), createMaterial);
router.put('/materials/:materialId', protect, authorize('ADMIN', 'TEACHER'), updateMaterial);
router.delete('/materials/:materialId', protect, authorize('ADMIN', 'TEACHER'), deleteMaterial);
router.post('/materials/:materialId/comments', protect, addComment);
router.put('/comments/:commentId', protect, authorize('ADMIN', 'TEACHER'), updateComment);
router.delete('/comments/:commentId', protect, authorize('ADMIN', 'TEACHER'), deleteComment);

export default router;
