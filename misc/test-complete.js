const axios = require('axios');

const API_URL = 'http://localhost:3000/api/v1';
let token = '';
let userId = '';
let postId = '';
let userEmail = '';
let userPassword = 'test123';

async function runTest(testName, testFn) {
  try {
    console.log(`\n[TEST] ${testName}`);
    await testFn();
    console.log(`✓ ${testName} - PASSED`);
  } catch (error) {
    console.log(`✗ ${testName} - FAILED`);
    if (error.response) {
      console.log(`  Status: ${error.response.status}`);
      console.log(`  Error: ${JSON.stringify(error.response.data, null, 2)}`);
    } else {
      console.log(`  Error: ${error.message}`);
    }
    throw error;
  }
}

async function testAll() {
  console.log('='.repeat(60));
  console.log('COMPREHENSIVE API TEST SUITE');
  console.log('='.repeat(60));

  // Test 1: Register User
  await runTest('1. Register User', async () => {
    const timestamp = Date.now();
    userEmail = `test${timestamp}@example.com`;
    const response = await axios.post(`${API_URL}/users/register`, {
      username: `testuser${timestamp}`,
      email: userEmail,
      password: userPassword,
      fullName: 'Test User'
    });
    token = response.data.token;
    userId = response.data.user._id;
    console.log(`  User ID: ${userId}`);
    console.log(`  Username: ${response.data.user.username}`);
    console.log(`  Email: ${userEmail}`);
  });

  // Test 2: Login
  await runTest('2. User Login', async () => {
    const response = await axios.post(`${API_URL}/users/login`, {
      email: userEmail,
      password: userPassword
    });
    console.log(`  Logged in as: ${response.data.user.username}`);
    // Update token from login
    token = response.data.token;
  });

  // Test 3: Get Profile
  await runTest('3. Get User Profile', async () => {
    const response = await axios.get(`${API_URL}/users/profile`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    console.log(`  Email: ${response.data.user.email}`);
    console.log(`  Role: ${response.data.user.role}`);
  });

  // Test 4: Create Post
  await runTest('4. Create Post', async () => {
    const response = await axios.post(`${API_URL}/posts`, {
      title: 'API Verification Post',
      content: 'This post verifies that the API is working correctly. Created via automated test.',
      tags: ['test', 'verification', 'api'],
      status: 'published'
    }, {
      headers: { Authorization: `Bearer ${token}` }
    });
    postId = response.data.post._id;
    console.log(`  Post ID: ${postId}`);
    console.log(`  Title: ${response.data.post.title}`);
    console.log(`  Tags: ${response.data.post.tags.join(', ')}`);
  });

  // Test 5: Get All Posts (Public)
  await runTest('5. Get All Posts (Public)', async () => {
    const response = await axios.get(`${API_URL}/posts?page=1&limit=10`);
    console.log(`  Total Posts: ${response.data.pagination.total}`);
    console.log(`  Posts in Page: ${response.data.posts.length}`);
  });

  // Test 6: Get Single Post (Public)
  await runTest('6. Get Single Post (Public)', async () => {
    const response = await axios.get(`${API_URL}/posts/${postId}`);
    console.log(`  Post Title: ${response.data.post.title}`);
    console.log(`  Views: ${response.data.post.views}`);
    console.log(`  Author: ${response.data.post.authorUsername}`);
  });

  // Test 7: Update Post
  await runTest('7. Update Post', async () => {
    const response = await axios.put(`${API_URL}/posts/${postId}`, {
      title: 'Updated API Verification Post',
      content: 'This post has been updated to verify the update endpoint works correctly.'
    }, {
      headers: { Authorization: `Bearer ${token}` }
    });
    console.log(`  Updated Title: ${response.data.post.title}`);
  });

  // Test 8: Like Post
  await runTest('8. Like Post', async () => {
    const response = await axios.post(`${API_URL}/posts/${postId}/like`, {}, {
      headers: { Authorization: `Bearer ${token}` }
    });
    console.log(`  Likes: ${response.data.likes}`);
  });

  // Test 9: Get Updated Post
  await runTest('9. Get Updated Post', async () => {
    const response = await axios.get(`${API_URL}/posts/${postId}`);
    console.log(`  Title: ${response.data.post.title}`);
    console.log(`  Likes: ${response.data.post.likes}`);
    console.log(`  Views: ${response.data.post.views}`);
  });

  // Test 10: Health Check
  await runTest('10. Gateway Health Check', async () => {
    const response = await axios.get('http://localhost:3000/health');
    console.log(`  Gateway Status: ${response.data.status}`);
    console.log(`  Services: ${Object.keys(response.data.services || {}).length} services checked`);
  });

  console.log('\n' + '='.repeat(60));
  console.log('✅ ALL TESTS PASSED!');
  console.log('='.repeat(60));
  console.log('\nSummary:');
  console.log(`  - User ID: ${userId}`);
  console.log(`  - Post ID: ${postId}`);
  console.log(`  - Total Tests: 10`);
  console.log(`  - Passed: 10`);
  console.log(`  - Failed: 0`);
}

testAll().catch(error => {
  console.error('\n❌ Test suite failed!');
  process.exit(1);
});

