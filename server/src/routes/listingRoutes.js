import { Router } from 'express';
import {
  browseListings,
  createListing,
  deleteListing,
  getListing,
  updateListing,
} from '../controllers/listingController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import {
  browseListingValidators,
  createListingValidators,
  listingIdValidator,
  updateListingValidators,
  validateListingRequest,
} from '../validators/listingValidators.js';

const router = Router();

router
  .route('/')
  .get(browseListingValidators, validateListingRequest, browseListings)
  .post(requireAuth, createListingValidators, validateListingRequest, createListing);
router
  .route('/:id')
  .get(listingIdValidator, validateListingRequest, getListing)
  .patch(requireAuth, listingIdValidator, updateListingValidators, validateListingRequest, updateListing)
  .delete(requireAuth, listingIdValidator, validateListingRequest, deleteListing);

export default router;
