import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

import authRoutes from './routes/authRoutes.js';
import classroomRoutes from './routes/classroomRoutes.js';
import reminderRoutes from './routes/reminderRoutes.js';
import attendanceRoutes from './routes/attendanceRoutes.js';
import marksRoutes from './routes/marksRoutes.js';
import calculatorRoutes from './routes/calculatorRoutes.js';
import aiRoutes from './routes/aiRoutes.js';

import { notFoundHandler, errorHandler } from './middleware/errorMiddleware.js';
import { initCronJobs } from './services/cronService.js';
import { emailService } from './services/emailService.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Also load backend/.env if present
const backendEnvPath = path.join(__dirname, '../backend/.env');
if (fs.existsSync(backendEnvPath)) {
  dotenv.config({ path: backendEnvPath });
}

// Ensure uploads folder exists
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const app = express();
const PORT = process.env.PORT || 5000;

// CORS setup for desktop and mobile frontend origins
app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:5174', 'http://127.0.0.1:5173', 'http://127.0.0.1:5174', 'http://localhost:3000'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']
}));

// Body parsing
app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ extended: true, limit: '25mb' }));

// Static uploads serving
app.use('/uploads', express.static(uploadsDir));

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'ONLINE',
    service: 'Smart Student Tracker Microservice API',
    version: '2.6.0',
    timestamp: new Date().toISOString(),
    database: 'SQLite (Prisma)',
    emailDelivery: emailService.getTransportStatus().mode,
    aiEngine: process.env.GEMINI_API_KEY ? 'GEMINI_HELIUM_LIVE' : 'LOCAL_INTELLIGENCE_ONLINE'
  });
});

// API Routes Mounting
app.use('/api/auth', authRoutes);
app.use('/api/classrooms', classroomRoutes);
app.use('/api/reminders', reminderRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/marks', marksRoutes);
app.use('/api/calculators', calculatorRoutes);
app.use('/api/ai', aiRoutes);

// Unified Production Static Frontend (connects Frontend + Backend + SQLite on single port)
const distDir = path.join(__dirname, '../dist');
const distIndex = path.join(distDir, 'index.html');
if (fs.existsSync(distIndex)) {
  app.use(express.static(distDir));
  app.use((req, res, next) => {
    if (req.method === 'GET' && !req.path.startsWith('/api') && !req.path.startsWith('/uploads')) {
      return res.sendFile(distIndex);
    }
    return next();
  });
}

// Error Middleware
app.use(notFoundHandler);
app.use(errorHandler);

// Start server
app.listen(PORT, () => {
  console.log(`\n======================================================`);
  console.log(`🚀 [Smart Student Tracker Backend API] Server Online!`);
  console.log(`📡 URL: http://localhost:${PORT}`);
  console.log(`🏥 Health Check: http://localhost:${PORT}/api/health`);
  console.log(`📚 Database: SQLite active at dev.db`);
  console.log(`✉️ Nodemailer: ${process.env.GMAIL_USER ? 'Active Gmail' : 'Non-blocking SIMULATED_DEV'}`);
  console.log(`======================================================\n`);

  // Initialize node-cron background workers
  initCronJobs();
});
