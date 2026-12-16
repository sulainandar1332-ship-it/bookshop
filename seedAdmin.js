import bcrypt from 'bcryptjs';
import 'dotenv/config';
import { connectDatabase } from './db.js';
import { User } from './models/User.js';

const name = String(process.env.ADMIN_NAME || '').trim();
const email = String(process.env.ADMIN_EMAIL || '').trim().toLowerCase();
const password = String(process.env.ADMIN_PASSWORD || '');

if (!name || !email || password.length < 8) {
  console.error('Set ADMIN_NAME, ADMIN_EMAIL and an ADMIN_PASSWORD of at least 8 characters in .env before running npm run seed:admin.');
  process.exitCode = 1;
} else {
  try {
    await connectDatabase();
    const passwordHash = await bcrypt.hash(password, 12);
    await User.findOneAndUpdate(
      { email },
      { name, email, passwordHash, role: 'admin' },
      { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true }
    );
    console.log(`Admin account is ready for ${email}.`);
  } catch (error) {
    console.error('Could not seed the admin account:', error.message);
    process.exitCode = 1;
  }
}
