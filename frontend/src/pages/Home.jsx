import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import api from '../utils/api';
import './Home.css';

const Home = () => {
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState('createdAt');
  const [order, setOrder] = useState('desc');

  const queryClient = useQueryClient();

  // ✅ FETCH POSTS
  const { data, isLoading, error, refetch, isRefetching } = useQuery({
    queryKey: ['posts', page, sort, order],
    queryFn: async () => {
      const response = await api.get('/posts', {
        params: { page, limit: 10, sort, order }
      });
      return response.data;
    }
  });

  // ✅ LIKE POST MUTATION
  const likeMutation = useMutation({
    mutationFn: async (postId) => {
      const res = await api.post(`/posts/${postId}/like`);
      return { postId, likes: res.data.likes };
    },
    onSuccess: ({ postId, likes }) => {
      queryClient.setQueryData(['posts', page, sort, order], (oldData) => {
        if (!oldData) return oldData;

        return {
          ...oldData,
          posts: oldData.posts.map((p) =>
            p._id === postId ? { ...p, likes } : p
          )
        };
      });
    }
  });

  // ✅ UNLIKE POST MUTATION
  const unlikeMutation = useMutation({
    mutationFn: async (postId) => {
      const res = await api.post(`/posts/${postId}/unlike`);
      return { postId, likes: res.data.likes };
    },
    onSuccess: ({ postId, likes }) => {
      queryClient.setQueryData(['posts', page, sort, order], (oldData) => {
        if (!oldData) return oldData;

        return {
          ...oldData,
          posts: oldData.posts.map((p) =>
            p._id === postId ? { ...p, likes } : p
          )
        };
      });
    }
  });

  if (isLoading) return <div className="loading">Loading posts...</div>;
  if (error) return <div className="error">Error loading posts: {error.message}</div>;

  const { posts, pagination } = data || { posts: [], pagination: {} };

  return (
    <div className="home">
      <div className="home-header">
        <div className="header-title-section">
          <h1>Latest Posts</h1>
          <button 
            className="refresh-button" 
            onClick={() => refetch()}
            disabled={isRefetching}
            title="Refresh posts"
          >
            {isRefetching ? (
              <span className="refresh-icon spinning">⟳</span>
            ) : (
              <span className="refresh-icon">⟳</span>
            )}
          </button>
        </div>
        <div className="sort-controls">
          <select value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="createdAt">Date</option>
            <option value="views">Views</option>
            <option value="likes">Likes</option>
          </select>
          <select value={order} onChange={(e) => setOrder(e.target.value)}>
            <option value="desc">Descending</option>
            <option value="asc">Ascending</option>
          </select>
        </div>
      </div>

      <div className="posts-list">
        {posts.length === 0 ? (
          <div className="no-posts">No posts found. Be the first to create one!</div>
        ) : (
          posts.map((post) => (
            <div key={post._id} className="post-card">
              <div className="post-card-left">
                <Link to={`/posts/${post._id}`} className="post-title-link">
                  <h2 className="post-title-stacked">
                    {post.title.split(' ').map((word, idx) => (
                      <span key={idx} className="title-word">{word}</span>
                    ))}
                  </h2>
                </Link>
                {post.status === 'draft' && (
                  <span className="draft-badge">DRAFT</span>
                )}
                <div className="post-author">
                  BY: <Link to={`/users/${post.authorId}`} className="author-link">{post.authorUsername.toUpperCase()}</Link>
                </div>
              </div>
              
              <div className="post-card-right">
                {post.image && (
                  <div className="post-image-container">
                    <img
                      src={post.image}
                      alt={post.title}
                      onError={(e) => {
                        e.target.style.display = 'none';
                      }}
                    />
                  </div>
                )}
                <p className="post-excerpt">
                  {post.excerpt || post.content.substring(0, 300)}...
                </p>
                <div className="post-metrics">
                  <span className="metric-item">
                    <span className="metric-label">VIEWS</span>
                    <span className="metric-value">{post.views}</span>
                  </span>
                  <span className="metric-separator">|</span>
                  <span className="metric-item">
                    <span className="metric-label">COMMENTS</span>
                    <span className="metric-value">{post.commentCount || 0}</span>
                  </span>
                  <span className="metric-separator">|</span>
                  <span className="metric-item">
                    <span className="metric-label">LIKES</span>
                    <span className="metric-value">{post.likes}</span>
                  </span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {pagination && pagination.pages > 1 && (
        <div className="pagination">
          <button disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
          <span>Page {pagination.page} of {pagination.pages}</span>
          <button disabled={page === pagination.pages} onClick={() => setPage(page + 1)}>Next</button>
        </div>
      )}
    </div>
  );
};

export default Home;
