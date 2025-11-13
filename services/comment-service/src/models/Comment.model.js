const mongoose = require('mongoose');

const commentSchema = new mongoose.Schema({
  postId: {
    type: String,
    required: true,
    index: true
  },
  content: {
    type: String,
    required: true,
    trim: true,
    maxlength: 1000
  },
  authorId: {
    type: String,
    required: true,
    index: true
  },
  authorUsername: {
    type: String,
    required: true
  },
  parentCommentId: {
    type: String,
    default: null,
    index: true
  },
  likes: {
    type: Number,
    default: 0
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true,
  toJSON: {
    transform: function(doc, ret) {
      delete ret.__v;
      return ret;
    }
  }
});

// Indexes for faster queries
commentSchema.index({ postId: 1, createdAt: -1 });
commentSchema.index({ authorId: 1, createdAt: -1 });
commentSchema.index({ parentCommentId: 1 });
commentSchema.index({ postId: 1, parentCommentId: 1 });

const Comment = mongoose.model('Comment', commentSchema);

module.exports = Comment;

