import 'dotenv/config';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import connectDB from '../src/config/db.js';
import { ROLES } from '../src/config/constants.js';
import User from '../src/models/User.js';

async function seedAdmin() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  const mongoUri = process.env.MONGO_URI?.trim();
  const saltRounds = Number.parseInt(process.env.BCRYPT_SALT || '12', 10);

  if (!mongoUri) throw new Error('Set MONGO_URI in server/.env before seeding an admin.');
  if (!email || !/^\S+@\S+\.\S+$/.test(email)) throw new Error('Set a valid ADMIN_EMAIL in server/.env.');
  if (typeof password !== 'string' || password.length < 12) {
    throw new Error('Set ADMIN_PASSWORD to a value of at least 12 characters.');
  }
  if (!Number.isInteger(saltRounds) || saltRounds < 4 || saltRounds > 15) {
    throw new Error('BCRYPT_SALT must be an integer between 4 and 15.');
  }

  await connectDB(mongoUri);
  try {
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      if (existingUser.role === ROLES.ADMIN) {
        console.log(`Admin account ${email} already exists; no changes made.`);
        return;
      }
      throw new Error(`Account ${email} already exists as a researcher; no role changes made.`);
    }

    const passwordHash = await bcrypt.hash(password, saltRounds);
    await User.create({ name: 'ExperimentLog Admin', email, passwordHash, role: ROLES.ADMIN });
    console.log(`Created admin account ${email}.`);
  } finally {
    await mongoose.disconnect();
  }
}

seedAdmin().catch(async (error) => {
  console.error(`Admin seed failed: ${error.message}`);
  await mongoose.disconnect().catch(() => {});
  process.exitCode = 1;
});
