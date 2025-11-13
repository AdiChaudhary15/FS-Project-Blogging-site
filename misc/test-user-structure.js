const axios = require('axios');

const API_URL = 'http://localhost:3000/api/v1';
let token = '';

async function test() {
  try {
    // Register
    const timestamp = Date.now();
    const registerRes = await axios.post(`${API_URL}/users/register`, {
      username: `testuser${timestamp}`,
      email: `testuser${timestamp}@example.com`,
      password: 'test123',
      fullName: 'Test User'
    });
    token = registerRes.data.token;
    
    console.log('Registration response user object:');
    console.log(JSON.stringify(registerRes.data.user, null, 2));
    console.log('\nUser fields:');
    console.log('  _id:', registerRes.data.user._id);
    console.log('  userId:', registerRes.data.user.userId);
    console.log('  id:', registerRes.data.user.id);
    
    // Get profile
    const profileRes = await axios.get(`${API_URL}/users/profile`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    
    console.log('\n\nProfile response user object:');
    console.log(JSON.stringify(profileRes.data.user, null, 2));
    console.log('\nUser fields:');
    console.log('  _id:', profileRes.data.user._id);
    console.log('  userId:', profileRes.data.user.userId);
    console.log('  id:', profileRes.data.user.id);
    
    // Create a comment
    const postRes = await axios.post(`${API_URL}/posts`, {
      title: 'Test Post',
      content: 'Test content',
      status: 'published'
    }, {
      headers: { Authorization: `Bearer ${token}` }
    });
    
    const commentRes = await axios.post(`${API_URL}/posts/${postRes.data.post._id}/comments`, {
      content: 'Test comment'
    }, {
      headers: { Authorization: `Bearer ${token}` }
    });
    
    console.log('\n\nComment object:');
    console.log(JSON.stringify(commentRes.data.comment, null, 2));
    console.log('\nComment authorId:', commentRes.data.comment.authorId);
    console.log('User _id:', profileRes.data.user._id);
    console.log('Match:', commentRes.data.comment.authorId === profileRes.data.user._id);
    
  } catch (error) {
    console.error('Error:', error.response?.data || error.message);
  }
}

test();

