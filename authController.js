import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { HttpError } from '../utils/httpError.js';
import { destroySession, regenerateSession, saveSession } from '../utils/asyncSession.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizeEmail(value) {
  return String(value || '').trim().toLowerCase();
}

function validateRegistration(body) {
  const name = String(body.name || '').trim();
  const email = normalizeEmail(body.email);
  const password = String(body.password || '');
  if (name.length < 2 || name.length > 120) throw new HttpError(400, 'Name must be between 2 and 120 characters.');
  if (!EMAIL_PATTERN.test(email)) throw new HttpError(400, 'Enter a valid email address.');
  if (password.length < 8) throw new HttpError(400, 'Password must be at least 8 characters.');
  return { name, email, password };
}

function publicUser(user) {
  return { id: user._id, name: user.name, email: user.email, role: user.role };
}

async function createLoginSession(request, user) {
  await regenerateSession(request);
  request.session.userId = String(user._id);
  await saveSession(request);
}

export async function register(request, response) {
  const { name, email, password } = validateRegistration(request.body || {});
  const existing = await User.exists({ email });
  if (existing) throw new HttpError(409, 'An account already uses that email address.');

  try {
    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({ name, email, passwordHash, role: 'customer' });
    await createLoginSession(request, user);
    response.status(201).json({ user: publicUser(user) });
  } catch (error) {
    if (error?.code === 11000) throw new HttpError(409, 'An account already uses that email address.');
    throw error;
  }
}

export async function login(request, response) {
  const email = normalizeEmail(request.body?.email);
  const password = String(request.body?.password || '');
  if (!email || !password) throw new HttpError(400, 'Email and password are required.');

  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new HttpError(401, 'Email or password is incorrect.');
  }

  await createLoginSession(request, user);
  response.json({ user: publicUser(user) });
}

export async function currentUser(request, response) {
  const user = await User.findById(request.session.userId);
  if (!user) {
    await destroySession(request);
    throw new HttpError(401, 'Your session has ended. Please sign in again.');
  }
  response.json({ user: publicUser(user) });
}

export async function logout(request, response) {
  await destroySession(request);
  response.status(204).end();
}
