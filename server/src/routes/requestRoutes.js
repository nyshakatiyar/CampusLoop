import { Router } from 'express';
import {
  acceptRequest,
  cancelRequest,
  completeRequest,
  createRequest,
  getMyRequests,
  rejectRequest,
} from '../controllers/requestController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import {
  listingRequestValidators,
  mineRequestValidators,
  requestIdValidator,
  validateRequestInput,
} from '../validators/requestValidators.js';

const router = Router();
const emptyActionBody = (req, res, next) => {
  if (Object.keys(req.body || {}).length > 0) {
    return res.status(400).json({ success: false, message: 'Request body must be empty.' });
  }
  return next();
};

router.post(
  '/listings/:id/requests',
  requireAuth,
  listingRequestValidators,
  validateRequestInput,
  createRequest,
);
router.get('/requests/mine', requireAuth, mineRequestValidators, validateRequestInput, getMyRequests);
router.patch('/requests/:id/accept', requireAuth, emptyActionBody, requestIdValidator, validateRequestInput, acceptRequest);
router.patch('/requests/:id/reject', requireAuth, emptyActionBody, requestIdValidator, validateRequestInput, rejectRequest);
router.patch('/requests/:id/cancel', requireAuth, emptyActionBody, requestIdValidator, validateRequestInput, cancelRequest);
router.patch('/requests/:id/complete', requireAuth, emptyActionBody, requestIdValidator, validateRequestInput, completeRequest);

export default router;
