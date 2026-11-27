import nodemailer from 'nodemailer';

/**
 * Instant Alert Service — Dual-Channel Notification Engine (Gmail + Phone SMS)
 * Supports live Gmail SMTP, Fast2SMS / Twilio SMS REST APIs, with automatic
 * non-blocking simulated console fallback when API keys are not configured.
 */

// Normalize phone number to 10-digit format for SMS gateways (with +91 handling)
export function normalizePhoneNumber(rawPhone) {
  if (!rawPhone) return '';
  const digitsOnly = String(rawPhone).replace(/\D/g, '');
  // If number starts with 91 and has 12 digits, extract last 10
  if (digitsOnly.length === 12 && digitsOnly.startsWith('91')) {
    return digitsOnly.slice(2);
  }
  // If 10 digits, return directly
  if (digitsOnly.length === 10) {
    return digitsOnly;
  }
  return digitsOnly.slice(-10);
}

/**
 * 1. Dispatch Instant Gmail via Nodemailer
 */
export async function sendInstantGmail({ toEmail, subject, htmlBody }) {
  if (!toEmail) {
    return { sent: false, reason: 'No destination email provided' };
  }

  const gmailUser = process.env.GMAIL_USER;
  const gmailPass = process.env.GMAIL_APP_PASSWORD;

  // Non-blocking simulated console fallback
  if (!gmailUser || !gmailPass) {
    console.log(`\n======================================================`);
    console.log(`📧 [INSTANT GMAIL -> ${toEmail}] (SIMULATED DEV MODE)`);
    console.log(`📌 Subject: ${subject}`);
    console.log(`📄 Body:\n${htmlBody.replace(/<[^>]*>?/gm, ' ').replace(/\s+/g, ' ').trim().slice(0, 300)}...`);
    console.log(`======================================================\n`);
    return { sent: true, mode: 'SIMULATED_DEV', recipient: toEmail };
  }

  try {
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: gmailUser,
        pass: gmailPass
      }
    });

    const info = await transporter.sendMail({
      from: `"Smart Student Tracker" <${gmailUser}>`,
      to: toEmail,
      subject,
      html: htmlBody
    });

    console.log(`✅ [INSTANT GMAIL SENT] ID: ${info.messageId} -> ${toEmail}`);
    return { sent: true, mode: 'LIVE_GMAIL', messageId: info.messageId, recipient: toEmail };
  } catch (error) {
    console.warn(`⚠️ [INSTANT GMAIL ERROR] Failed to send live email to ${toEmail}:`, error.message);
    console.log(`ℹ️ [FALLBACK] Email logged to console for ${toEmail}: ${subject}`);
    return { sent: false, mode: 'FALLBACK_LOGGED', error: error.message, recipient: toEmail };
  }
}

/**
 * 2. Dispatch Instant Phone SMS via Fast2SMS / Twilio REST API
 */
export async function sendInstantPhoneSms({ toPhone, messageText }) {
  if (!toPhone) {
    return { sent: false, reason: 'No destination phone number provided' };
  }

  const cleanPhone = normalizePhoneNumber(toPhone);
  const fast2SmsKey = process.env.FAST2SMS_API_KEY;
  const twilioSid = process.env.TWILIO_ACCOUNT_SID;
  const twilioToken = process.env.TWILIO_AUTH_TOKEN;
  const twilioPhone = process.env.TWILIO_PHONE_NUMBER;

  // If Fast2SMS key is present, invoke Fast2SMS Quick SMS v2 API
  if (fast2SmsKey && cleanPhone.length === 10) {
    try {
      const response = await fetch('https://www.fast2sms.com/dev/bulkV2', {
        method: 'POST',
        headers: {
          'authorization': fast2SmsKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          route: 'q',
          message: messageText,
          language: 'english',
          flash: 0,
          numbers: cleanPhone
        })
      });

      const data = await response.json();
      if (data && data.return) {
        console.log(`✅ [FAST2SMS DISPATCHED] -> +91-${cleanPhone}: ${messageText.slice(0, 60)}...`);
        return { sent: true, mode: 'LIVE_FAST2SMS', recipient: `+91-${cleanPhone}` };
      } else {
        console.warn(`⚠️ [FAST2SMS REJECTED]`, data);
      }
    } catch (err) {
      console.warn(`⚠️ [FAST2SMS GATEWAY ERROR]:`, err.message);
    }
  }

  // If Twilio credentials are present, invoke Twilio REST API
  if (twilioSid && twilioToken && twilioPhone) {
    try {
      const e164Phone = `+91${cleanPhone}`;
      const url = `https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Messages.json`;
      const body = new URLSearchParams({
        To: e164Phone,
        From: twilioPhone,
        Body: messageText
      });

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Authorization': `Basic ${Buffer.from(`${twilioSid}:${twilioToken}`).toString('base64')}`,
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: body.toString()
      });

      if (response.ok) {
        console.log(`✅ [TWILIO SMS DISPATCHED] -> ${e164Phone}`);
        return { sent: true, mode: 'LIVE_TWILIO', recipient: e164Phone };
      }
    } catch (err) {
      console.warn(`⚠️ [TWILIO GATEWAY ERROR]:`, err.message);
    }
  }

  // Non-blocking simulated console fallback (Default safe development mode)
  console.log(`\n======================================================`);
  console.log(`📱 [INSTANT SMS -> +91-${cleanPhone || toPhone}] (SIMULATED DEV MODE)`);
  console.log(`💬 Message: ${messageText}`);
  console.log(`======================================================\n`);

  return { sent: true, mode: 'SIMULATED_DEV', recipient: `+91-${cleanPhone || toPhone}` };
}

/**
 * 3. Dispatch Dual-Channel Alert (Parallel Non-Blocking Promise.allSettled)
 */
export async function dispatchDualChannelAlert({ email, phone, subject, htmlBody, smsText }) {
  const tasks = [];

  if (email) {
    tasks.push(sendInstantGmail({ toEmail: email, subject, htmlBody }));
  }

  if (phone) {
    tasks.push(sendInstantPhoneSms({ toPhone: phone, messageText: smsText }));
  }

  try {
    const results = await Promise.allSettled(tasks);
    return {
      success: true,
      emailResult: results[0]?.status === 'fulfilled' ? results[0].value : null,
      smsResult: results[1]?.status === 'fulfilled' ? results[1].value : null
    };
  } catch (err) {
    console.error('⚠️ [DUAL ALERT DISPATCH ERROR]:', err);
    return { success: false, error: err.message };
  }
}

export default {
  sendInstantGmail,
  sendInstantPhoneSms,
  dispatchDualChannelAlert,
  normalizePhoneNumber
};
