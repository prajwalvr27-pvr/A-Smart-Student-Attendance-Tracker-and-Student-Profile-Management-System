import nodemailer from 'nodemailer';

/**
 * Dual-mode Gmail Service:
 * 1. Priority: Gmail OAuth 2.0 (GMAIL_USER + CLIENT_ID + CLIENT_SECRET + REFRESH_TOKEN)
 * 2. Fallback: Gmail SMTP App Password (GMAIL_USER + GMAIL_APP_PASSWORD)
 * 3. Safe Dev Fallback: Non-blocking SIMULATED_DEV console logger
 */
class EmailService {
  constructor() {
    this._cachedAccessToken = null;
    this._accessTokenExpiry = 0;
  }

  getConfig() {
    const user = (process.env.GMAIL_USER || '').trim();
    const pass = (process.env.GMAIL_APP_PASSWORD || '').trim();
    const clientId = (process.env.GMAIL_OAUTH_CLIENT_ID || '').trim();
    const clientSecret = (process.env.GMAIL_OAUTH_CLIENT_SECRET || '').trim();
    const refreshToken = (process.env.GMAIL_OAUTH_REFRESH_TOKEN || '').trim();
    const redirectUri = (process.env.GMAIL_OAUTH_REDIRECT_URI || 'https://developers.google.com/oauthplayground').trim();

    const oauthConfigured = Boolean(user && clientId && clientSecret && refreshToken);
    const smtpConfigured = Boolean(user && pass);

    return {
      user,
      pass,
      clientId,
      clientSecret,
      refreshToken,
      redirectUri,
      oauthConfigured,
      smtpConfigured
    };
  }

  getTransportStatus() {
    const cfg = this.getConfig();
    if (cfg.oauthConfigured) {
      return {
        mode: 'OAUTH2_LIVE',
        oauthConfigured: true,
        smtpConfigured: cfg.smtpConfigured,
        sender: cfg.user
      };
    }
    if (cfg.smtpConfigured) {
      return {
        mode: 'SMTP_APP_PASSWORD',
        oauthConfigured: false,
        smtpConfigured: true,
        sender: cfg.user
      };
    }
    return {
      mode: 'SIMULATED_DEV',
      oauthConfigured: false,
      smtpConfigured: false,
      sender: null
    };
  }

  /**
   * Obtain a fresh Google OAuth 2.0 access token using the configured refresh token
   */
  async getOAuthAccessToken(cfg) {
    if (this._cachedAccessToken && Date.now() < this._accessTokenExpiry - 60_000) {
      return this._cachedAccessToken;
    }

    const body = new URLSearchParams({
      client_id: cfg.clientId,
      client_secret: cfg.clientSecret,
      refresh_token: cfg.refreshToken,
      grant_type: 'refresh_token'
    });

    const res = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
      signal: AbortSignal.timeout(10000)
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.access_token) {
      throw new Error(data.error_description || data.error || `OAuth2 token refresh failed (HTTP ${res.status})`);
    }

    this._cachedAccessToken = data.access_token;
    this._accessTokenExpiry = Date.now() + (Number(data.expires_in) || 3500) * 1000;
    return this._cachedAccessToken;
  }

  /**
   * Send email using OAuth 2.0 first, then App Password SMTP, then safe SIMULATED_DEV
   */
  async sendEmail({ to, subject, html, text }) {
    if (!to) {
      return { success: false, status: 'SKIPPED_NO_RECIPIENT', mode: 'SKIPPED', message: 'No email address provided' };
    }

    const cfg = this.getConfig();
    const payload = {
      from: `"Smart Student Tracker" <${cfg.user || 'notifications@smarttrack.edu'}>`,
      to,
      subject,
      text: text || subject,
      html: html || `<p>${text || subject}</p>`
    };

    // 1. Live Gmail OAuth 2.0
    if (cfg.oauthConfigured) {
      try {
        const accessToken = await this.getOAuthAccessToken(cfg);
        const transporter = nodemailer.createTransport({
          service: 'gmail',
          auth: {
            type: 'OAuth2',
            user: cfg.user,
            clientId: cfg.clientId,
            clientSecret: cfg.clientSecret,
            refreshToken: cfg.refreshToken,
            accessToken
          }
        });
        const info = await transporter.sendMail(payload);
        console.log(`✉️ [Gmail OAuth2 Delivered] -> ${to} (${info.messageId})`);
        return { success: true, status: 'DELIVERED', mode: 'OAUTH2_LIVE', messageId: info.messageId, recipient: to };
      } catch (error) {
        this._cachedAccessToken = null;
        this._accessTokenExpiry = 0;
        console.warn(`⚠️ [Gmail OAuth2 Warning] ${to}: ${error.message}.`);
        return { success: false, status: 'OAUTH2_ERROR', mode: 'OAUTH2_ERROR', error: error.message, recipient: to };
      }
    }

    // 2. Live Gmail App Password SMTP fallback
    if (cfg.smtpConfigured) {
      try {
        const transporter = nodemailer.createTransport({
          service: 'gmail',
          auth: { user: cfg.user, pass: cfg.pass }
        });
        const info = await transporter.sendMail(payload);
        console.log(`✉️ [Gmail SMTP Delivered] -> ${to} (${info.messageId})`);
        return { success: true, status: 'DELIVERED', mode: 'SMTP_APP_PASSWORD', messageId: info.messageId, recipient: to };
      } catch (error) {
        console.warn(`⚠️ [Gmail SMTP Warning] ${to}: ${error.message}.`);
        return { success: false, status: 'SMTP_ERROR', mode: 'SMTP_ERROR', error: error.message, recipient: to };
      }
    }

    // 3. Safe non-blocking simulated mode
    console.log(`📨 [Gmail Simulated Mode] Notification queued for ${to}: ${subject}`);
    return { success: true, status: 'SIMULATED_DEV', mode: 'SIMULATED_DEV', recipient: to };
  }

  // Template: 6-Digit OAuth 2.0 OTP Verification Email
  async sendOtpEmail({ toEmail, otpCode, purpose = 'VERIFY', recipientName = 'User', expiresMinutes = 5 }) {
    const purposeLabel =
      purpose === 'LOGIN'
        ? 'Sign-In Verification'
        : purpose === 'SIGNUP'
          ? 'Account Registration'
          : 'Gmail Verification';

    const subject = `🔐 ${otpCode} is your Smart Student Tracker OTP (${purposeLabel})`;
    const text = `Hello ${recipientName},\n\nYour 6-digit OTP for ${purposeLabel} is: ${otpCode}\n\nThis code expires in ${expiresMinutes} minutes. Do not share it with anyone.`;

    const html = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 560px; margin: 0 auto; background: #050814; color: #E2E8F0; padding: 28px; border-radius: 18px; border: 1px solid #00F0FF;">
        <div style="border-bottom: 1px solid #1A234A; padding-bottom: 14px; margin-bottom: 20px;">
          <h2 style="margin: 0; color: #00F0FF; font-size: 20px;">Smart Student Tracker • OTP Verification</h2>
          <p style="margin: 4px 0 0 0; color: #94A3B8; font-size: 12px;">Secured via Google Gmail OAuth 2.0</p>
        </div>

        <p style="font-size: 14px; color: #F8FAFC;">Hello <strong>${recipientName}</strong>,</p>
        <p style="font-size: 13px; color: #CBD5E1; line-height: 1.6;">
          Use the following one-time password (OTP) to complete your <strong>${purposeLabel}</strong>:
        </p>

        <div style="margin: 24px 0; text-align: center;">
          <div style="display: inline-block; background: #0B1026; border: 2px solid #00FF9D; border-radius: 14px; padding: 16px 32px; letter-spacing: 10px; font-size: 32px; font-weight: 900; color: #00FF9D; font-family: 'Courier New', monospace;">
            ${otpCode}
          </div>
        </div>

        <p style="font-size: 12px; color: #94A3B8; line-height: 1.6;">
          This code is valid for <strong>${expiresMinutes} minutes</strong> and can only be used once. If you did not request this code, you can safely ignore this email.
        </p>

        <div style="border-top: 1px solid #1A234A; padding-top: 14px; margin-top: 22px; font-size: 11px; color: #64748B; text-align: center;">
          Smart Student Tracker • Dept. of Information Science &amp; Engineering
        </div>
      </div>
    `.trim();

    const result = await this.sendEmail({ to: toEmail, subject, html, text });
    if (result.mode === 'SIMULATED_DEV') {
      console.log(`🔑 [DEV OTP PREVIEW] ${toEmail} (${purpose}): ${otpCode} (expires in ${expiresMinutes}m)`);
    }
    return result;
  }

  // Template 1: Material Upload Reminder
  async sendMaterialNotification({ studentEmail, studentName, subjectName, subjectCode, materialTitle, moduleNumber, teacherName }) {
    const subject = `[Classroom Update] ${subjectCode} - New Notes Uploaded (Module ${moduleNumber})`;
    const html = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #050814; color: #E2E8F0; padding: 24px; border-radius: 16px; border: 1px solid #1A234A;">
        <div style="border-bottom: 1px solid #1A234A; padding-bottom: 16px; margin-bottom: 20px;">
          <h2 style="margin: 0; color: #00F0FF; font-size: 22px;">Smart Student Tracker • Google Classroom Stream</h2>
          <p style="margin: 4px 0 0 0; color: #94A3B8; font-size: 13px;">Official Course Stream & Academic Dossier Alert</p>
        </div>

        <p style="font-size: 15px; color: #F8FAFC;">Hello <strong>${studentName}</strong>,</p>
        <p style="font-size: 14px; color: #CBD5E1; line-height: 1.6;">
          Your instructor <strong>${teacherName}</strong> has posted new course materials in <strong>${subjectCode} (${subjectName})</strong>.
        </p>

        <div style="background: #0B1026; border-left: 4px solid #00F0FF; padding: 16px; border-radius: 8px; margin: 20px 0;">
          <span style="font-size: 11px; text-transform: uppercase; font-weight: bold; color: #00F0FF; letter-spacing: 1px;">Module ${moduleNumber} Note</span>
          <h3 style="margin: 6px 0 4px 0; color: #FFFFFF; font-size: 16px;">${materialTitle}</h3>
          <p style="margin: 0; color: #94A3B8; font-size: 12px;">Accessible for 1-click download, AI summarization, and practice quiz generation.</p>
        </div>

        <div style="text-align: center; margin: 28px 0;">
          <a href="http://localhost:5000/classroom" style="background: #00F0FF; color: #050814; font-weight: bold; text-decoration: none; padding: 12px 24px; border-radius: 8px; font-size: 14px; display: inline-block;">
            Open Classroom & Read Notes
          </a>
        </div>

        <div style="border-top: 1px solid #1A234A; padding-top: 14px; font-size: 11px; color: #64748B; text-align: center;">
          Sent automatically via Dual-Channel Notification System • VTU Autonomous Academic Cell 2026
        </div>
      </div>
    `;

    return this.sendEmail({ to: studentEmail, subject, html });
  }

  // Template 2: Attendance Shortage Alert (<75% Critical / <85% Warning)
  async sendShortageAlert({ studentEmail, studentName, subjectName, subjectCode, currentPercentage, classesAttended, totalClasses, recoveryClassesNeeded, isCritical }) {
    const subject = isCritical
      ? `🚨 [CRITICAL ALERT] Examination Barring Notice: Attendance < 75% in ${subjectCode}`
      : `⚠️ [ATTENDANCE WARNING] Approaching Shortage Boundary in ${subjectCode}`;

    const accentColor = isCritical ? '#FF0055' : '#FFB800';

    const html = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #050814; color: #E2E8F0; padding: 24px; border-radius: 16px; border: 2px solid ${accentColor};">
        <div style="border-bottom: 1px solid #1A234A; padding-bottom: 16px; margin-bottom: 20px;">
          <h2 style="margin: 0; color: ${accentColor}; font-size: 20px;">${isCritical ? 'CRITICAL ATTENDANCE SHORTAGE NOTICE' : 'ATTENDANCE CAUTIONARY ADVISORY'}</h2>
          <p style="margin: 4px 0 0 0; color: #94A3B8; font-size: 13px;">Autonomous Examination Eligibility Board</p>
        </div>

        <p style="font-size: 15px; color: #F8FAFC;">Dear <strong>${studentName}</strong>,</p>
        <p style="font-size: 14px; color: #CBD5E1; line-height: 1.6;">
          This is an official automated advisory regarding your attendance standing in <strong>${subjectCode} - ${subjectName}</strong>.
        </p>

        <div style="background: #0B1026; padding: 18px; border-radius: 12px; margin: 20px 0; border: 1px solid #1A234A;">
          <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
            <tr>
              <td style="color: #94A3B8; padding: 6px 0;">Classes Attended:</td>
              <td style="font-weight: bold; color: #FFFFFF; text-align: right;">${classesAttended} / ${totalClasses}</td>
            </tr>
            <tr>
              <td style="color: #94A3B8; padding: 6px 0;">Current Cumulative Attendance:</td>
              <td style="font-weight: bold; color: ${accentColor}; font-size: 16px; text-align: right;">${currentPercentage}%</td>
            </tr>
            <tr>
              <td style="color: #94A3B8; padding: 6px 0;">Mandatory VTU Threshold:</td>
              <td style="font-weight: bold; color: #FFFFFF; text-align: right;">75.0%</td>
            </tr>
            ${isCritical ? `
            <tr style="border-top: 1px solid #1A234A;">
              <td style="color: #FF0055; font-weight: bold; padding: 10px 0 0 0;">Consecutive Classes Required:</td>
              <td style="font-weight: bold; color: #FF0055; font-size: 16px; text-align: right; padding: 10px 0 0 0;">${recoveryClassesNeeded} Classes</td>
            </tr>
            ` : ''}
          </table>
        </div>

        <p style="font-size: 13px; color: #CBD5E1; line-height: 1.6;">
          ${isCritical
            ? `<strong>Action Mandated:</strong> You are currently at risk of being barred from appearing for the Semester End Examinations (SEE). You must attend the next <strong>${recoveryClassesNeeded} consecutive scheduled classes</strong> without absenting to recover to 75%.`
            : `You are currently above the 75% limit but close to the buffer zone. Please ensure regular attendance in upcoming lectures and practicals.`}
        </p>

        <div style="text-align: center; margin: 26px 0;">
          <a href="http://localhost:5000/calculators" style="background: ${accentColor}; color: #050814; font-weight: bold; text-decoration: none; padding: 12px 24px; border-radius: 8px; font-size: 14px; display: inline-block;">
            Launch Attendance Recovery Calculator
          </a>
        </div>

        <div style="border-top: 1px solid #1A234A; padding-top: 14px; font-size: 11px; color: #64748B; text-align: center;">
          Office of Controller of Examinations • Smart Student Tracker System 2026
        </div>
      </div>
    `;

    return this.sendEmail({ to: studentEmail, subject, html });
  }

  // Template 3: Test Verification Reminder
  async sendTestEmail(userEmail, userName) {
    const subject = '✓ Smart Student Tracker: Gmail Verification & Test Reminder';
    const html = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #050814; color: #E2E8F0; padding: 24px; border-radius: 16px; border: 1px solid #00FF9D;">
        <h2 style="margin: 0; color: #00FF9D; font-size: 20px;">Gmail Notification Channel Verified</h2>
        <p style="font-size: 14px; color: #CBD5E1; margin: 12px 0;">
          Hello <strong>${userName}</strong>, your Gmail address has been successfully verified for dual-channel alerts in Smart Student Tracker.
        </p>
        <div style="background: #0B1026; padding: 14px; border-radius: 8px; color: #94A3B8; font-size: 12px; margin: 16px 0;">
          Dual Delivery Status: <span style="color: #00FF9D; font-weight: bold;">ACTIVE & SYNCHRONIZED</span><br/>
          You will receive immediate notifications for uploaded notes, assignment deadlines, and attendance advisories.
        </div>
        <p style="font-size: 11px; color: #64748B; margin-top: 20px;">Smart Student Tracker Autonomous Platform</p>
      </div>
    `;

    return this.sendEmail({ to: userEmail, subject, html });
  }
}

export const emailService = new EmailService();
