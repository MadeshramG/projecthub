const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const requiredEnv = ['MONGODB_URI', 'JWT_SECRET', 'JWT_REFRESH_SECRET'];
for (const key of requiredEnv) {
  if (!process.env[key]) {
    console.error(`[CONFIG ERROR] Missing required environment variable: ${key}`);
    process.exit(1);
  }
}

const nodeEnv = process.env.NODE_ENV || 'development';
const allowRemoteMongo =
  process.env.ALLOW_REMOTE_MONGODB === 'true' || nodeEnv === 'production';

if (process.env.MONGODB_URI.startsWith('mongodb+srv://') && !allowRemoteMongo) {
  console.error(
    '[DATABASE POLICY ERROR] Remote mongodb+srv:// requires NODE_ENV=production or ALLOW_REMOTE_MONGODB=true. For local dev use: mongodb://127.0.0.1:27017/projecthub_db'
  );
  process.exit(1);
}

const rawClientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
const clientUrls = rawClientUrl
  .split(',')
  .map((url) => url.trim())
  .filter(Boolean);

module.exports = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv,
  mongodbUri: process.env.MONGODB_URI,
  jwtSecret: process.env.JWT_SECRET,
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET,
  jwtExpire: process.env.JWT_EXPIRE || '15m',
  jwtRefreshExpire: process.env.JWT_REFRESH_EXPIRE || '7d',
  clientUrl: clientUrls[0] || 'http://localhost:5173',
  clientUrls,
  serveClient: process.env.SERVE_CLIENT === 'true',
  cookieSameSite: process.env.COOKIE_SAME_SITE || 'lax',
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
  },
  email: {
    host: process.env.EMAIL_HOST || 'smtp.gmail.com',
    port: Number(process.env.EMAIL_PORT) || 587,
    user: process.env.EMAIL_USER || '',
    pass: process.env.EMAIL_PASS || '',
    from: process.env.EMAIL_FROM || 'ProjectHub <noreply@projecthub.local>',
  },
  adminSeed: {
    email: process.env.ADMIN_EMAIL || 'admin@projecthub.local',
    password: process.env.ADMIN_PASSWORD || 'Admin@ProjectHub2026!',
    name: process.env.ADMIN_NAME || 'ProjectHub Administrator',
  },
};
