import { AppError } from './error.js';

function requireValue(name) {
  const value = process.env[name]?.trim();
  if (!value) throw new AppError(`${name} must be set in the environment.`, 500);
  return value;
}

export function loadConfig() {
  const port = Number.parseInt(process.env.PORT || '5000', 10);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new AppError('PORT must be a valid TCP port.', 500);
  }

  const mongoUri = requireValue('MONGO_URI');
  if (!/^mongodb(?:\+srv)?:\/\//i.test(mongoUri)) {
    throw new AppError('MONGO_URI must be a MongoDB connection URI.', 500);
  }
  const jwtSecret = requireValue('JWT_SECRET');
  if (jwtSecret.length < 32) throw new AppError('JWT_SECRET must be at least 32 characters long.', 500);

  const bcryptSalt = Number.parseInt(process.env.BCRYPT_SALT || '12', 10);
  if (!Number.isInteger(bcryptSalt) || bcryptSalt < 4 || bcryptSalt > 15) {
    throw new AppError('BCRYPT_SALT must be an integer between 4 and 15.', 500);
  }

  const corsOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173')
    .split(',').map((origin) => origin.trim()).filter(Boolean);
  if (corsOrigins.length === 0) throw new AppError('CORS_ORIGIN must contain at least one origin.', 500);

  return {
    port,
    mongoUri,
    jwtSecret,
    jwtExpiry: process.env.JWT_EXPIRY || '1h',
    bcryptSalt,
    corsOrigins,
  };
}
