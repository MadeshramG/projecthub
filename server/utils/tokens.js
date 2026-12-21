const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const env = require('../config/env');

const REFRESH_COOKIE_NAME = 'ph_refresh_token';

const generateAccessToken = (user) =>
  jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpire }
  );

const generateRefreshToken = (user) =>
  jwt.sign(
    {
      sub: user._id.toString(),
      jti: crypto.randomUUID(),
    },
    env.jwtRefreshSecret,
    { expiresIn: env.jwtRefreshExpire }
  );

const hashToken = (token) =>
  crypto.createHash('sha256').update(String(token)).digest('hex');

const generateRandomToken = () => crypto.randomBytes(32).toString('hex');

const setRefreshTokenCookie = (res, token) => {
  res.cookie(REFRESH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: env.nodeEnv === 'production',
    sameSite: env.cookieSameSite,
    path: '/api/auth',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
};

const clearRefreshTokenCookie = (res) => {
  res.clearCookie(REFRESH_COOKIE_NAME, {
    httpOnly: true,
    secure: env.nodeEnv === 'production',
    sameSite: env.cookieSameSite,
    path: '/api/auth',
  });
};

module.exports = {
  REFRESH_COOKIE_NAME,
  generateAccessToken,
  generateRefreshToken,
  hashToken,
  generateRandomToken,
  setRefreshTokenCookie,
  clearRefreshTokenCookie,
};
