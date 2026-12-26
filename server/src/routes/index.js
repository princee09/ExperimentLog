import { Router } from 'express';
import authRoutes from './authRoutes.js';
import experimentRoutes from './experimentRoutes.js';
import adminRoutes from './adminRoutes.js';

const router = Router();

router.use('/auth', authRoutes);
router.use('/experiments', experimentRoutes);
router.use('/admin', adminRoutes);

export default router;
