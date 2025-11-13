const Post = require('../models/Post.model');
const logger = require('../utils/logger');
const { verifyUser } = require('../middleware/auth.middleware');
const axios = require('axios');

// Get all posts with pagination and filtering
const getPosts = async (req, res, next) => {
  try {
    const { page, limit, sort, order, authorId, status, tags } = req.query;
    const userId = req.user?.userId; // Get authenticated user ID if available
    
    // Build query
    const query = { isActive: true };
    if (authorId) query.authorId = authorId;
    
    // ✅ DRAFT FILTERING: Only show drafts to their authors
    // If status is explicitly requested, use it
    if (status) {
      query.status = status;
      // If requesting drafts, ensure user is the author
      if (status === 'draft' && authorId && userId && authorId !== userId) {
        return res.status(403).json({
          error: 'Forbidden',
          message: 'You can only view your own drafts'
        });
      }
    } else {
      // If no status specified, exclude drafts unless user is viewing their own posts
      if (authorId && userId && authorId === userId) {
        // User viewing their own posts - show all (drafts and published)
        // Don't filter by status
      } else {
        // Public view or viewing someone else's posts - only show published
        query.status = 'published';
      }
    }
    
    if (tags) {
      const tagArray = tags.split(',').map(tag => tag.trim().toLowerCase());
      query.tags = { $in: tagArray };
    }

    // Calculate pagination
    const skip = (page - 1) * limit;
    const sortOrder = order === 'asc' ? 1 : -1;
    const sortObj = { [sort]: sortOrder };

    // Execute query
    const [posts, total] = await Promise.all([
      Post.find(query)
        .sort(sortObj)
        .skip(skip)
        .limit(limit)
        .lean(),
      Post.countDocuments(query)
    ]);

    // Get comment counts for each post
    const postsWithComments = await Promise.all(
      posts.map(async (post) => {
        try {
          const commentServiceUrl = process.env.COMMENT_SERVICE_URL || 'http://comment-service:3003';
          const commentsRes = await axios.get(`${commentServiceUrl}/api/v1/posts/${post._id}/comments`, {
            params: { page: 1, limit: 1 },
            timeout: 2000,
            headers: { 'X-Request-ID': req.requestId }
          }).catch(() => null);
          
          return {
            ...post,
            commentCount: commentsRes?.data?.pagination?.total || 0
          };
        } catch (error) {
          // If comment service is unavailable, default to 0
          return {
            ...post,
            commentCount: 0
          };
        }
      })
    );

    logger.info('Posts retrieved', {
      count: postsWithComments.length,
      total,
      page,
      requestId: req.requestId
    });

    res.json({
      posts: postsWithComments,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    logger.error('Get posts error', {
      error: error.message,
      requestId: req.requestId
    });
    next(error);
  }
};

// Get post by ID
const getPostById = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);
    const userId = req.user?.userId; // Get authenticated user ID if available

    if (!post || !post.isActive) {
      return res.status(404).json({
        error: 'Post not found'
      });
    }

    // ✅ DRAFT PROTECTION: Only author can view their own drafts
    if (post.status === 'draft') {
      if (!userId || post.authorId !== userId) {
        return res.status(403).json({
          error: 'Forbidden',
          message: 'This post is a draft and is only visible to its author'
        });
      }
    }

    // Increment views only when the viewer is NOT the author
    const isAuthor = userId && post.authorId === userId;
    if (!isAuthor && post.status === 'published') {
      post.views += 1;
      await post.save();
    }

    logger.info('Post retrieved', {
      postId: post._id,
      requestId: req.requestId
    });

    res.json({ post });
  } catch (error) {
    logger.error('Get post by ID error', {
      error: error.message,
      requestId: req.requestId
    });
    next(error);
  }
};

// Create new post
const createPost = async (req, res, next) => {
  try {
    let { title, content, tags, status, excerpt, image } = req.body;
    const { userId, username } = req.user;

    // Basic validation for required fields
    if (!title || !content) {
      return res.status(400).json({
        error: 'Validation failed',
        message: 'Title and content are required'
      });
    }

    // Parse tags if it's a JSON string (from FormData)
    if (tags) {
      if (typeof tags === 'string') {
        try {
          tags = JSON.parse(tags);
        } catch (e) {
          // If not JSON, treat as comma-separated string
          tags = tags.split(',').map(tag => tag.trim()).filter(Boolean);
        }
      }
    } else {
      tags = [];
    }

    // Verify user exists (optional check - skip if user-service unavailable)
    // We already have userId from JWT token verified by gateway
    const user = await verifyUser(userId, req.requestId);
    if (user === null) {
      // User verification failed (user-service might be down)
      // Log warning but continue - we trust the JWT token from gateway
      logger.warn('User verification failed, continuing with JWT token', {
        userId,
        requestId: req.requestId
      });
    }

    const post = new Post({
      title,
      content,
      authorId: userId,
      authorUsername: username,
      tags: tags || [],
      status: status || 'published',
      excerpt,
      image: image || null
    });

    await post.save();

    logger.info('Post created', {
      postId: post._id,
      authorId: userId,
      requestId: req.requestId
    });

    res.status(201).json({
      message: 'Post created successfully',
      post
    });
  } catch (error) {
    logger.error('Create post error', {
      error: error.message,
      requestId: req.requestId
    });
    next(error);
  }
};

// Update post
const updatePost = async (req, res, next) => {
  try {
    let { title, content, tags, status, excerpt, image } = req.body;
    const { userId, role } = req.user;

    // Parse tags if it's a JSON string (from FormData)
    if (tags && typeof tags === 'string') {
      try {
        tags = JSON.parse(tags);
      } catch (e) {
        // If not JSON, treat as comma-separated string
        tags = tags.split(',').map(tag => tag.trim()).filter(Boolean);
      }
    }

    const post = await Post.findById(req.params.id);

    if (!post || !post.isActive) {
      return res.status(404).json({
        error: 'Post not found'
      });
    }

    // Check authorization (only author or admin can update)
    if (post.authorId !== userId && role !== 'admin') {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'You can only update your own posts'
      });
    }

    // Update fields
    if (title !== undefined) post.title = title;
    if (content !== undefined) post.content = content;
    if (tags !== undefined) post.tags = tags;
    if (status !== undefined) post.status = status;
    if (excerpt !== undefined) post.excerpt = excerpt;
    if (image !== undefined) post.image = image;

    await post.save();

    logger.info('Post updated', {
      postId: post._id,
      requestId: req.requestId
    });

    res.json({
      message: 'Post updated successfully',
      post
    });
  } catch (error) {
    logger.error('Update post error', {
      error: error.message,
      requestId: req.requestId
    });
    next(error);
  }
};

// Delete post
const deletePost = async (req, res, next) => {
  try {
    const { userId, role } = req.user;

    const post = await Post.findById(req.params.id);

    if (!post || !post.isActive) {
      return res.status(404).json({
        error: 'Post not found'
      });
    }

    // Check authorization (only author or admin can delete)
    if (post.authorId !== userId && role !== 'admin') {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'You can only delete your own posts'
      });
    }

    // Soft delete
    post.isActive = false;
    await post.save();

    logger.info('Post deleted', {
      postId: post._id,
      requestId: req.requestId
    });

    res.json({
      message: 'Post deleted successfully'
    });
  } catch (error) {
    logger.error('Delete post error', {
      error: error.message,
      requestId: req.requestId
    });
    next(error);
  }
};

const likePost = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);
    const { userId } = req.user;

    if (!post || !post.isActive) {
      return res.status(404).json({ error: "Post not found" });
    }

    // Already liked?
    if (post.likedBy.includes(userId)) {
      return res.status(400).json({ error: "Already liked" });
    }

    post.likedBy.push(userId);
    await post.save();

    res.json({
      message: "Post liked successfully",
      likes: post.likedBy.length
    });
  } catch (error) {
    next(error);
  }
};

const unlikePost = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);
    const { userId } = req.user;

    if (!post || !post.isActive) {
      return res.status(404).json({ error: "Post not found" });
    }

    // Not liked yet?
    if (!post.likedBy.includes(userId)) {
      return res.status(400).json({ error: "You haven't liked this post" });
    }

    post.likedBy = post.likedBy.filter(id => id !== userId);
    await post.save();

    res.json({
      message: "Post unliked successfully",
      likes: post.likedBy.length
    });
  } catch (error) {
    next(error);
  }
};


module.exports = {
  getPosts,
  getPostById,
  createPost,
  updatePost,
  deletePost,
  likePost,
  unlikePost
};

