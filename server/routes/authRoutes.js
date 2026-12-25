import express from 'express';
import {
  login,
  googleLogin,
  getOtpStatus,
  sendOtp,
  verifyOtpHandler,
  signup,
  getMe,
  getStudentDashboard,
  getAllStudents,
  createStudent,
  updateStudentRecord,
  deleteStudent,
  getAllTeachers,
  createTeacher,
  updateTeacher,
  deleteTeacher,
  getAllUsers,
  createUserByAdmin,
  updateUserByAdmin,
  deleteUserByAdmin,
  resetUserPassword,
  updateProfile,
  sendTestGmail
} from '../controllers/authController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/login', login);
router.post('/google', googleLogin);
router.get('/otp/status', getOtpStatus);
router.post('/otp/send', sendOtp);
router.post('/otp/verify', verifyOtpHandler);
router.post('/signup', signup);
router.post('/register', signup);
router.get('/me', protect, getMe);
router.get('/student-dashboard', protect, getStudentDashboard);
router.get('/students', protect, authorize('ADMIN', 'TEACHER'), getAllStudents);
router.post('/students', protect, authorize('ADMIN', 'TEACHER'), createStudent);
router.put('/students/:identifier', protect, authorize('ADMIN', 'TEACHER'), updateStudentRecord);
router.delete('/students/:identifier', protect, authorize('ADMIN'), deleteStudent);
router.get('/teachers', protect, authorize('ADMIN', 'TEACHER'), getAllTeachers);
router.post('/teachers', protect, authorize('ADMIN'), createTeacher);
router.put('/teachers/:id', protect, authorize('ADMIN'), updateTeacher);
router.delete('/teachers/:id', protect, authorize('ADMIN'), deleteTeacher);
router.get('/users', protect, authorize('ADMIN'), getAllUsers);
router.post('/users', protect, authorize('ADMIN'), createUserByAdmin);
router.put('/users/:id', protect, authorize('ADMIN'), updateUserByAdmin);
router.delete('/users/:id', protect, authorize('ADMIN'), deleteUserByAdmin);
router.put('/users/:id/password', protect, authorize('ADMIN'), resetUserPassword);
router.put('/profile', protect, updateProfile);
router.post('/test-gmail', protect, sendTestGmail);

export default router;
