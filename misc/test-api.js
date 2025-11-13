const axios = require('axios');

const API_URL = 'http://localhost:3000/api/v1';

async function testAPI() {
  try {
    console.log('=== Testing Blogging API ===\n');

    // Step 1: Register a new user
    console.log('Step 1: Registering a new user...');
    const timestamp = Date.now();
    const registerResponse = await axios.post(`${API_URL}/users/register`, {
      username: `testuser${timestamp}`,
      email: `test${timestamp}@example.com`,
      password: 'test123',
      fullName: 'Test User'
    });

    console.log('✓ User registered successfully');
    console.log('Response:', JSON.stringify(registerResponse.data, null, 2));
    const token = registerResponse.data.token;
    console.log(`Token: ${token.substring(0, 50)}...\n`);

    // Step 2: Get user profile
    console.log('Step 2: Getting user profile...');
    const profileResponse = await axios.get(`${API_URL}/users/profile`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    console.log('✓ Profile retrieved');
    console.log('User:', JSON.stringify(profileResponse.data.user, null, 2));
    const userId = profileResponse.data.user._id;
    console.log(`User ID: ${userId}\n`);

    // Step 3: Create a post
    console.log('Step 3: Creating a new post...');
    const postResponse = await axios.post(`${API_URL}/posts`, {
      title: 'Test Post from API',
      content: 'This is a test post created using curl/axios to verify the API is working correctly. The post contains multiple sentences to test the content handling.',
      tags: ['test', 'api', 'verification'],
      status: 'published'
    }, {
      headers: { Authorization: `Bearer ${token}` }
    });

    console.log('✓ Post created successfully');
    console.log('Response:', JSON.stringify(postResponse.data, null, 2));
    const postId = postResponse.data.post._id;
    console.log(`Post ID: ${postId}\n`);

    // Step 4: Get the created post
    console.log('Step 4: Retrieving the created post...');
    const getPostResponse = await axios.get(`${API_URL}/posts/${postId}`);
    console.log('✓ Post retrieved');
    console.log('Post:', JSON.stringify(getPostResponse.data, null, 2));
    console.log('');

    // Step 5: Get all posts
    console.log('Step 5: Getting all posts...');
    const allPostsResponse = await axios.get(`${API_URL}/posts?page=1&limit=5`);
    console.log('✓ Posts retrieved');
    console.log(`Total posts: ${allPostsResponse.data.pagination.total}`);
    console.log(`Posts in this page: ${allPostsResponse.data.posts.length}\n`);

    console.log('=== Test Complete ===');
    console.log('\nSummary:');
    console.log(`- User ID: ${userId}`);
    console.log(`- Post ID: ${postId}`);
    console.log(`- Token: ${token.substring(0, 30)}...`);
    console.log('\n✅ All tests passed!');

  } catch (error) {
    console.error('❌ Test failed!');
    if (error.response) {
      console.error('Status:', error.response.status);
      console.error('Error:', JSON.stringify(error.response.data, null, 2));
    } else {
      console.error('Error:', error.message);
    }
    process.exit(1);
  }
}

testAPI();

