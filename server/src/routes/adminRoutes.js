import { Router } from 'express';
import { ROLES } from '../config/constants.js';
import authMiddleware, { requireRole } from '../middleware/authMiddleware.js';
import { getStats, listUsers } from '../controllers/adminController.js';

const router = Router();

router.use(authMiddleware, requireRole(ROLES.ADMIN));
router.get('/users', listUsers);
router.get('/stats', getStats);

export default router;
