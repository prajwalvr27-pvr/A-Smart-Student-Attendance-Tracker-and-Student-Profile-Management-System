import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const JWT_SECRET = process.env.JWT_SECRET || 'smart-student-tracker-super-secret-jwt-key-2026';

// Protect routes with JWT verification
export const protect = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, JWT_SECRET);

      const user = await prisma.user.findUnique({
        where: { id: decoded.id },
        select: {
          id: true,
          name: true,
          email: true,
          identifier: true,
          role: true,
          department: true,
          semester: true,
          section: true,
          phone: true,
          skills: true,
          achievements: true,
          activities: true,
          gmailAlertsEnabled: true
        }
      });

      if (!user) {
        return res.status(401).json({ success: false, message: 'User account not found' });
      }

      req.user = user;
      return next();
    } catch (error) {
      console.error('JWT Token Verification Error:', error.message);
      return res.status(401).json({ success: false, message: 'Invalid or expired authentication token' });
    }
  }

  // Fallback header lookup by identifier (USN / Faculty / Admin) or Gmail
  if (req.headers['x-demo-user-identifier']) {
    try {
      const demoId = String(req.headers['x-demo-user-identifier']).trim();
      const user = await prisma.user.findFirst({
        where: {
          OR: [
            { identifier: demoId },
            { identifier: demoId.toUpperCase() },
            { email: demoId.toLowerCase() }
          ]
        }
      });
      if (user) {
        req.user = user;
        return next();
      }
    } catch (e) {
      // ignore
    }
  }

  return res.status(401).json({
    success: false,
    message: 'Access denied: Authentication Bearer token required'
  });
};

// Optional JWT auth: attaches req.user when a valid Bearer token is present, otherwise continues
export const optionalProtect = async (req, res, next) => {
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      const token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, JWT_SECRET);
      const user = await prisma.user.findUnique({
        where: { id: decoded.id },
        select: {
          id: true,
          name: true,
          email: true,
          identifier: true,
          role: true,
          department: true,
          semester: true,
          section: true,
          phone: true
        }
      });
      if (user) {
        req.user = user;
      }
    } catch {
      // ignore invalid token on optional route
    }
  }
  return next();
};

// Role-based authorization guard (ADMIN has unconditional superuser access)
export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Access denied: Authentication required'
      });
    }
    if (req.user.role === 'ADMIN') {
      return next();
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Forbidden: Role [${req.user?.role || 'ANONYMOUS'}] is not permitted to access this resource`
      });
    }
    next();
  };
};
