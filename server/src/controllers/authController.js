import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { AppError } from '../config/error.js';
import { ROLES } from '../config/constants.js';

const userResponse = (user) => ({
  id: user._id.toString(),
  name: user.name,
  email: user.email,
  role: user.role,
  createdAt: user.createdAt,
});

function signToken(user) {
  if (!process.env.JWT_SECRET) {
    throw new AppError('Authentication is not configured.', 500);
  }
  return jwt.sign({ id: user._id.toString() }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRY || '1h',
  });
}

function validEmail(email) {
  return /^\S+@\S+\.\S+$/.test(email);
}

export async function register(req, res) {
  const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
  const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = req.body.password;

  if (!name || name.length > 100) {
    throw new AppError('Name is required and must be 100 characters or fewer.', 400);
  }
  if (!validEmail(email)) throw new AppError('A valid email address is required.', 400);
  if (typeof password !== 'string' || password.length < 8) {
    throw new AppError('Password must be at least 8 characters long.', 400);
  }

  const duplicate = await User.exists({ email });
  if (duplicate) throw new AppError('An account with this email already exists.', 409);

  const saltRounds = Number.parseInt(process.env.BCRYPT_SALT || '12', 10);
  if (!Number.isInteger(saltRounds) || saltRounds < 4 || saltRounds > 15) {
    throw new AppError('Password hashing is not configured correctly.', 500);
  }
  const passwordHash = await bcrypt.hash(password, saltRounds);
  // Public registration always creates a researcher; role input is ignored.
  const user = await User.create({ name, email, passwordHash, role: ROLES.RESEARCHER });
  return res.status(201).json({
    success: true,
    data: { user: userResponse(user), token: signToken(user) },
  });
}

export async function login(req, res) {
  const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = req.body.password;
  if (!validEmail(email) || typeof password !== 'string' || !password) {
    throw new AppError('A valid email and password are required.', 400);
  }

  const user = await User.findOne({ email }).select('+passwordHash');
  const passwordMatches = user ? await user.comparePassword(password) : false;
  if (!passwordMatches) throw new AppError('Email or password is incorrect.', 401);
  return res.status(200).json({
    success: true,
    data: { user: userResponse(user), token: signToken(user) },
  });
}

export async function getCurrentUser(req, res) {
  const user = await User.findById(req.user.id);
  if (!user) throw new AppError('User not found.', 404);
  return res.status(200).json({ success: true, data: { user: userResponse(user) } });
}

export async function logout(_req, res) {
  // JWTs are stateless; the client must discard this token on logout.
  return res.status(200).json({ success: true, message: 'Logged out.' });
}
