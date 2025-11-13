const Comment = require('../models/Comment.model');
const logger = require('../utils/logger');
const { createHttpClient, retryWithBackoff } = require('../utils/httpClient');

const postServiceClient = createHttpClient(
  process.env.POST_SERVICE_URL || 'http://localhost:3002',
  'post-service'
);

// ✅ Verify post exists
const verifyPost = async (postId, requestId) => {
  try {
    const response = await retryWithBackoff(
      () => postServiceClient.get(`/api/v1/posts/${postId}`, {
        headers: { 'X-Request-ID': requestId }
      }),
      3,
      1000
    );
    return response.data.post;
  } catch (error) {
    logger.error('Post verification failed', {
      postId,
      error: error.message,
      requestId
    });
    return null;
  }
};

// ✅ Get comments by post ID
const getCommentsByPost = async (req, res, next) => {
  try {
    const { postId } = req.params;
    const { page, limit, sort, order } = req.query;

    const post = await verifyPost(postId, req.requestId);
    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }

    const query = { postId, isActive: true, parentCommentId: null };
    const skip = (page - 1) * limit;
    const sortOrder = order === 'asc' ? 1 : -1;
    const sortObj = { [sort]: sortOrder };

    const [comments, total] = await Promise.all([
      Comment.find(query).sort(sortObj).skip(skip).limit(limit).lean(),
      Comment.countDocuments(query)
    ]);

    // ✅ Include replies + ensure authorId included always
    const commentsWithReplies = await Promise.all(
      comments.map(async (comment) => {
        const replies = await Comment.find({
          parentCommentId: comment._id.toString(),
          isActive: true
        })
        .sort({ createdAt: 1 })
        .lean()
        .limit(5);

        return {
          ...comment,
          authorId: comment.authorId, // ✅ ensure returned
          replies: replies.map(r => ({ ...r, authorId: r.authorId })),
          replyCount: await Comment.countDocuments({
            parentCommentId: comment._id.toString(),
            isActive: true
          })
        };
      })
    );

    res.json({
      comments: commentsWithReplies,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });

  } catch (error) {
    logger.error('Get comments error', { error: error.message });
    next(error);
  }
};

// ✅ Create a comment
const createComment = async (req, res, next) => {
  try {
    const { postId } = req.params;
    const { content, parentCommentId } = req.body;
    const { userId, username } = req.user;

    const post = await verifyPost(postId, req.requestId);
    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }

    if (parentCommentId) {
      const parentComment = await Comment.findById(parentCommentId);
      if (!parentComment || parentComment.postId !== postId) {
        return res.status(404).json({ error: 'Parent comment not found' });
      }
    }

    const comment = new Comment({
      postId,
      content,
      authorId: userId,
      authorUsername: username,
      parentCommentId: parentCommentId || null
    });

    await comment.save();

    res.status(201).json({
      message: 'Comment created successfully',
      comment
    });

  } catch (error) {
    logger.error('Create comment error', { error: error.message });
    next(error);
  }
};

// ✅ Update comment
const updateComment = async (req, res, next) => {
  try {
    const { postId, id } = req.params;
    const { content } = req.body;
    const { userId, role } = req.user;

    const comment = await Comment.findById(id);

    if (!comment || !comment.isActive || comment.postId !== postId) {
      return res.status(404).json({ error: 'Comment not found' });
    }

    if (comment.authorId !== userId && role !== 'admin') {
      return res.status(403).json({ error: 'Forbidden' });
    }

    comment.content = content;
    await comment.save();

    res.json({ message: 'Comment updated successfully', comment });

  } catch (error) {
    logger.error('Update comment error', { error: error.message });
    next(error);
  }
};

// ✅ Delete comment
const deleteComment = async (req, res, next) => {
  try {
    const { postId, id } = req.params;
    const { userId, role } = req.user;

    const comment = await Comment.findById(id);

    if (!comment || !comment.isActive || comment.postId !== postId) {
      return res.status(404).json({ error: 'Comment not found' });
    }

    if (comment.authorId !== userId && role !== 'admin') {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'You can only delete your own comments'
      });
    }

    comment.isActive = false;
    await comment.save();

    res.json({ message: 'Comment deleted successfully' });

  } catch (error) {
    logger.error('Delete comment error', { error: error.message });
    next(error);
  }
};

module.exports = {
  getCommentsByPost,
  createComment,
  updateComment,
  deleteComment
};
