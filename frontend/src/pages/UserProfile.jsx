import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import api from '../utils/api';
import './UserProfile.css';

const UserProfile = () => {
  const { userId } = useParams();

  // Fetch user profile
  const { data: userData, isLoading: userLoading, error: userError } = useQuery({
    queryKey: ['user', userId],
    queryFn: async () => {
      const response = await api.get(`/users/${userId}`);
      return response.data;
    },
    enabled: !!userId
  });

  // Fetch user's posts
  const { data: postsData, isLoading: postsLoading } = useQuery({
    queryKey: ['userPosts', userId],
    queryFn: async () => {
      const response = await api.get('/posts', {
        params: { authorId: userId, limit: 50, sort: 'createdAt', order: 'desc' }
      });
      return response.data;
    },
    enabled: !!userId
  });

  if (userLoading) return <div className="loading">Loading profile...</div>;
  if (userError) return <div className="error">User not found</div>;
  if (!userData?.user) return <div className="error">User not found</div>;

  const user = userData.user;
  const posts = postsData?.posts || [];

  return (
    <div className="user-profile">
      <div className="user-profile-header">
        <div className="header-content">
          {user.avatar && (
            <div className="avatar-container-header">
              <img 
                src={user.avatar} 
                alt={`${user.username}'s avatar`}
                className="user-avatar-header"
                onError={(e) => {
                  e.target.style.display = 'none';
                }}
              />
            </div>
          )}
          <div className="header-text">
            <h1>{user.fullName || user.username}</h1>
            <div className="user-meta">
              <span className="username">@{user.username}</span>
              {user.role === 'admin' && <span className="badge">Admin</span>}
            </div>
          </div>
        </div>
      </div>

      <div className="user-profile-content">
        {/* User Info Section */}
        <div className="user-info-section">
          <div className="user-info-card">
            {user.avatar && (
              <div className="avatar-container-card">
                <img 
                  src={user.avatar} 
                  alt={`${user.username}'s avatar`}
                  className="user-avatar-card"
                  onError={(e) => {
                    e.target.style.display = 'none';
                  }}
                />
              </div>
            )}
            <h2>About</h2>
            {user.bio ? (
              <p className="bio">{user.bio}</p>
            ) : (
              <p className="bio-placeholder">No bio yet.</p>
            )}
            <div className="user-stats">
              <div className="stat-item">
                <span className="stat-value">{posts.length}</span>
                <span className="stat-label">Posts</span>
              </div>
              <div className="stat-item">
                <span className="stat-value">
                  {new Date(user.createdAt).toLocaleDateString()}
                </span>
                <span className="stat-label">Joined</span>
              </div>
            </div>
          </div>
        </div>

        {/* User's Posts Section */}
        <div className="user-posts-section">
          <h2>{user.fullName || user.username}'s Posts ({posts.length})</h2>

          {postsLoading ? (
            <div className="loading">Loading posts...</div>
          ) : posts.length === 0 ? (
            <div className="no-posts">
              <p>This user hasn't created any posts yet.</p>
            </div>
          ) : (
            <div className="posts-list">
              {posts.map((post) => (
                <div key={post._id} className="post-card-user-profile">
                  {post.image && (
                    <div className="post-image-preview">
                      <img
                        src={post.image}
                        alt={post.title}
                        onError={(e) => {
                          e.target.style.display = 'none';
                        }}
                      />
                    </div>
                  )}
                  <div className="post-content">
                    <div className="post-title-row">
                      <Link to={`/posts/${post._id}`}>
                        <h3>{post.title}</h3>
                      </Link>
                      {post.status === 'draft' && (
                        <span className="draft-badge-small">DRAFT</span>
                      )}
                    </div>
                    <p className="post-excerpt">
                      {post.excerpt || post.content.substring(0, 150)}
                    </p>
                    <div className="post-meta">
                      <span>{new Date(post.createdAt).toLocaleDateString()}</span>
                      <span>{post.views} views</span>
                      <span>{post.likes} likes</span>
                      {post.tags?.length > 0 && (
                        <div className="post-tags">
                          {post.tags.slice(0, 3).map((tag, idx) => (
                            <span key={idx} className="tag">#{tag}</span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default UserProfile;

