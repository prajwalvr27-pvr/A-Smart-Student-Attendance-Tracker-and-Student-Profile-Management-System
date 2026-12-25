import crypto from 'crypto';
import { emailService } from './emailService.js';

const OTP_TTL_MS = 5 * 60 * 1000; // 5 minutes
const RESEND_COOLDOWN_MS = 30 * 1000; // 30 seconds
const MAX_ATTEMPTS = 5;

const otpStore = new Map();

function getHmacSecret() {
  return process.env.JWT_SECRET || 'smart-student-tracker-otp-hmac-secret-2026';
}

function hashOtp(email, otp) {
  return crypto
    .createHmac('sha256', getHmacSecret())
    .update(`${String(email).trim().toLowerCase()}:${String(otp).trim()}`)
    .digest('hex');
}

export function isValidGmail(email) {
  return /^[^\s@]+@(gmail\.com|sdmit\.in)$/i.test(String(email || '').trim());
}

/**
 * Generate a cryptographically secure 6-digit OTP, store its hash with TTL, and email it via Gmail OAuth 2.0
 */
export async function createAndSendOtp({ email, purpose = 'VERIFY', recipientName = 'User' }) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanPurpose = ['LOGIN', 'SIGNUP', 'VERIFY'].includes(String(purpose).toUpperCase())
    ? String(purpose).toUpperCase()
    : 'VERIFY';

  const now = Date.now();
  const existing = otpStore.get(cleanEmail);
  if (existing && now < existing.resendAllowedAt) {
    const waitSeconds = Math.ceil((existing.resendAllowedAt - now) / 1000);
    const err = new Error(`Please wait ${waitSeconds}s before requesting another OTP.`);
    err.statusCode = 429;
    throw err;
  }

  const otpCode = String(crypto.randomInt(100000, 1000000));
  const record = {
    hash: hashOtp(cleanEmail, otpCode),
    purpose: cleanPurpose,
    expiresAt: now + OTP_TTL_MS,
    resendAllowedAt: now + RESEND_COOLDOWN_MS,
    attempts: 0
  };
  otpStore.set(cleanEmail, record);

  const mailResult = await emailService.sendOtpEmail({
    toEmail: cleanEmail,
    otpCode,
    purpose: cleanPurpose,
    recipientName,
    expiresMinutes: Math.round(OTP_TTL_MS / 60_000)
  });

  if (!mailResult.success) {
    otpStore.delete(cleanEmail);
    const err = new Error(mailResult.error || 'Failed to deliver OTP email via Gmail OAuth 2.0.');
    err.statusCode = 502;
    throw err;
  }

  return {
    email: cleanEmail,
    purpose: cleanPurpose,
    mode: mailResult.mode,
    status: mailResult.status,
    expiresInSeconds: Math.round(OTP_TTL_MS / 1000),
    cooldownSeconds: Math.round(RESEND_COOLDOWN_MS / 1000),
    messageId: mailResult.messageId || null,
    // Expose dev preview ONLY in non-production SIMULATED_DEV mode for local testing
    ...(mailResult.mode === 'SIMULATED_DEV' && process.env.NODE_ENV !== 'production'
      ? { devOtpPreview: otpCode }
      : {})
  };
}

/**
 * Verify a 6-digit OTP using constant-time HMAC comparison
 */
export function verifyOtp({ email, otp, consume = true }) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanOtp = String(otp || '').trim();

  if (!/^\d{6}$/.test(cleanOtp)) {
    return { valid: false, reason: 'OTP must be a 6-digit number.' };
  }

  const record = otpStore.get(cleanEmail);
  if (!record) {
    return { valid: false, reason: 'No active OTP found for this Gmail. Please request a new OTP.' };
  }

  if (Date.now() > record.expiresAt) {
    otpStore.delete(cleanEmail);
    return { valid: false, reason: 'This OTP has expired. Please request a new one.' };
  }

  if (record.attempts >= MAX_ATTEMPTS) {
    otpStore.delete(cleanEmail);
    return { valid: false, reason: 'Too many invalid attempts. Please request a new OTP.' };
  }

  record.attempts += 1;

  const expectedBuf = Buffer.from(record.hash, 'hex');
  const providedBuf = Buffer.from(hashOtp(cleanEmail, cleanOtp), 'hex');
  const isMatch = expectedBuf.length === providedBuf.length && crypto.timingSafeEqual(expectedBuf, providedBuf);

  if (!isMatch) {
    const remaining = Math.max(0, MAX_ATTEMPTS - record.attempts);
    return {
      valid: false,
      reason: remaining > 0
        ? `Incorrect OTP. ${remaining} attempt(s) remaining.`
        : 'Too many invalid attempts. Please request a new OTP.'
    };
  }

  if (consume) {
    otpStore.delete(cleanEmail);
  }

  return { valid: true, purpose: record.purpose, email: cleanEmail };
}

export function clearOtp(email) {
  otpStore.delete(String(email || '').trim().toLowerCase());
}

export default {
  isValidGmail,
  createAndSendOtp,
  verifyOtp,
  clearOtp
};
