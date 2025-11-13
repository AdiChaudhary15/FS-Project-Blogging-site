const Joi = require('joi');
const logger = require('../utils/logger');

// Validation schemas
const registerSchema = Joi.object({
  username: Joi.string().alphanum().min(3).max(30).required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(6).required(),
  fullName: Joi.string().max(100).optional(),
  bio: Joi.string().max(500).optional()
});

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required()
});

const updateProfileSchema = Joi.object({
  fullName: Joi.string().max(100).optional(),
  bio: Joi.string().max(500).optional(),
  avatar: Joi.string().uri().optional().allow('')
});

// Validation middleware
const validate = (schema) => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true
    });

    if (error) {
      const errors = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message
      }));

      logger.warn('Validation error', {
        errors,
        requestId: req.requestId
      });

      return res.status(400).json({
        error: 'Validation failed',
        details: errors
      });
    }

    req.body = value;
    next();
  };
};

const validateRegister = validate(registerSchema);
const validateLogin = validate(loginSchema);
const validateUpdateProfile = validate(updateProfileSchema);

module.exports = {
  validateRegister,
  validateLogin,
  validateUpdateProfile
};

