const { validationResult, body } = require('express-validator');
const AppError = require('../utils/AppError');

/**
 * Reusable Express-Validator middleware
 * Evaluates validation chains and forwards formatted errors to central errorHandler
 */
const validate = (validations) => {
  return async (req, res, next) => {
    for (const validation of validations) {
      const result = await validation.run(req);
      if (result.errors.length) break;
    }

    const errors = validationResult(req);
    if (errors.isEmpty()) {
      return next();
    }

    const errorMessages = errors.array().map((err) => err.msg);
    const combinedMessage = errorMessages.join(', ');

    return next(new AppError(combinedMessage, 400, 'VALIDATION_ERROR'));
  };
};

/**
 * Validation rules for user registration
 */
const validateRegister = validate([
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Full name is required')
    .isLength({ max: 100 })
    .withMessage('Name cannot exceed 100 characters'),

  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email address is required')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),

  body('password')
    .notEmpty()
    .withMessage('Password is required')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long'),

  body('role')
    .trim()
    .notEmpty()
    .withMessage('Role is required')
    .isIn(['Student', 'NGO'])
    .withMessage('Public registration only allows Student or NGO roles'),

  // Conditional validations for Student
  body('universityName')
    .if(body('role').equals('Student'))
    .trim()
    .notEmpty()
    .withMessage('University name is required for Student registration'),

  body('registrationNumber')
    .if(body('role').equals('Student'))
    .trim()
    .notEmpty()
    .withMessage('Student registration number is required'),

  body('department')
    .if(body('role').equals('Student'))
    .trim()
    .notEmpty()
    .withMessage('Department is required for Student registration'),

  body('city')
    .if(body('role').equals('Student'))
    .trim()
    .notEmpty()
    .withMessage('City is required for Student registration'),

  // Conditional validations for NGO
  body('organizationName')
    .if(body('role').equals('NGO'))
    .trim()
    .notEmpty()
    .withMessage('Organization name is required for NGO registration'),

  body('registrationNumber')
    .if(body('role').equals('NGO'))
    .trim()
    .notEmpty()
    .withMessage('Official NGO registration number is required'),

  body('city')
    .if(body('role').equals('NGO'))
    .trim()
    .notEmpty()
    .withMessage('City is required for NGO registration'),

  body('contactEmail')
    .if(body('role').equals('NGO'))
    .trim()
    .notEmpty()
    .withMessage('Official contact email is required for NGO registration')
    .isEmail()
    .withMessage('Please provide a valid official contact email address')
    .normalizeEmail(),
]);

/**
 * Validation rules for user login
 */
const validateLogin = validate([
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email address is required')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),

  body('password')
    .notEmpty()
    .withMessage('Password is required'),
]);

module.exports = {
  validate,
  validateRegister,
  validateLogin,
};

