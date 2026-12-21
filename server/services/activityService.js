const ActivityLog = require('../models/ActivityLog');

const logActivity = async ({ actor = null, action, entityType = '', entityId = null, metadata = {}, req = null }) => {
  try {
    const ipAddress = req
      ? req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.socket?.remoteAddress || ''
      : '';
    await ActivityLog.create({
      actor,
      action,
      entityType,
      entityId,
      metadata,
      ipAddress,
    });
  } catch (err) {
    console.error('[ActivityLog Error]', err.message);
  }
};

module.exports = { logActivity };
