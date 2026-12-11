import { body, validationResult } from 'express-validator';

export const registerValidators = [
  body('name')
    .isString()
    .withMessage('Name is required.')
    .bail()
    .trim()
    .isLength({ min: 2, max: 80 })
    .withMessage('Name must be between 2 and 80 characters.'),
  body('email')
    .isString()
    .withMessage('A valid email is required.')
    .bail()
    .trim()
    .isEmail()
    .withMessage('A valid email is required.')
    .normalizeEmail(),
  body('password')
    .isString()
    .withMessage('Password is required.')
    .bail()
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters long.')
    .bail()
    .custom((password) => Buffer.byteLength(password, 'utf8') <= 72)
    .withMessage('Password must be no more than 72 bytes.'),
  body('campus')
    .isString()
    .withMessage('Campus is required.')
    .bail()
    .trim()
    .isLength({ min: 2, max: 120 })
    .withMessage('Campus must be between 2 and 120 characters.'),
];

export const loginValidators = [
  body('email')
    .isString()
    .withMessage('A valid email is required.')
    .bail()
    .trim()
    .isEmail()
    .withMessage('A valid email is required.')
    .normalizeEmail(),
  body('password')
    .isString()
    .withMessage('Password is required.')
    .bail()
    .notEmpty()
    .withMessage('Password is required.')
    .bail()
    .custom((password) => Buffer.byteLength(password, 'utf8') <= 72)
    .withMessage('Password must be no more than 72 bytes.'),
];

export const validateAuthRequest = (req, res, next) => {
  const result = validationResult(req);

  if (!result.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed.',
      errors: result.array().map(({ path, msg }) => ({ field: path, message: msg })),
    });
  }

  return next();
};
