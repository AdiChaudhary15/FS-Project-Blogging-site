const express = require('express');
const router = express.Router();
const commentController = require('../controllers/comment.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { validateCreateComment, validateUpdateComment, validateQuery } = require('../middleware/validation.middleware');

// Public routes
router.get('/:postId/comments', validateQuery, commentController.getCommentsByPost);

// Protected routes
router.post('/:postId/comments', authenticate, validateCreateComment, commentController.createComment);
router.put('/:postId/comments/:id', authenticate, validateUpdateComment, commentController.updateComment);
router.delete('/:postId/comments/:id', authenticate, commentController.deleteComment);

module.exports = router;

