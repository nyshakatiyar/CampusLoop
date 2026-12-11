import { body, param, query, validationResult } from 'express-validator';
import { REQUEST_STATUSES } from '../models/Request.js';

const rejectUnexpectedBodyFields = (allowed) =>
  body().custom((_, { req }) => {
    const bodyValue = req.body ?? {};
    if (typeof bodyValue !== 'object' || Array.isArray(bodyValue)) {
      throw new Error('Request body must be a JSON object.');
    }

    const unexpected = Object.keys(bodyValue).find((key) => !allowed.has(key));
    if (unexpected) throw new Error(`Unsupported field: ${unexpected}.`);
    return true;
  });

export const listingRequestValidators = [
  param('id').isMongoId().withMessage('Listing ID must be a valid ID.'),
  rejectUnexpectedBodyFields(new Set(['message', 'requestedFrom', 'requestedUntil'])),
  body('message').optional().isString().withMessage('Message must be a string.')
    .bail().trim().isLength({ max: 500 }).withMessage('Message cannot exceed 500 characters.'),
  body('requestedFrom').optional().isISO8601({ strict: true })
    .withMessage('requestedFrom must be a valid ISO date.').bail().toDate(),
  body('requestedUntil').optional().isISO8601({ strict: true })
    .withMessage('requestedUntil must be a valid ISO date.').bail().toDate(),
];

export const requestIdValidator = [
  param('id').isMongoId().withMessage('Request ID must be a valid ID.'),
];

export const mineRequestValidators = [
  query('status').optional().isIn(REQUEST_STATUSES)
    .withMessage('Choose a valid request status.'),
  query('page').optional().matches(/^[1-9]\d{0,4}$/)
    .withMessage('Page must be a positive integer no greater than 99999.')
    .bail().toInt(),
  query('limit').optional().matches(/^[1-9]\d{0,2}$/)
    .withMessage('Limit must be a positive integer.')
    .bail().toInt().custom((value) => value <= 50)
    .withMessage('Limit cannot exceed 50.'),
];

export const dashboardValidators = [
  query('recentLimit').optional().matches(/^[1-9]\d{0,1}$/)
    .withMessage('recentLimit must be a positive integer.')
    .bail().toInt().custom((value) => value <= 20)
    .withMessage('recentLimit cannot exceed 20.'),
];

export const validateRequestInput = (req, res, next) => {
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
