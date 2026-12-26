import jwt from 'jsonwebtoken';
import { ROLES } from '../config/constants.js';

const ACCESS_TOKEN_EXPIRY = '1h';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export default async function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required. Bearer token missing or malformed.',
    });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    // Re-fetch user from DB so we can confirm the token matches the current record.
    const user = await User.findOne({ _id: decoded.id.toString() });
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Token is valid but no user found for this id.',
      });
    }
    if (user.role !== decoded.role) {
      return res.status(403).json({
        success: false,
        message: `Invalid role for authenticated user. Expected ${user.role}, got ${decoded.role}.`,
      });
    }
    req.user = { id: user._id.toString(), role: user.role };
    next();
  } catch (error) {
    console.error('JWT verification error:', error);
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired token.',
    });
  }
}
