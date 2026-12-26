import { Router } from 'express';
import authMiddleware from '../middleware/authMiddleware.js';
import {
  createExperiment,
  deleteExperiment,
  getExperiment,
  listExperiments,
  updateExperiment,
} from '../controllers/experimentController.js';

const router = Router();

router.use(authMiddleware);
router.route('/')
  .post(createExperiment)
  .get(listExperiments);
router.route('/:id')
  .get(getExperiment)
  .put(updateExperiment)
  .delete(deleteExperiment);

export default router;
