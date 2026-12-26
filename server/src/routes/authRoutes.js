import { Router } from 'express';
import authMiddleware from '../middleware/authMiddleware.js';
import { getCurrentUser, login, logout, register } from '../controllers/authController.js';

const router = Router();

router.post('/register', register);
router.post('/login', login);
router.post('/logout', authMiddleware, logout);
router.get('/me', authMiddleware, getCurrentUser);

export default router;
