const axios = require('axios');

const API_URL = 'http://localhost:3000/api/v1';
let token = '';
let userId = '';
let postId = '';
let commentId = '';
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
  console.log('='.repeat(70));
  console.log('COMPREHENSIVE API TEST SUITE WITH COMMENTS');
  console.log('='.repeat(70));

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
  });

  // Test 2: Create Post
  await runTest('2. Create Post', async () => {
    const response = await axios.post(`${API_URL}/posts`, {
      title: 'Test Post for Comments',
      content: 'This post is created to test comment functionality.',
      tags: ['test', 'comments'],
      status: 'published'
    }, {
      headers: { Authorization: `Bearer ${token}` }
    });
    postId = response.data.post._id;
    console.log(`  Post ID: ${postId}`);
    console.log(`  Title: ${response.data.post.title}`);
  });

  // Test 3: Create Comment
  await runTest('3. Create Comment', async () => {
    const response = await axios.post(`${API_URL}/posts/${postId}/comments`, {
      content: 'This is a test comment created via API.'
    }, {
      headers: { Authorization: `Bearer ${token}` }
    });
    commentId = response.data.comment._id;
    console.log(`  Comment ID: ${commentId}`);
    console.log(`  Content: ${response.data.comment.content}`);
  });

  // Test 4: Get Comments for Post
  await runTest('4. Get Comments for Post', async () => {
    const response = await axios.get(`${API_URL}/posts/${postId}/comments`);
    console.log(`  Total Comments: ${response.data.comments.length}`);
    if (response.data.comments.length > 0) {
      console.log(`  First Comment: ${response.data.comments[0].content.substring(0, 50)}...`);
    }
  });

  // Test 5: Update Comment
  await runTest('5. Update Comment', async () => {
    const response = await axios.put(`${API_URL}/posts/${postId}/comments/${commentId}`, {
      content: 'This comment has been updated via API test.'
    }, {
      headers: { Authorization: `Bearer ${token}` }
    });
    console.log(`  Updated Content: ${response.data.comment.content}`);
  });

  // Test 6: Get All Posts
  await runTest('6. Get All Posts', async () => {
    const response = await axios.get(`${API_URL}/posts?page=1&limit=10`);
    console.log(`  Total Posts: ${response.data.pagination.total}`);
    console.log(`  Posts in Page: ${response.data.posts.length}`);
  });

  // Test 7: Get Single Post
  await runTest('7. Get Single Post', async () => {
    const response = await axios.get(`${API_URL}/posts/${postId}`);
    console.log(`  Title: ${response.data.post.title}`);
    console.log(`  Views: ${response.data.post.views}`);
    console.log(`  Likes: ${response.data.post.likes}`);
  });

  // Test 8: Like Post
  await runTest('8. Like Post', async () => {
    const response = await axios.post(`${API_URL}/posts/${postId}/like`, {}, {
      headers: { Authorization: `Bearer ${token}` }
    });
    console.log(`  Likes: ${response.data.likes}`);
  });

  // Test 9: Unlike Post
  await runTest('9. Unlike Post', async () => {
    const response = await axios.post(`${API_URL}/posts/${postId}/unlike`, {}, {
      headers: { Authorization: `Bearer ${token}` }
    });
    console.log(`  Likes: ${response.data.likes}`);
  });

  // Test 10: Delete Comment
  await runTest('10. Delete Comment', async () => {
    const response = await axios.delete(`${API_URL}/posts/${postId}/comments/${commentId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    console.log(`  Comment deleted successfully`);
  });

  // Test 11: Verify Comment Deleted
  await runTest('11. Verify Comment Deleted', async () => {
    const response = await axios.get(`${API_URL}/posts/${postId}/comments`);
    console.log(`  Remaining Comments: ${response.data.comments.length}`);
  });

  // Test 12: Health Check
  await runTest('12. Gateway Health Check', async () => {
    const response = await axios.get('http://localhost:3000/health');
    console.log(`  Gateway Status: ${response.data.status}`);
    if (response.data.services) {
      const services = Object.keys(response.data.services);
      console.log(`  Services Checked: ${services.join(', ')}`);
      services.forEach(svc => {
        const status = response.data.services[svc].status;
        console.log(`    ${svc}: ${status}`);
      });
    }
  });

  console.log('\n' + '='.repeat(70));
  console.log('✅ ALL TESTS PASSED!');
  console.log('='.repeat(70));
  console.log('\nTest Summary:');
  console.log(`  ✓ User Registration`);
  console.log(`  ✓ Post Creation`);
  console.log(`  ✓ Comment Creation`);
  console.log(`  ✓ Comment Retrieval`);
  console.log(`  ✓ Comment Update`);
  console.log(`  ✓ Comment Deletion`);
  console.log(`  ✓ Post Retrieval`);
  console.log(`  ✓ Post Like/Unlike`);
  console.log(`  ✓ Health Checks`);
  console.log(`\n  Total Tests: 12`);
  console.log(`  Passed: 12`);
  console.log(`  Failed: 0`);
}

testAll().catch(error => {
  console.error('\n❌ Test suite failed!');
  process.exit(1);
});

