const { connectDB } = require('../config/db');
const env = require('../config/env');
const User = require('../models/User');
const mongoose = require('mongoose');

const seedAdmin = async () => {
  await connectDB();

  const existingAdmin = await User.findOne({ email: env.adminSeed.email.toLowerCase() });
  if (existingAdmin) {
    console.log(`[Seed Admin] Admin user already exists: ${existingAdmin.email}`);
    await mongoose.disconnect();
    return;
  }

  const passwordHash = await User.hashPassword(env.adminSeed.password);
  const admin = await User.create({
    name: env.adminSeed.name,
    email: env.adminSeed.email.toLowerCase(),
    passwordHash,
    role: 'ADMIN',
    isEmailVerified: true,
    status: 'ACTIVE',
  });

  console.log(`[Seed Admin] Created initial administrator: ${admin.email} (id: ${admin._id})`);
  await mongoose.disconnect();
};

seedAdmin().catch((err) => {
  console.error('[Seed Admin Error]', err.message);
  process.exit(1);
});
