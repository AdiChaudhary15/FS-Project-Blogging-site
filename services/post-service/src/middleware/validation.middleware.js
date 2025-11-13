const Joi = require('joi');
const logger = require('../utils/logger');

// Validation schemas
const createPostSchema = Joi.object({
  title: Joi.string().trim().min(1).max(200).required(),
  content: Joi.string().min(1).max(10000).required(),
  tags: Joi.array().items(Joi.string().trim().max(50)).max(10).optional(),
  status: Joi.string().valid('draft', 'published').optional(),
  excerpt: Joi.string().max(500).optional()
});

const updatePostSchema = Joi.object({
  title: Joi.string().trim().min(1).max(200).optional(),
  content: Joi.string().min(1).max(10000).optional(),
  tags: Joi.array().items(Joi.string().trim().max(50)).max(10).optional(),
  status: Joi.string().valid('draft', 'published').optional(),
  excerpt: Joi.string().max(500).optional()
});

const querySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
  sort: Joi.string().valid('createdAt', 'updatedAt', 'views', 'likes').default('createdAt'),
  order: Joi.string().valid('asc', 'desc').default('desc'),
  authorId: Joi.string().optional(),
  status: Joi.string().valid('draft', 'published').optional(),
  tags: Joi.string().optional()
});

// Validation middleware
const validate = (schema) => {
  return (req, res, next) => {
    // Skip validation if this is a multipart/form-data request (file upload)
    // Multer handles the parsing, and we validate manually in the controller
    const contentType = req.headers['content-type'] || '';
    // Check if it's multipart/form-data OR if multer has already processed a file
    if (req.file || contentType.includes('multipart/form-data')) {
      return next();
    }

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

const validateCreatePost = validate(createPostSchema);
const validateUpdatePost = validate(updatePostSchema);

module.exports = {
  validateCreatePost,
  validateUpdatePost,
  validateQuery
};

