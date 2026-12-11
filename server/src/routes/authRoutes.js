import { Router } from 'express';
import { getCurrentUser, login, register } from '../controllers/authController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import {
  loginValidators,
  registerValidators,
  validateAuthRequest,
} from '../validators/authValidators.js';

const router = Router();

router.post('/register', registerValidators, validateAuthRequest, register);
router.post('/login', loginValidators, validateAuthRequest, login);
router.get('/me', requireAuth, getCurrentUser);

export default router;
