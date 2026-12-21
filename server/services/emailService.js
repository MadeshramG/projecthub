const nodemailer = require('nodemailer');
const env = require('../config/env');

const isEmailConfigured = Boolean(env.email.user && env.email.pass);

let transporter = null;
if (isEmailConfigured) {
  transporter = nodemailer.createTransport({
    host: env.email.host,
    port: env.email.port,
    secure: env.email.port === 465,
    auth: {
      user: env.email.user,
      pass: env.email.pass,
    },
  });
}

const sendEmail = async ({ to, subject, html, text }) => {
  if (!isEmailConfigured || !transporter) {
    if (env.nodeEnv === 'development') {
      console.log(
        `[Email Service] SMTP not configured. Skipped email to ${to} | Subject: "${subject}"`
      );
    }
    return { sent: false, reason: 'SMTP_NOT_CONFIGURED' };
  }

  try {
    const info = await transporter.sendMail({
      from: env.email.from,
      to,
      subject,
      text: text || html.replace(/<[^>]+>/g, ''),
      html,
    });
    return { sent: true, messageId: info.messageId };
  } catch (err) {
    console.error('[Email Service] Failed to deliver email:', err.message);
    return { sent: false, reason: err.message };
  }
};

module.exports = {
  sendEmail,
  isEmailConfigured,
};
