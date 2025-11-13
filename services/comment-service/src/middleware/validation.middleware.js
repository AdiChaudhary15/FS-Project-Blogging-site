const Joi = require('joi');
const logger = require('../utils/logger');

// Validation schemas
const createCommentSchema = Joi.object({
  content: Joi.string().trim().min(1).max(1000).required(),
  parentCommentId: Joi.string().optional().allow(null)
});

const updateCommentSchema = Joi.object({
  content: Joi.string().trim().min(1).max(1000).required()
});

const querySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  sort: Joi.string().valid('createdAt', 'updatedAt', 'likes').default('createdAt'),
  order: Joi.string().valid('asc', 'desc').default('desc')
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

// Query validation middleware
const validateQuery = (req, res, next) => {
  const { error, value } = querySchema.validate(req.query, {
    abortEarly: false,
    stripUnknown: true
  });

  if (error) {
    const errors = error.details.map(detail => ({
      field: detail.path.join('.'),
      message: detail.message
    }));

    return res.status(400).json({
      error: 'Query validation failed',
      details: errors
    });
  }

  req.query = value;
  next();
};

const validateCreateComment = validate(createCommentSchema);
const validateUpdateComment = validate(updateCommentSchema);

module.exports = {
  validateCreateComment,
  validateUpdateComment,
  validateQuery
};

