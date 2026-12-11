import { body, param, query, validationResult } from 'express-validator';
import {
  LISTING_CATEGORIES,
  LISTING_CONDITIONS,
  LISTING_TYPES,
} from '../models/Listing.js';

const createFields = new Set([
  'title',
  'description',
  'category',
  'condition',
  'type',
  'price',
  'imageUrl',
  'availableUntil',
]);
const updateFields = new Set([...createFields, 'status']);
const SORT_OPTIONS = ['newest', 'oldest', 'price_asc', 'price_desc'];
const rejectUnexpectedFields = (allowedFields) =>
  body().custom((_, { req }) => {
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      throw new Error('Request body must be a JSON object.');
    }

    const unexpected = Object.keys(req.body).filter((key) => !allowedFields.has(key));
    if (unexpected.length > 0) {
      throw new Error(`Unsupported field: ${unexpected[0]}.`);
    }

    return true;
  });

const nameAndDescriptionValidators = [
  body('title')
    .isString()
    .withMessage('Title is required.')
    .bail()
    .trim()
    .isLength({ min: 3, max: 100 })
    .withMessage('Title must be between 3 and 100 characters.'),
  body('description')
    .isString()
    .withMessage('Description is required.')
    .bail()
    .trim()
    .isLength({ min: 10, max: 1000 })
    .withMessage('Description must be between 10 and 1000 characters.'),
  body('category').isIn(LISTING_CATEGORIES).withMessage('Choose a valid category.'),
  body('condition').isIn(LISTING_CONDITIONS).withMessage('Choose a valid condition.'),
  body('type').isIn(LISTING_TYPES).withMessage('Choose a valid listing type.'),
  body('price')
    .isFloat({ min: 0 })
    .withMessage('Price must be a finite, non-negative number.')
    .bail()
    .toFloat()
    .custom((price, { req }) => {
      if (req.body.type === 'SELL') return price > 0;
      if (req.body.type === 'BORROW' || req.body.type === 'DONATE') return price === 0;
      return true;
    })
    .withMessage('SELL listings require a positive price; BORROW and DONATE require zero.'),
];

const optionalListingFieldValidators = [
  body('imageUrl')
    .optional({ values: 'falsy' })
    .isString()
    .withMessage('Image URL must be a string.')
    .bail()
    .custom((value) => {
      try {
        const url = new URL(value);
        return url.protocol === 'http:' || url.protocol === 'https:';
      } catch {
        return false;
      }
    })
    .withMessage('Image URL must be a valid HTTP or HTTPS URL.'),
  body('availableUntil')
    .optional({ values: 'falsy' })
    .isISO8601({ strict: true })
    .withMessage('Availability date must be a valid ISO date.')
    .bail()
    .custom((value, { req }) => req.body.type === 'BORROW')
    .withMessage('Only BORROW listings can have an availability date.')
    .bail()
    .custom((value) => new Date(value).getTime() > Date.now())
    .withMessage('Availability date must be in the future.')
    .toDate(),
];

export const createListingValidators = [
  rejectUnexpectedFields(createFields),
  ...nameAndDescriptionValidators,
  ...optionalListingFieldValidators,
];

export const updateListingValidators = [
  rejectUnexpectedFields(updateFields),
  body().custom((_, { req }) => Object.keys(req.body || {}).length > 0)
    .withMessage('At least one listing field must be provided.'),
  body('title').optional().isString().bail().trim().isLength({ min: 3, max: 100 })
    .withMessage('Title must be between 3 and 100 characters.'),
  body('description').optional().isString().bail().trim().isLength({ min: 10, max: 1000 })
    .withMessage('Description must be between 10 and 1000 characters.'),
  body('category').optional().isIn(LISTING_CATEGORIES).withMessage('Choose a valid category.'),
  body('condition').optional().isIn(LISTING_CONDITIONS).withMessage('Choose a valid condition.'),
  body('type').optional().isIn(LISTING_TYPES).withMessage('Choose a valid listing type.'),
  body('price').optional().isFloat({ min: 0 })
    .withMessage('Price must be a finite, non-negative number.')
    .bail().toFloat(),
  body('status').optional().isIn(['ACTIVE', 'UNAVAILABLE'])
    .withMessage('Status can only be ACTIVE or UNAVAILABLE.'),
  body('imageUrl').optional({ values: 'falsy' }).isString().bail().custom((value) => {
    try {
      const url = new URL(value);
      return url.protocol === 'http:' || url.protocol === 'https:';
    } catch {
      return false;
    }
  }).withMessage('Image URL must be a valid HTTP or HTTPS URL.'),
  body('availableUntil').optional({ values: 'falsy' }).isISO8601({ strict: true })
    .withMessage('Availability date must be a valid ISO date.')
    .bail().custom((value) => new Date(value).getTime() > Date.now())
    .withMessage('Availability date must be in the future.')
    .toDate(),
];

export const listingIdValidator = [
  param('id').isMongoId().withMessage('Listing ID must be a valid ID.'),
];

const optionalQueryString = (name, maxLength) =>
  query(name).optional().isString().withMessage(`${name} must be a single string value.`)
    .bail().trim().isLength({ min: 1, max: maxLength })
    .withMessage(`${name} must be between 1 and ${maxLength} characters.`);

const optionalNumberQuery = (name) =>
  query(name).optional().matches(/^\d+(?:\.\d{1,2})?$/)
    .withMessage(`${name} must be a non-negative number.`).bail().toFloat();

export const browseListingValidators = [
  optionalQueryString('search', 100),
  query('category').optional().isIn(LISTING_CATEGORIES).withMessage('Choose a valid category.'),
  query('type').optional().isIn(LISTING_TYPES).withMessage('Choose a valid listing type.'),
  query('condition').optional().isIn(LISTING_CONDITIONS).withMessage('Choose a valid condition.'),
  optionalQueryString('campus', 120),
  optionalNumberQuery('minPrice'),
  optionalNumberQuery('maxPrice'),
  query('sort').optional().isIn(SORT_OPTIONS).withMessage('Choose a valid sort order.'),
  query('page').optional().matches(/^[1-9]\d{0,4}$/)
    .withMessage('Page must be a positive integer no greater than 99999.')
    .bail().toInt(),
  query('limit').optional().matches(/^[1-9]\d{0,2}$/).withMessage('Limit must be a positive integer.')
    .bail().toInt().custom((value) => value <= 50).withMessage('Limit cannot exceed 50.'),
  query().custom((_, { req }) => {
    const minPrice = req.query.minPrice;
    const maxPrice = req.query.maxPrice;
    return minPrice === undefined || maxPrice === undefined || Number(minPrice) <= Number(maxPrice);
  }).withMessage('minPrice cannot be greater than maxPrice.'),
];

export const validateListingRequest = (req, res, next) => {
  const result = validationResult(req);
  if (!result.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed.',
      errors: result.array().map(({ path, msg }) => ({ field: path || 'query', message: msg })),
    });
  }
  return next();
};
