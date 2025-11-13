import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import api from '../utils/api';
import './Profile.css';

const Profile = () => {
  const { user, fetchProfile } = useAuth();
  const queryClient = useQueryClient();

  const [formData, setFormData] = useState({
    fullName: '',
    bio: '',
    avatar: ''
  });

  const [message, setMessage] = useState('');

  /* ✅ Fetch Profile Data */
  const { data: profileData } = useQuery({
    queryKey: ['profile', user?._id || user?.userId],
    queryFn: async () => {
      const response = await api.get('/users/profile');
      return response.data;
    },
    enabled: !!user
  });

  /* ✅ Load profile into form */
  useEffect(() => {
    if (profileData?.user) {
      setFormData({
        fullName: profileData.user.fullName || '',
        bio: profileData.user.bio || '',
        avatar: profileData.user.avatar || ''
      });
    }
  }, [profileData]);

  /* ✅ Profile Update Mutation */
  const updateMutation = useMutation({
    mutationFn: async (data) => api.put('/users/profile', data),
    onSuccess: () => {
      setMessage('Profile updated successfully!');
      fetchProfile();
      queryClient.invalidateQueries(['profile', user?._id || user?.userId]);
      setTimeout(() => setMessage(''), 3000);
    },
    onError: (err) => {
      setMessage(err.response?.data?.message || 'Failed to update profile');
      setTimeout(() => setMessage(''), 3000);
    }
  });

  /* ✅ Fetch ONLY this user’s posts */
  const profile = profileData?.user || user;

  const { data: userPosts, isLoading: postsLoading } = useQuery({
    queryKey: ['userPosts', profile?._id],
    queryFn: async () => {
      const res = await api.get('/posts', {
        params: { authorId: profile._id, limit: 50 }   // ✅ FIXED HERE
      });
      return res.data.posts;
    },
    enabled: !!profile?._id
  });

  /* ✅ Delete post */
  const deleteMutation = useMutation({
    mutationFn: async (id) => api.delete(`/posts/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries(['userPosts']);
    }
  });

  const handleDelete = (postId) => {
    if (window.confirm('Are you sure you want to delete this post?')) {
      deleteMutation.mutate(postId);
    }
  };

  if (!user) return <div className="loading">Loading profile...</div>;

  return (
    <div className="profile">
      <h1>Profile</h1>

      {message && (
        <div className={message.includes('success') ? 'success' : 'error'}>
          {message}
        </div>
      )}

      <div className="profile-content">
        {/* ✅ USER INFO */}
        <div className="profile-info">
          <h2>User Information</h2>
          {profile.avatar && (
            <div className="avatar-container">
              <img 
                src={profile.avatar} 
                alt={`${profile.username}'s avatar`}
                className="user-avatar"
                onError={(e) => {
                  e.target.style.display = 'none';
                }}
              />
            </div>
          )}
          <div className="info-item"><strong>Username:</strong> {profile.username}</div>
          <div className="info-item"><strong>Email:</strong> {profile.email}</div>
          <div className="info-item"><strong>Role:</strong> {profile.role}</div>
        </div>

        {/* ✅ EDIT PROFILE FORM */}
        <div className="profile-form">
          <h2>Edit Profile</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              updateMutation.mutate(formData);
            }}
          >
            <div className="form-group">
              <label>Full Name</label>
              <input
                name="fullName"
                value={formData.fullName}
                onChange={(e) =>
                  setFormData({ ...formData, fullName: e.target.value })
                }
              />
            </div>

            <div className="form-group">
              <label>Bio</label>
              <textarea
                name="bio"
                rows={5}
                value={formData.bio}
                onChange={(e) =>
                  setFormData({ ...formData, bio: e.target.value })
                }
              />
            </div>

            <div className="form-group">
              <label>Avatar URL</label>
              <input
                name="avatar"
                value={formData.avatar}
                onChange={(e) =>
                  setFormData({ ...formData, avatar: e.target.value })
                }
              />
            </div>

            <button
              type="submit"
              className="submit-button"
              disabled={updateMutation.isLoading}
            >
              {updateMutation.isLoading ? 'Updating...' : 'Update Profile'}
            </button>
          </form>
        </div>
      </div>

      {/* ✅ USER POSTS SECTION */}
      <div className="user-posts-section">
        <h2>Your Posts</h2>

        {postsLoading ? (
          <div className="loading">Loading your posts...</div>
        ) : userPosts?.length === 0 ? (
          <div className="no-posts">You haven't created any posts yet.</div>
        ) : (
          <div className="user-posts-list">
            {userPosts.map((post) => (
              <div className="user-post-item" key={post._id}>
                <div className="post-info">
                  <div className="post-title-row">
                    <Link to={`/posts/${post._id}`} className="post-title-link">
                      <strong>{post.title}</strong>
                    </Link>
                    {post.status === 'draft' && (
                      <span className="draft-badge-small">DRAFT</span>
                    )}
                  </div>
                  <div className="small-meta">
                    {new Date(post.createdAt).toLocaleDateString()} •{' '}
                    {post.views} views • {post.likes} likes
                  </div>
                </div>

                <button
                  className="delete-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDelete(post._id);
                  }}
                  disabled={deleteMutation.isLoading}
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Profile;
