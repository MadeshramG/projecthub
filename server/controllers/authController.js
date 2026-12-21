const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');
const StudentProfile = require('../models/StudentProfile');
const OrganizationProfile = require('../models/OrganizationProfile');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { runWithTransaction } = require('../utils/transactionHelper');
const {
  REFRESH_COOKIE_NAME,
  generateAccessToken,
  generateRefreshToken,
  hashToken,
  generateRandomToken,
  setRefreshTokenCookie,
  clearRefreshTokenCookie,
} = require('../utils/tokens');
const { sendEmail } = require('../services/emailService');
const { logActivity } = require('../services/activityService');

const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;

const attachSessionTokens = async (user, res) => {
  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);
  const refreshHash = hashToken(refreshToken);

  const now = new Date();
  const activeTokens = (user.refreshTokenHashes || [])
    .filter((entry) => entry.expiresAt > now)
    .slice(-4);

  activeTokens.push({
    tokenHash: refreshHash,
    expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
  });

  user.refreshTokenHashes = activeTokens;
  await user.save();

  setRefreshTokenCookie(res, refreshToken);
  return accessToken;
};

const loadRoleProfile = async (user) => {
  if (user.role === 'STUDENT') {
    return StudentProfile.findOne({ user: user._id });
  }
  if (user.role === 'ORGANIZATION') {
    return OrganizationProfile.findOne({ user: user._id });
  }
  return null;
};

const issueEmailVerification = async (user) => {
  const rawToken = generateRandomToken();
  user.emailVerificationTokenHash = hashToken(rawToken);
  user.emailVerificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
  await user.save();

  const verifyUrl = `${env.clientUrl}/verify-email?token=${rawToken}`;
  const emailResult = await sendEmail({
    to: user.email,
    subject: 'Verify your ProjectHub email address',
    html: `
      <div style="font-family: Inter, Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px;">
        <h2 style="color: #312E81;">Welcome to ProjectHub!</h2>
        <p>Hi ${user.name}, please verify your email address by clicking the link below:</p>
        <p style="margin: 24px 0;">
          <a href="${verifyUrl}" style="background: #2563EB; color: #fff; padding: 12px 20px; border-radius: 8px; text-decoration: none; font-weight: 600;">Verify Email Address</a>
        </p>
        <p style="color: #64748B; font-size: 13px;">This link expires in 24 hours.</p>
      </div>
    `,
  });

  if (!emailResult.sent && env.nodeEnv === 'development') {
    console.log(`[Auth Dev] Verification URL for ${user.email}: ${verifyUrl}`);
  }
  return emailResult;
};

exports.registerStudent = asyncHandler(async (req, res) => {
  const { fullName, email, password, collegeName, department, academicYear, phoneNumber } =
    req.body;

  const existing = await User.findOne({ email });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  const passwordHash = await User.hashPassword(password);

  const { user, profile } = await runWithTransaction(async (session) => {
    const opts = session ? { session } : {};
    const [createdUser] = await User.create(
      [
        {
          name: fullName,
          email,
          passwordHash,
          role: 'STUDENT',
        },
      ],
      opts
    );

    const [createdProfile] = await StudentProfile.create(
      [
        {
          user: createdUser._id,
          fullName,
          collegeName,
          department,
          academicYear,
          phoneNumber: phoneNumber || '',
        },
      ],
      opts
    );

    return { user: createdUser, profile: createdProfile };
  });

  await issueEmailVerification(user);
  const accessToken = await attachSessionTokens(user, res);

  await logActivity({
    actor: user._id,
    action: 'STUDENT_REGISTERED',
    entityType: 'User',
    entityId: user._id,
    req,
  });

  return sendSuccess(res, 201, 'Student registered successfully', {
    accessToken,
    user: user.toJSON(),
    profile,
  });
});

exports.registerOrganization = asyncHandler(async (req, res) => {
  const {
    organizationName,
    officialEmail,
    password,
    organizationType,
    website,
    contactPerson,
    contactNumber,
  } = req.body;

  const existing = await User.findOne({ email: officialEmail });
  if (existing) {
    throw new ApiError(409, 'An account with this official email already exists.');
  }

  const passwordHash = await User.hashPassword(password);

  const { user, profile } = await runWithTransaction(async (session) => {
    const opts = session ? { session } : {};
    const [createdUser] = await User.create(
      [
        {
          name: organizationName,
          email: officialEmail,
          passwordHash,
          role: 'ORGANIZATION',
        },
      ],
      opts
    );

    const [createdProfile] = await OrganizationProfile.create(
      [
        {
          user: createdUser._id,
          organizationName,
          officialEmail,
          organizationType,
          website: website || '',
          contactPerson,
          contactNumber,
        },
      ],
      opts
    );

    return { user: createdUser, profile: createdProfile };
  });

  await issueEmailVerification(user);
  const accessToken = await attachSessionTokens(user, res);

  await logActivity({
    actor: user._id,
    action: 'ORGANIZATION_REGISTERED',
    entityType: 'User',
    entityId: user._id,
    req,
  });

  return sendSuccess(res, 201, 'Organization registered successfully', {
    accessToken,
    user: user.toJSON(),
    profile,
  });
});

exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+passwordHash +refreshTokenHashes');
  if (!user) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const isValid = await user.comparePassword(password);
  if (!isValid) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  if (user.status === 'SUSPENDED') {
    throw new ApiError(
      403,
      `Your account has been suspended${user.suspendedReason ? `: ${user.suspendedReason}` : '.'}`
    );
  }
  if (user.status === 'DELETED') {
    throw new ApiError(403, 'This account has been deactivated.');
  }

  user.lastLoginAt = new Date();
  const accessToken = await attachSessionTokens(user, res);
  const profile = await loadRoleProfile(user);

  await logActivity({
    actor: user._id,
    action: 'USER_LOGIN',
    entityType: 'User',
    entityId: user._id,
    req,
  });

  return sendSuccess(res, 200, 'Logged in successfully', {
    accessToken,
    user: user.toJSON(),
    profile,
  });
});

exports.refreshToken = asyncHandler(async (req, res) => {
  const token = req.cookies?.[REFRESH_COOKIE_NAME];
  if (!token) {
    throw new ApiError(401, 'Refresh token missing.');
  }

  let decoded;
  try {
    decoded = jwt.verify(token, env.jwtRefreshSecret);
  } catch {
    clearRefreshTokenCookie(res);
    throw new ApiError(401, 'Invalid or expired refresh token.');
  }

  const user = await User.findById(decoded.sub).select('+refreshTokenHashes');
  if (!user || user.status !== 'ACTIVE') {
    clearRefreshTokenCookie(res);
    throw new ApiError(401, 'Session is no longer valid.');
  }

  const incomingHash = hashToken(token);
  const now = new Date();
  const matchingEntry = (user.refreshTokenHashes || []).find(
    (entry) => entry.tokenHash === incomingHash && entry.expiresAt > now
  );

  if (!matchingEntry) {
    clearRefreshTokenCookie(res);
    throw new ApiError(401, 'Refresh token has been revoked or expired.');
  }

  // Rotate refresh token
  user.refreshTokenHashes = user.refreshTokenHashes.filter(
    (entry) => entry.tokenHash !== incomingHash && entry.expiresAt > now
  );

  const accessToken = await attachSessionTokens(user, res);
  const profile = await loadRoleProfile(user);

  return sendSuccess(res, 200, 'Token refreshed successfully', {
    accessToken,
    user: user.toJSON(),
    profile,
  });
});

exports.logout = asyncHandler(async (req, res) => {
  const token = req.cookies?.[REFRESH_COOKIE_NAME];
  if (token) {
    try {
      const decoded = jwt.verify(token, env.jwtRefreshSecret);
      const tokenHash = hashToken(token);
      await User.findByIdAndUpdate(decoded.sub, {
        $pull: { refreshTokenHashes: { tokenHash } },
      });
    } catch {
      // Ignore malformed token on logout and clear cookie anyway
    }
  }
  clearRefreshTokenCookie(res);
  return sendSuccess(res, 200, 'Logged out successfully', {});
});

exports.getMe = asyncHandler(async (req, res) => {
  const profile = await loadRoleProfile(req.user);
  return sendSuccess(res, 200, 'Authenticated user retrieved', {
    user: req.user.toJSON(),
    profile,
  });
});

exports.verifyEmail = asyncHandler(async (req, res) => {
  const rawToken = req.body.token || req.query.token;
  if (!rawToken) {
    throw new ApiError(400, 'Verification token is required.');
  }

  const tokenHash = hashToken(rawToken);
  const user = await User.findOne({
    emailVerificationTokenHash: tokenHash,
    emailVerificationExpires: { $gt: new Date() },
  }).select('+emailVerificationTokenHash +emailVerificationExpires');

  if (!user) {
    throw new ApiError(400, 'Verification token is invalid or has expired.');
  }

  user.isEmailVerified = true;
  user.emailVerificationTokenHash = undefined;
  user.emailVerificationExpires = undefined;
  await user.save();

  await logActivity({
    actor: user._id,
    action: 'EMAIL_VERIFIED',
    entityType: 'User',
    entityId: user._id,
    req,
  });

  return sendSuccess(res, 200, 'Email verified successfully', {
    isEmailVerified: true,
  });
});

exports.resendVerification = asyncHandler(async (req, res) => {
  if (req.user.isEmailVerified) {
    return sendSuccess(res, 200, 'Your email is already verified.', {
      isEmailVerified: true,
    });
  }

  await issueEmailVerification(req.user);
  return sendSuccess(res, 200, 'Verification instructions sent to your email.', {});
});

exports.forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email });

  if (user && user.status === 'ACTIVE') {
    const rawToken = generateRandomToken();
    user.passwordResetTokenHash = hashToken(rawToken);
    user.passwordResetExpires = new Date(Date.now() + 60 * 60 * 1000);
    await user.save();

    const resetUrl = `${env.clientUrl}/reset-password?token=${rawToken}`;
    const emailResult = await sendEmail({
      to: user.email,
      subject: 'Reset your ProjectHub password',
      html: `
        <div style="font-family: Inter, Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px;">
          <h2 style="color: #312E81;">Password Reset Request</h2>
          <p>Hi ${user.name}, click the button below to set a new password:</p>
          <p style="margin: 24px 0;">
            <a href="${resetUrl}" style="background: #2563EB; color: #fff; padding: 12px 20px; border-radius: 8px; text-decoration: none; font-weight: 600;">Reset Password</a>
          </p>
          <p style="color: #64748B; font-size: 13px;">This link expires in 1 hour. If you did not request this, ignore this email.</p>
        </div>
      `,
    });

    if (!emailResult.sent && env.nodeEnv === 'development') {
      console.log(`[Auth Dev] Password Reset URL for ${user.email}: ${resetUrl}`);
    }
  }

  return sendSuccess(
    res,
    200,
    'If an account with that email exists, password reset instructions have been sent.',
    {}
  );
});

exports.resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;
  const tokenHash = hashToken(token);

  const user = await User.findOne({
    passwordResetTokenHash: tokenHash,
    passwordResetExpires: { $gt: new Date() },
  }).select('+passwordResetTokenHash +passwordResetExpires +refreshTokenHashes');

  if (!user) {
    throw new ApiError(400, 'Password reset token is invalid or has expired.');
  }

  user.passwordHash = await User.hashPassword(password);
  user.passwordResetTokenHash = undefined;
  user.passwordResetExpires = undefined;
  user.refreshTokenHashes = [];
  await user.save();

  clearRefreshTokenCookie(res);

  await logActivity({
    actor: user._id,
    action: 'PASSWORD_RESET',
    entityType: 'User',
    entityId: user._id,
    req,
  });

  return sendSuccess(res, 200, 'Password has been reset successfully. Please log in.', {});
});

exports.changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user._id).select('+passwordHash +refreshTokenHashes');
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    throw new ApiError(400, 'Current password is incorrect.');
  }

  user.passwordHash = await User.hashPassword(newPassword);
  user.refreshTokenHashes = [];
  await user.save();

  const accessToken = await attachSessionTokens(user, res);

  await logActivity({
    actor: user._id,
    action: 'PASSWORD_CHANGED',
    entityType: 'User',
    entityId: user._id,
    req,
  });

  return sendSuccess(res, 200, 'Password updated successfully.', { accessToken });
});
