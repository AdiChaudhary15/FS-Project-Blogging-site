const axios = require('axios');

const API_URL = process.env.API_URL || 'http://localhost:3000/api/v1';
const TIMEOUT = 10000;

let testResults = {
  passed: 0,
  failed: 0,
  tests: []
};

function logTest(name, passed, message = '') {
  const status = passed ? '✓ PASS' : '✗ FAIL';
  console.log(`${status} - ${name}${message ? `: ${message}` : ''}`);
  testResults.tests.push({ name, passed, message });
  if (passed) {
    testResults.passed++;
  } else {
    testResults.failed++;
  }
}

async function testHealthCheck() {
  try {
    const response = await axios.get(`${API_URL.replace('/api/v1', '')}/health`, { timeout: TIMEOUT });
    logTest('Health Check', response.status === 200, `Status: ${response.status}`);
    return response.status === 200;
  } catch (error) {
    logTest('Health Check', false, error.message);
    return false;
  }
}

async function testUserRegistration() {
  try {
    const testUser = {
      username: `testuser_${Date.now()}`,
      email: `test_${Date.now()}@example.com`,
      password: 'test123456',
      fullName: 'Test User'
    };
    const response = await axios.post(`${API_URL}/users/register`, testUser, { timeout: TIMEOUT });
    logTest('User Registration', response.status === 201 && response.data.token, 'User registered successfully');
    return response.data.token;
  } catch (error) {
    logTest('User Registration', false, error.response?.data?.message || error.message);
    return null;
  }
}

async function testUserLogin() {
  try {
    const response = await axios.post(
      `${API_URL}/users/login`,
      { email: 'admin@example.com', password: 'admin123' },
      { timeout: TIMEOUT }
    );
    logTest('User Login', response.status === 200 && response.data.token, 'Login successful');
    return response.data.token;
  } catch (error) {
    logTest('User Login', false, error.response?.data?.message || error.message);
    return null;
  }
}

async function testGetPosts(token) {
  try {
    const response = await axios.get(`${API_URL}/posts`, {
      timeout: TIMEOUT,
      headers: token ? { Authorization: `Bearer ${token}` } : {}
    });
    logTest('Get Posts', response.status === 200 && Array.isArray(response.data.posts), `Found ${response.data.posts?.length || 0} posts`);
    return response.data.posts?.[0];
  } catch (error) {
    logTest('Get Posts', false, error.response?.data?.message || error.message);
    return null;
  }
}

async function testCreatePost(token) {
  if (!token) {
    logTest('Create Post', false, 'No token available');
    return null;
  }
  try {
    const post = {
      title: `Test Post ${Date.now()}`,
      content: 'This is a test post created by smoke tests.',
      tags: ['test', 'smoke'],
      status: 'published'
    };
    const response = await axios.post(
      `${API_URL}/posts`,
      post,
      {
        timeout: TIMEOUT,
        headers: { Authorization: `Bearer ${token}` }
      }
    );
    logTest('Create Post', response.status === 201 && response.data.post, 'Post created successfully');
    return response.data.post;
  } catch (error) {
    logTest('Create Post', false, error.response?.data?.message || error.message);
    return null;
  }
}

async function testGetPostById(postId) {
  if (!postId) {
    logTest('Get Post By ID', false, 'No post ID available');
    return false;
  }
  try {
    const response = await axios.get(`${API_URL}/posts/${postId}`, { timeout: TIMEOUT });
    logTest('Get Post By ID', response.status === 200 && response.data.post, 'Post retrieved successfully');
    return true;
  } catch (error) {
    logTest('Get Post By ID', false, error.response?.data?.message || error.message);
    return false;
  }
}

async function testGetComments(postId) {
  if (!postId) {
    logTest('Get Comments', false, 'No post ID available');
    return false;
  }
  try {
    const response = await axios.get(`${API_URL}/posts/${postId}/comments`, { timeout: TIMEOUT });
    logTest('Get Comments', response.status === 200 && Array.isArray(response.data.comments), `Found ${response.data.comments?.length || 0} comments`);
    return true;
  } catch (error) {
    logTest('Get Comments', false, error.response?.data?.message || error.message);
    return false;
  }
}

async function testCreateComment(postId, token) {
  if (!postId || !token) {
    logTest('Create Comment', false, 'No post ID or token available');
    return false;
  }
  try {
    const comment = {
      content: 'This is a test comment created by smoke tests.'
    };
    const response = await axios.post(
      `${API_URL}/posts/${postId}/comments`,
      comment,
      {
        timeout: TIMEOUT,
        headers: { Authorization: `Bearer ${token}` }
      }
    );
    logTest('Create Comment', response.status === 201 && response.data.comment, 'Comment created successfully');
    return true;
  } catch (error) {
    logTest('Create Comment', false, error.response?.data?.message || error.message);
    return false;
  }
}

async function runSmokeTests() {
  console.log('Running Smoke Tests...\n');
  console.log(`API URL: ${API_URL}\n`);

  // Test 1: Health Check
  await testHealthCheck();

  // Test 2: User Registration
  const newUserToken = await testUserRegistration();

  // Test 3: User Login
  const loginToken = await testUserLogin();
  const token = loginToken || newUserToken;

  // Test 4: Get Posts
  const existingPost = await testGetPosts(token);

  // Test 5: Create Post
  const newPost = await testCreatePost(token);
  const testPost = newPost || existingPost;

  // Test 6: Get Post By ID
  if (testPost) {
    await testGetPostById(testPost._id);
  }

  // Test 7: Get Comments
  if (testPost) {
    await testGetComments(testPost._id);
  }

  // Test 8: Create Comment
  if (testPost && token) {
    await testCreateComment(testPost._id, token);
  }

  // Summary
  console.log('\n' + '='.repeat(50));
  console.log('Test Summary');
  console.log('='.repeat(50));
  console.log(`Total Tests: ${testResults.passed + testResults.failed}`);
  console.log(`Passed: ${testResults.passed}`);
  console.log(`Failed: ${testResults.failed}`);
  console.log(`Success Rate: ${((testResults.passed / (testResults.passed + testResults.failed)) * 100).toFixed(2)}%`);

  if (testResults.failed > 0) {
    console.log('\nFailed Tests:');
    testResults.tests
      .filter(t => !t.passed)
      .forEach(t => console.log(`  - ${t.name}: ${t.message}`));
    process.exit(1);
  } else {
    console.log('\n✓ All smoke tests passed!');
    process.exit(0);
  }
}

runSmokeTests().catch(error => {
  console.error('Smoke tests failed with error:', error);
  process.exit(1);
});

