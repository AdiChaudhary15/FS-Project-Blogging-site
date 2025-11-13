const axios = require('axios');

const API_URL = 'http://localhost:3000/api/v1';
let token = '';

async function test() {
  try {
    // Register
    console.log('1. Registering user...');
    const timestamp = Date.now();
    const registerResponse = await axios.post(`${API_URL}/users/register`, {
      username: `testuser${timestamp}`,
      email: `test${timestamp}@example.com`,
      password: 'test123',
      fullName: 'Test User'
    });
    token = registerResponse.data.token;
    console.log('✓ Registered, token:', token.substring(0, 50) + '...');

    // Try creating post WITHOUT image (JSON)
    console.log('\n2. Creating post WITHOUT image (JSON)...');
    try {
      const postResponse = await axios.post(`${API_URL}/posts`, {
        title: 'Test Post',
        content: 'Test content',
        tags: ['test'],
        status: 'published'
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      console.log('✓ Post created:', postResponse.data.post._id);
    } catch (err) {
      console.log('✗ Error:', err.response?.status, err.response?.data);
    }

    // Try creating post WITH image (FormData)
    console.log('\n3. Creating post WITH image (FormData)...');
    const FormData = require('form-data');
    const fs = require('fs');
    const path = require('path');
    
    // Create test image
    const pngBase64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
    const imageBuffer = Buffer.from(pngBase64, 'base64');
    const imagePath = path.join(__dirname, 'test-img.png');
    fs.writeFileSync(imagePath, imageBuffer);
    
    const formData = new FormData();
    formData.append('title', 'Test Post With Image');
    formData.append('content', 'Test content with image');
    formData.append('tags', JSON.stringify(['test', 'image']));
    formData.append('status', 'published');
    formData.append('image', fs.createReadStream(imagePath));

    try {
      const postResponse = await axios.post(`${API_URL}/posts`, formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          ...formData.getHeaders()
        }
      });
      console.log('✓ Post with image created:', postResponse.data.post._id);
      console.log('  Image:', postResponse.data.post.image);
    } catch (err) {
      console.log('✗ Error:', err.response?.status);
      console.log('  Response:', JSON.stringify(err.response?.data, null, 2));
    }

    // Cleanup
    try {
      fs.unlinkSync(imagePath);
    } catch (e) {}
  } catch (error) {
    console.error('Error:', error.response?.data || error.message);
  }
}

test();

