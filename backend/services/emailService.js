import nodemailer from 'nodemailer';
import { config } from '../config.js';
import { AppError } from '../utils/appError.js';

let cachedTransporter = null;

function createTransporter() {
  const isImplicitTls = config.smtp.port === 465;

  return nodemailer.createTransport({
    host: config.smtp.host,
    port: config.smtp.port,
    secure: isImplicitTls,
    requireTLS: !isImplicitTls && config.smtp.port === 587,
    auth: {
      user: config.smtp.user,
      pass: config.smtp.pass,
    },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });
}

function getTransporter() {
  if (!config.isSmtpConfigured()) {
    throw new AppError(
      503,
      'Email verification is temporarily unavailable. No verification code was sent—please try again later.',
      'SMTP_NOT_CONFIGURED',
    );
  }

  if (!cachedTransporter) {
    cachedTransporter = createTransporter();
  }

  return cachedTransporter;
}

function mapSmtpError(err, fallbackMessage) {
  const code = err?.code || 'UNKNOWN';
  const responseCode = Number(err?.responseCode || 0);
  const command = err?.command || '';

  // Log only non-secret diagnostic metadata. Never log passwords, emails, or OTPs.
  console.error('[BriefReady SMTP Error]', {
    code,
    responseCode: responseCode || undefined,
    command: command || undefined,
    timestamp: new Date().toISOString(),
  });

  if (code === 'EAUTH' || responseCode === 535 || responseCode === 534) {
    cachedTransporter = null;
    return new AppError(
      503,
      'Email verification is temporarily unavailable due to a mail authentication error. No verification code was sent—please try again later.',
      'EMAIL_AUTH_FAILED',
    );
  }

  if (code === 'ETIMEDOUT' || code === 'ESOCKET' || code === 'ECONNECTION' || code === 'ENOTFOUND') {
    cachedTransporter = null;
    return new AppError(
      503,
      'Email verification is temporarily unavailable because the mail server could not be reached. No verification code was sent—please try again later.',
      'EMAIL_CONNECTION_FAILED',
    );
  }

  return new AppError(503, fallbackMessage, 'EMAIL_DELIVERY_FAILED');
}

function sanitizeSmtpResponse(response) {
  if (typeof response !== 'string') return '';
  return response.replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+/g, '[email]').trim().slice(0, 300);
}

function verifyAndLogDelivery(info, toEmail, emailType) {
  const normalizedRecipient = String(toEmail ?? '').trim().toLowerCase();
  const accepted = Array.isArray(info?.accepted)
    ? info.accepted.map((addr) => String(addr).trim().toLowerCase())
    : [];
  const rejected = Array.isArray(info?.rejected)
    ? info.rejected.map((addr) => String(addr).trim().toLowerCase())
    : [];
  const pending = Array.isArray(info?.pending)
    ? info.pending.map((addr) => String(addr).trim().toLowerCase())
    : [];

  const recipientAccepted =
    accepted.includes(normalizedRecipient) && !rejected.includes(normalizedRecipient);
  const recipientRejected = rejected.includes(normalizedRecipient);
  const deliveryTimestamp = new Date().toISOString();
  const messageId = typeof info?.messageId === 'string' ? info.messageId : '';
  const smtpResponse = sanitizeSmtpResponse(info?.response);

  // Safe structured delivery diagnostic log (never logs OTP, body, or credentials).
  console.log('[BriefReady SMTP Delivery]', {
    emailType,
    messageId: messageId || undefined,
    acceptedCount: accepted.length,
    rejectedCount: rejected.length,
    pendingCount: pending.length,
    recipientAccepted,
    smtpResponse: smtpResponse || undefined,
    deliveryTimestamp,
  });

  if (recipientRejected || !recipientAccepted || accepted.length === 0) {
    throw new AppError(
      502,
      'The mail server rejected or did not accept the recipient email address. No verification code was delivered.',
      'EMAIL_RECIPIENT_REJECTED',
    );
  }

  return {
    messageId,
    accepted,
    rejected,
    pending,
    acceptedCount: accepted.length,
    rejectedCount: rejected.length,
    pendingCount: pending.length,
    recipientAccepted,
    smtpResponse,
    deliveryTimestamp,
    envelopeFrom: info?.envelope?.from || '',
    envelopeTo: Array.isArray(info?.envelope?.to) ? info.envelope.to : [],
  };
}

export async function verifySmtpConnection() {
  const transporter = getTransporter();
  try {
    await transporter.verify();
    return { ok: true };
  } catch (err) {
    throw mapSmtpError(
      err,
      'Email verification service failed SMTP verification.',
    );
  }
}

export async function sendRegistrationOtpEmail(toEmail, otp) {
  const transporter = getTransporter();

  const subject = 'Your BriefReady Email Verification Code';
  const text = [
    'Hello,',
    '',
    'Thank you for registering with BriefReady.',
    '',
    `Your email verification code is: ${otp}`,
    '',
    'Please enter this code on the BriefReady registration page to verify your email address.',
    '',
    `This code is valid for ${config.otp.expiryMinutes} minutes. Do not share it with anyone.`,
    '',
    'Regards,',
    'BriefReady Team',
  ].join('\n');

  let info;
  try {
    info = await transporter.sendMail({
      from: `"BriefReady" <${config.smtp.senderEmail}>`,
      to: toEmail,
      envelope: {
        from: config.smtp.senderEmail,
        to: toEmail,
      },
      subject,
      text,
    });
  } catch (err) {
    throw mapSmtpError(
      err,
      'Email verification is temporarily unavailable. No verification code was sent—please try again later.',
    );
  }

  return verifyAndLogDelivery(info, toEmail, 'registration_otp');
}

export async function sendPasswordResetOtpEmail(toEmail, otp) {
  const transporter = getTransporter();

  const subject = 'Your BriefReady Password Reset Code';
  const text = [
    'Hello,',
    '',
    'We received a request to reset your BriefReady password.',
    '',
    `Your password reset code is: ${otp}`,
    '',
    `This code is valid for ${config.otp.expiryMinutes} minutes. If you did not request this, you can safely ignore this email.`,
    '',
    'Regards,',
    'BriefReady Team',
  ].join('\n');

  let info;
  try {
    info = await transporter.sendMail({
      from: `"BriefReady" <${config.smtp.senderEmail}>`,
      to: toEmail,
      envelope: {
        from: config.smtp.senderEmail,
        to: toEmail,
      },
      subject,
      text,
    });
  } catch (err) {
    throw mapSmtpError(
      err,
      'Password recovery email service is temporarily unavailable. Please try again later.',
    );
  }

  return verifyAndLogDelivery(info, toEmail, 'password_reset_otp');
}
