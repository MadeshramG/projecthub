const { z } = require('zod');
const User = require('../models/User');
const { sendSuccess } = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

const updateAccountSchema = z.object({
  name: z.string().trim().min(2).max(100),
});

exports.getAccount = asyncHandler(async (req, res) => {
  return sendSuccess(res, 200, 'Account details retrieved', {
    user: req.user.toJSON(),
  });
});

exports.updateAccount = asyncHandler(async (req, res) => {
  const parsed = updateAccountSchema.parse(req.body);
  const updated = await User.findByIdAndUpdate(
    req.user._id,
    { name: parsed.name },
    { new: true }
  );
  return sendSuccess(res, 200, 'Account updated', { user: updated.toJSON() });
});
