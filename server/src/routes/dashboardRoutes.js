import { Router } from 'express';
import { getDashboard } from '../controllers/dashboardController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import {
  dashboardValidators,
  validateRequestInput,
} from '../validators/requestValidators.js';

const router = Router();

router.get('/me', requireAuth, dashboardValidators, validateRequestInput, getDashboard);

export default router;
