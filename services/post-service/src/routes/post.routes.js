const express = require('express');
const router = express.Router();
const postController = require('../controllers/post.controller');
const { authenticate, optionalAuthenticate } = require('../middleware/auth.middleware');
const { validateCreatePost, validateUpdatePost, validateQuery } = require('../middleware/validation.middleware');
const { handleUpload } = require('../middleware/upload.middleware');

// Public routes (with optional auth to identify user for draft filtering)
router.get('/', optionalAuthenticate, validateQuery, postController.getPosts);
router.get('/:id', optionalAuthenticate, postController.getPostById);

// Protected routes
router.post('/', authenticate, handleUpload, validateCreatePost, postController.createPost);
router.put('/:id', authenticate, handleUpload, validateUpdatePost, postController.updatePost);
router.delete('/:id', authenticate, postController.deletePost);

// ✅ LIKE / UNLIKE ROUTES
router.post('/:id/like', authenticate, postController.likePost);
router.post('/:id/unlike', authenticate, postController.unlikePost);

module.exports = router;
