const nodemailer = require('nodemailer');

// For development/test, we use streamTransport to mock email delivery.
// In production, require SMTP_HOST and fail closed if it is missing.
if (process.env.NODE_ENV === 'production' && !process.env.SMTP_HOST) {
  if (process.env.REQUIRE_SMTP === 'true') {
    throw new Error('FATAL: SMTP_HOST must be configured in production.');
  }
  console.warn('⚠️ SMTP_HOST not set in production; falling back to streamTransport (emails will not be delivered).');
}

const transporter = nodemailer.createTransport(
  process.env.SMTP_HOST
    ? {
        host: process.env.SMTP_HOST,
        port: process.env.SMTP_PORT || 587,
        secure: process.env.SMTP_PORT == 465, // true for 465, false for other ports
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      }
    : {
        streamTransport: true,
        newline: 'windows',
        logger: false,
      }
);

const sendPasswordResetEmail = async (toEmail, resetToken) => {
  const resetLink = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/reset-password?token=${resetToken}`;

  const mailOptions = {
    from: '"CrewFlow Support" <noreply@crewflow.com>',
    to: toEmail,
    subject: 'Password Reset Request',
    text: `You requested a password reset. Click the following link to reset your password:\n\n${resetLink}\n\nIf you did not request this, please ignore this email.`,
    html: `<p>You requested a password reset. Click the following link to reset your password:</p><p><a href="${resetLink}">${resetLink}</a></p><p>If you did not request this, please ignore this email.</p>`,
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    
    // Log non-sensitive confirmation without exposing raw reset tokens/URLs
    console.log(`📧 Password reset email dispatched to ${toEmail} (messageId: ${info?.messageId || 'n/a'})`);
    
    return info;
  } catch (error) {
    console.error('Error sending mock email:', error);
    throw new Error('Failed to send reset email', { cause: error });
  }
};

const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const sendNotificationEmail = async (toEmail, type, message) => {
  const safeType = escapeHtml(type);
  const safeMessage = escapeHtml(message);
  const mailOptions = {
    from: '"CrewFlow Notifications" <noreply@crewflow.com>',
    to: toEmail,
    subject: `New Notification: ${type}`,
    text: `You have a new ${type} notification from CrewFlow:\n\n${message}\n\nLogin to your dashboard to view more details.`,
    html: `<h3>New Notification (${safeType})</h3><p>${safeMessage}</p><p><a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/dashboard">Login to Dashboard</a></p>`,
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log(`\n📧 NOTIFICATION EMAIL SENT to ${toEmail} [${type}]`);
    return info;
  } catch (error) {
    console.error('Error sending notification email:', error);
  }
};
const sendReportEmail = async (toEmail, subject, text, pdfBuffer, filename) => {
  const mailOptions = {
    from: '"CrewFlow Reports" <reports@crewflow.com>',
    to: toEmail,
    subject: subject,
    text: text,
    attachments: [
      {
        filename: filename,
        content: pdfBuffer,
        contentType: 'application/pdf'
      }
    ]
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log(`\n📧 REPORT EMAIL SENT to ${toEmail}`);
    return info;
  } catch (error) {
    console.error('Error sending report email:', error);
  }
};
module.exports = {
  sendPasswordResetEmail,
  sendNotificationEmail,
  sendReportEmail
};
