import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../contexts/AuthContext';
import api from '../utils/api';
import './PostDetail.css';

const PostDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [commentContent, setCommentContent] = useState('');
  const [isImageModalOpen, setIsImageModalOpen] = useState(false);

  /* ✅ Fetch post */
  const { data: postData, isLoading: postLoading } = useQuery({
    queryKey: ['post', id],
    queryFn: async () => (await api.get(`/posts/${id}`)).data
  });

  /* ✅ Fetch comments */
  const { data: commentsData, isLoading: commentsLoading } = useQuery({
    queryKey: ['comments', id],
    queryFn: async () => (await api.get(`/posts/${id}/comments`)).data
  });

  /* ✅ Add Comment */
  const createCommentMutation = useMutation({
    mutationFn: async (content) =>
      (await api.post(`/posts/${id}/comments`, { content })).data,
    onSuccess: () => {
      queryClient.invalidateQueries(['comments', id]);
      setCommentContent('');
    }
  });

  /* ✅ Delete Comment */
  const deleteCommentMutation = useMutation({
    mutationFn: async ({ postId, commentId }) =>
      (await api.delete(`/posts/${postId}/comments/${commentId}`)).data,
    onSuccess: () => {
      queryClient.invalidateQueries(['comments', id]);
    }
  });

  const handleCommentDelete = (commentId) => {
    if (window.confirm('Are you sure you want to delete this comment?')) {
      deleteCommentMutation.mutate({ postId: id, commentId });
    }
  };

  // Debug: Log image info (must be before any early returns)
  useEffect(() => {
    if (postData?.post?.image) {
      console.log('Post image field:', postData.post.image);
      console.log('Image type:', typeof postData.post.image);
    }
  }, [postData?.post?.image]);

  // Close modal on ESC key
  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape' && isImageModalOpen) {
        setIsImageModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [isImageModalOpen]);

  if (postLoading) return <div className="loading">Loading post...</div>;
  if (!postData?.post) return <div className="error">Post not found</div>;

  const { post } = postData;
  const { comments = [] } = commentsData || {};

  const canEdit = user && ((user._id || user.userId) === post.authorId || user.role === 'admin');
  
  return (
    <div className="post-detail">
      <div className="post-header">
        <div className="post-title-section">
          <h1>{post.title}</h1>
          {post.status === 'draft' && (
            <span className="draft-badge-large">DRAFT</span>
          )}
        </div>

        {canEdit && (
          <div className="post-actions">
            <Link to={`/posts/${id}/edit`} className="edit-button">Edit</Link>
          </div>
        )}
      </div>

      <div className="post-meta">
        <span>By <Link to={`/users/${post.authorId}`} className="author-link">{post.authorUsername}</Link></span>
        <span>{new Date(post.createdAt).toLocaleDateString()}</span>
        <span>{post.views} views</span>
        <span>{post.likes} likes</span>
      </div>

      {post.tags?.length > 0 && (
        <div className="post-tags">
          {post.tags.map((tag, idx) => (
            <span key={idx} className="tag">#{tag}</span>
          ))}
        </div>
      )}

      {post.image && (
        <div className="post-image" style={{ marginBottom: '20px' }}>
          <img
            src={post.image}
            alt={post.title}
            style={{
              width: '100%',
              maxHeight: '500px',
              objectFit: 'cover',
              borderRadius: '8px',
              border: '2px solid #ddd',
              cursor: 'pointer',
              transition: 'opacity 0.2s'
            }}
            onClick={() => setIsImageModalOpen(true)}
            onLoad={() => {
              console.log('✅ Image loaded successfully:', post.image);
            }}
            onError={(e) => {
              console.error('❌ Image load error:', post.image);
              console.error('Attempted URL:', e.target.src);
              console.error('Current location:', window.location.href);
              e.target.style.display = 'none';
            }}
            onMouseEnter={(e) => {
              e.target.style.opacity = '0.9';
            }}
            onMouseLeave={(e) => {
              e.target.style.opacity = '1';
            }}
          />
        </div>
      )}

      {/* Image Modal/Lightbox */}
      {isImageModalOpen && post.image && (
        <div 
          className="image-modal-overlay"
          onClick={() => setIsImageModalOpen(false)}
        >
          <div className="image-modal-content" onClick={(e) => e.stopPropagation()}>
            <button 
              className="image-modal-close"
              onClick={() => setIsImageModalOpen(false)}
              aria-label="Close image"
            >
              ×
            </button>
            <img
              src={post.image}
              alt={post.title}
              className="image-modal-image"
            />
          </div>
        </div>
      )}

      <div className="post-content">{post.content}</div>

      {/* ✅ COMMENTS SECTION */}
      <div className="comments-section">
        <h2>Comments ({comments.length})</h2>

        {user ? (
          <form onSubmit={(e) => { e.preventDefault(); createCommentMutation.mutate(commentContent); }} className="comment-form">
            <textarea
              value={commentContent}
              onChange={(e) => setCommentContent(e.target.value)}
              placeholder="Write a comment..."
              rows={4}
              required
            />
            <button type="submit" className="comment-submit">
              Post Comment
            </button>
          </form>
        ) : (
          <p className="login-prompt">
            <Link to="/login">Login</Link> to post a comment
          </p>
        )}

        {commentsLoading ? (
          <div className="loading">Loading comments...</div>
        ) : (
          <div className="comments-list">
            {comments.length === 0 ? (
              <p className="no-comments">No comments yet. Be the first to comment!</p>
            ) : (
              comments.map((comment) => {
                const canDelete =
                  user &&
                  ((user._id || user.userId) === comment.authorId || user.role === 'admin');
              
                return (
                  <div key={comment._id} className="comment">
                    <div className="comment-header">
                      <div>
                        <strong>{comment.authorUsername}</strong>
                        <span>{new Date(comment.createdAt).toLocaleDateString()}</span>
                      </div>
              
                      {canDelete && (
                        <button
                          className="delete-comment-btn"
                          onClick={() => handleCommentDelete(comment._id)}
                        >
                          🗑 Delete
                        </button>
                      )}
                    </div>
              
                    <div className="comment-content">{comment.content}</div>
                  </div>
                );
              })                             
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default PostDetail;
