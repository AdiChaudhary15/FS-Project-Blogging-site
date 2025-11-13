const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');

const API_URL = 'http://localhost:3000/api/v1';
let token = '';
let userId = '';
let postId = '';
let postIdWithImage = '';
let commentId = '';
let userEmail = '';

console.log('='.repeat(70));
console.log('COMPLETE VERIFICATION TEST - ALL FEATURES');
console.log('='.repeat(70));

async function runTest(testName, testFn) {
  try {
    console.log(`\n[TEST] ${testName}`);
    await testFn();
    console.log(`✓ ${testName} - PASSED`);
    return true;
  } catch (error) {
    console.log(`✗ ${testName} - FAILED`);
    if (error.response) {
      console.log(`  Status: ${error.response.status}`);
      console.log(`  Error: ${JSON.stringify(error.response.data, null, 2)}`);
    } else {
      console.log(`  Error: ${error.message}`);
    }
    return false;
  }
}

// Create test image
function createTestImage() {
  const pngBase64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  const imageBuffer = Buffer.from(pngBase64, 'base64');
  const imagePath = path.join(__dirname, 'test-verify.png');
  fs.writeFileSync(imagePath, imageBuffer);
  return imagePath;
}

async function testAll() {
  const results = [];
  const testImagePath = createTestImage();
  console.log(`\n✓ Created test image: ${testImagePath}`);

  // Test 1: Register User
  results.push(await runTest('1. Register User', async () => {
    const timestamp = Date.now();
    userEmail = `verify${timestamp}@example.com`;
    const response = await axios.post(`${API_URL}/users/register`, {
      username: `verifyuser${timestamp}`,
      email: userEmail,
      password: 'test123',
      fullName: 'Verification User'
    });
    token = response.data.token;
    userId = response.data.user._id;
    console.log(`  User ID: ${userId}`);
    console.log(`  Email: ${userEmail}`);
  }));

  // Test 2: Login
  results.push(await runTest('2. User Login', async () => {
    const response = await axios.post(`${API_URL}/users/login`, {
      email: userEmail,
      password: 'test123'
    });
    token = response.data.token;
    console.log(`  Logged in successfully`);
  }));

  // Test 3: Get Profile
  results.push(await runTest('3. Get User Profile', async () => {
    const response = await axios.get(`${API_URL}/users/profile`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    console.log(`  Profile retrieved: ${response.data.user.username}`);
  }));

  // Test 4: Create Post WITHOUT Image (JSON)
  results.push(await runTest('4. Create Post WITHOUT Image (JSON)', async () => {
    const response = await axios.post(`${API_URL}/posts`, {
      title: 'Verification Post Without Image',
      content: 'This post is created without an image using JSON format.',
      tags: ['test', 'verification', 'json'],
      status: 'published'
    }, {
      headers: { Authorization: `Bearer ${token}` }
    });
    postId = response.data.post._id;
    console.log(`  Post ID: ${postId}`);
    console.log(`  Has Image: ${response.data.post.image ? 'Yes' : 'No'}`);
  }));

  // Test 5: Create Post WITH Image (FormData)
  results.push(await runTest('5. Create Post WITH Image (FormData)', async () => {
    const formData = new FormData();
    formData.append('title', 'Verification Post With Image');
    formData.append('content', 'This post is created WITH an image using FormData format.');
    formData.append('tags', JSON.stringify(['test', 'verification', 'image']));
    formData.append('status', 'published');
    formData.append('image', fs.createReadStream(testImagePath));

    const response = await axios.post(`${API_URL}/posts`, formData, {
      headers: {
        Authorization: `Bearer ${token}`,
        ...formData.getHeaders()
      }
    });
    postIdWithImage = response.data.post._id;
    console.log(`  Post ID: ${postIdWithImage}`);
    console.log(`  Image Path: ${response.data.post.image || 'None'}`);
  }));

  // Test 6: Get Post Without Image
  results.push(await runTest('6. Get Post Without Image', async () => {
    const response = await axios.get(`${API_URL}/posts/${postId}`);
    console.log(`  Title: ${response.data.post.title}`);
    console.log(`  Views: ${response.data.post.views}`);
  }));

  // Test 7: Get Post With Image
  results.push(await runTest('7. Get Post With Image', async () => {
    const response = await axios.get(`${API_URL}/posts/${postIdWithImage}`);
    console.log(`  Title: ${response.data.post.title}`);
    console.log(`  Image: ${response.data.post.image || 'None'}`);
    if (response.data.post.image) {
      const imageResponse = await axios.get(`http://localhost:3000${response.data.post.image}`, {
        responseType: 'arraybuffer',
        validateStatus: () => true
      });
      if (imageResponse.status === 200) {
        console.log(`  ✓ Image accessible (${imageResponse.data.length} bytes)`);
      }
    }
  }));

  // Test 8: Create Comment on Post
  results.push(await runTest('8. Create Comment on Post', async () => {
    const response = await axios.post(`${API_URL}/posts/${postIdWithImage}/comments`, {
      content: 'This is a verification comment on a post with an image.'
    }, {
      headers: { Authorization: `Bearer ${token}` }
    });
    commentId = response.data.comment._id;
    console.log(`  Comment ID: ${commentId}`);
  }));

  // Test 9: Get Comments
  results.push(await runTest('9. Get Comments for Post', async () => {
    const response = await axios.get(`${API_URL}/posts/${postIdWithImage}/comments`);
    console.log(`  Total Comments: ${response.data.comments.length}`);
  }));

  // Test 10: Delete Comment
  results.push(await runTest('10. Delete Comment', async () => {
    await axios.delete(`${API_URL}/posts/${postIdWithImage}/comments/${commentId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    console.log(`  Comment deleted`);
  }));

  // Test 11: Verify Comment Deleted
  results.push(await runTest('11. Verify Comment Deleted', async () => {
    const response = await axios.get(`${API_URL}/posts/${postIdWithImage}/comments`);
    if (response.data.comments.length === 0) {
      console.log(`  ✓ Comment successfully deleted`);
    } else {
      throw new Error(`Expected 0 comments, found ${response.data.comments.length}`);
    }
  }));

  // Test 12: Update Post
  results.push(await runTest('12. Update Post', async () => {
    const response = await axios.put(`${API_URL}/posts/${postId}`, {
      title: 'Updated Verification Post',
      content: 'This post has been updated during verification.'
    }, {
      headers: { Authorization: `Bearer ${token}` }
    });
    console.log(`  Updated Title: ${response.data.post.title}`);
  }));

  // Test 13: Get All Posts
  results.push(await runTest('13. Get All Posts', async () => {
    const response = await axios.get(`${API_URL}/posts?page=1&limit=10`);
    console.log(`  Total Posts: ${response.data.pagination.total}`);
    const withImages = response.data.posts.filter(p => p.image);
    console.log(`  Posts with Images: ${withImages.length}`);
  }));

  // Test 14: Like Post
  results.push(await runTest('14. Like Post', async () => {
    const response = await axios.post(`${API_URL}/posts/${postId}/like`, {}, {
      headers: { Authorization: `Bearer ${token}` }
    });
    console.log(`  Likes: ${response.data.likes}`);
  }));

  // Test 15: Unlike Post
  results.push(await runTest('15. Unlike Post', async () => {
    const response = await axios.post(`${API_URL}/posts/${postId}/unlike`, {}, {
      headers: { Authorization: `Bearer ${token}` }
    });
    console.log(`  Likes: ${response.data.likes}`);
  }));

  // Cleanup
  try {
    fs.unlinkSync(testImagePath);
  } catch (e) {}

  // Summary
  const passed = results.filter(r => r).length;
  const failed = results.filter(r => !r).length;

  console.log('\n' + '='.repeat(70));
  if (failed === 0) {
    console.log('✅ ALL TESTS PASSED!');
  } else {
    console.log(`⚠️  ${passed} PASSED, ${failed} FAILED`);
  }
  console.log('='.repeat(70));
  console.log(`\nSummary:`);
  console.log(`  - User ID: ${userId}`);
  console.log(`  - Post IDs: ${postId}, ${postIdWithImage}`);
  console.log(`  - Total Tests: ${results.length}`);
  console.log(`  - Passed: ${passed}`);
  console.log(`  - Failed: ${failed}`);

  if (failed > 0) {
    process.exit(1);
  }
}

testAll().catch(error => {
  console.error('\n❌ Test suite failed!');
  console.error(error);
  process.exit(1);
});

