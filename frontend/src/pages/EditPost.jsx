import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import api from '../utils/api';
import './PostForm.css';

const EditPost = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    tags: '',
    status: 'published'
  });
  const [image, setImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [currentImage, setCurrentImage] = useState(null);
  const [error, setError] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['post', id],
    queryFn: async () => {
      const response = await api.get(`/posts/${id}`);
      return response.data;
    }
  });

  useEffect(() => {
    if (data?.post) {
      setFormData({
        title: data.post.title,
        content: data.post.content,
        tags: data.post.tags?.join(', ') || '',
        status: data.post.status
      });
      if (data.post.image) {
        setCurrentImage(data.post.image);
      }
    }
  }, [data]);

  const updateMutation = useMutation({
    mutationFn: async (postData) => {
      const response = await api.put(`/posts/${id}`, postData);
      return response.data;
    },
    onSuccess: () => {
      navigate(`/posts/${id}`);
    },
    onError: (err) => {
      setError(err.response?.data?.message || 'Failed to update post');
    }
  });

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (!file.type.match('image.*')) {
        setError('Please select an image file');
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        setError('Image size must be less than 5MB');
        return;
      }
      setImage(file);
      setError('');
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const tagsArray = formData.tags
      ? formData.tags.split(',').map(tag => tag.trim()).filter(Boolean)
      : [];

    const submitData = new FormData();
    submitData.append('title', formData.title);
    submitData.append('content', formData.content);
    submitData.append('status', formData.status);
    if (tagsArray.length > 0) {
      submitData.append('tags', JSON.stringify(tagsArray));
    }
    if (image) {
      submitData.append('image', image);
    } else if (!image && !currentImage) {
      // If removing image, send empty string
      submitData.append('image', '');
    }

    updateMutation.mutate(submitData);
  };

  if (isLoading) return <div className="loading">Loading post...</div>;

  return (
    <div className="post-form-container">
      <div className="post-form">
        <h2>Edit Post</h2>
        {error && <div className="error">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Title</label>
            <input
              type="text"
              name="title"
              value={formData.title}
              onChange={handleChange}
              required
              maxLength={200}
            />
          </div>
          <div className="form-group">
            <label>Content</label>
            <textarea
              name="content"
              value={formData.content}
              onChange={handleChange}
              required
              rows={15}
            />
          </div>
          <div className="form-group">
            <label>Featured Image (optional)</label>
            {currentImage && !imagePreview && (
              <div style={{ marginBottom: '10px' }}>
                <img
                  src={currentImage}
                  alt="Current"
                  style={{
                    maxWidth: '100%',
                    maxHeight: '300px',
                    borderRadius: '8px'
                  }}
                  onError={(e) => {
                    console.error('Image load error:', currentImage);
                    e.target.style.display = 'none';
                  }}
                />
              </div>
            )}
            <input
              type="file"
              accept="image/*"
              onChange={handleImageChange}
            />
            {imagePreview && (
              <div style={{ marginTop: '10px' }}>
                <img
                  src={imagePreview}
                  alt="Preview"
                  style={{
                    maxWidth: '100%',
                    maxHeight: '300px',
                    borderRadius: '8px',
                    marginTop: '10px'
                  }}
                />
                <button
                  type="button"
                  onClick={() => {
                    setImage(null);
                    setImagePreview(null);
                  }}
                  style={{
                    marginTop: '10px',
                    padding: '5px 10px',
                    backgroundColor: '#dc3545',
                    color: 'white',
                    border: 'none',
                    borderRadius: '4px',
                    cursor: 'pointer'
                  }}
                >
                  Remove New Image
                </button>
              </div>
            )}
          </div>
          <div className="form-group">
            <label>Tags (comma-separated)</label>
            <input
              type="text"
              name="tags"
              value={formData.tags}
              onChange={handleChange}
              placeholder="e.g., technology, programming, web"
            />
          </div>
          <div className="form-group">
            <label>Status</label>
            <select name="status" value={formData.status} onChange={handleChange}>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
            </select>
          </div>
          <div className="form-actions">
            <button
              type="submit"
              disabled={updateMutation.isLoading}
              className="submit-button"
            >
              {updateMutation.isLoading ? 'Updating...' : 'Update Post'}
            </button>
            <button
              type="button"
              onClick={() => navigate(`/posts/${id}`)}
              className="cancel-button"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditPost;

