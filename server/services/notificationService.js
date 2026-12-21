const Notification = require('../models/Notification');
const User = require('../models/User');
const { sendEmail } = require('./emailService');

const createNotification = async ({
  recipient,
  sender = null,
  type = 'GENERAL',
  title,
  message,
  link = '/notifications',
  relatedEntity = {},
  sendTransactionalEmail = false,
  emailSubject,
}) => {
  if (!recipient) return null;

  const notification = await Notification.create({
    recipient,
    sender,
    type,
    title,
    message,
    link,
    relatedEntity: {
      model: relatedEntity.model || '',
      id: relatedEntity.id || null,
    },
  });

  if (sendTransactionalEmail) {
    try {
      const user = await User.findById(recipient).select('email name');
      if (user && user.email) {
        await sendEmail({
          to: user.email,
          subject: emailSubject || `ProjectHub: ${title}`,
          html: `
            <div style="font-family: Inter, Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; color: #0F172A;">
              <h2 style="color: #312E81; margin-bottom: 12px;">${title}</h2>
              <p style="line-height: 1.6; color: #334155;">Hi ${user.name || 'there'},</p>
              <p style="line-height: 1.6; color: #334155;">${message}</p>
              <p style="margin-top: 24px; font-size: 13px; color: #64748B;">ProjectHub — Discover Opportunities. Build Together. Grow Together.</p>
            </div>
          `,
        });
      }
    } catch (err) {
      console.error('[Notification Service] Email dispatch failed:', err.message);
    }
  }

  return notification;
};

const notifyMany = async (recipients = [], payload = {}) => {
  const uniqueIds = [...new Set(recipients.filter(Boolean).map((id) => id.toString()))];
  if (uniqueIds.length === 0) return [];
  const docs = uniqueIds.map((recipientId) => ({
    recipient: recipientId,
    sender: payload.sender || null,
    type: payload.type || 'GENERAL',
    title: payload.title,
    message: payload.message,
    link: payload.link || '/notifications',
    relatedEntity: payload.relatedEntity || { model: '', id: null },
  }));
  return Notification.insertMany(docs);
};

module.exports = {
  createNotification,
  notifyMany,
};
