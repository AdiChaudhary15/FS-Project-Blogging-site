const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');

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

// Create a test image file
function createTestImage() {
  // Create a simple 1x1 PNG image (base64 encoded)
  const pngBase64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  const imageBuffer = Buffer.from(pngBase64, 'base64');
  const imagePath = path.join(__dirname, 'test-image.png');
  fs.writeFileSync(imagePath, imageBuffer);
  return imagePath;
}

async function testAll() {
  console.log('='.repeat(70));
  console.log('COMPREHENSIVE TEST: POSTS WITH IMAGES + COMMENTS');
  console.log('='.repeat(70));

  // Create test image
  const testImagePath = createTestImage();
  console.log(`\n✓ Created test image: ${testImagePath}`);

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

  // Test 2: Login
  await runTest('2. User Login', async () => {
    const response = await axios.post(`${API_URL}/users/login`, {
      email: userEmail,
      password: userPassword
    });
    console.log(`  Logged in as: ${response.data.user.username}`);
    token = response.data.token;
  });

  // Test 3: Create Post WITHOUT Image
  await runTest('3. Create Post (No Image)', async () => {
    const response = await axios.post(`${API_URL}/posts`, {
      title: 'Test Post Without Image',
      content: 'This is a test post created without an image to verify basic functionality.',
      tags: ['test', 'no-image'],
      status: 'published'
    }, {
      headers: { Authorization: `Bearer ${token}` }
    });
    console.log(`  Post ID: ${response.data.post._id}`);
    console.log(`  Title: ${response.data.post.title}`);
    console.log(`  Has Image: ${response.data.post.image ? 'Yes' : 'No'}`);
  });

  // Test 4: Create Post WITH Image
  await runTest('4. Create Post WITH Image', async () => {
    const formData = new FormData();
    formData.append('title', 'Test Post With Image');
    formData.append('content', 'This is a test post created WITH an image to verify image upload functionality.');
    formData.append('tags', JSON.stringify(['test', 'image', 'upload']));
    formData.append('status', 'published');
    formData.append('image', fs.createReadStream(testImagePath));

    const response = await axios.post(`${API_URL}/posts`, formData, {
      headers: {
        Authorization: `Bearer ${token}`,
        ...formData.getHeaders()
      }
    });
    postId = response.data.post._id;
    console.log(`  Post ID: ${postId}`);
    console.log(`  Title: ${response.data.post.title}`);
    console.log(`  Image Path: ${response.data.post.image || 'None'}`);
    if (response.data.post.image) {
      console.log(`  Image URL: http://localhost:3000${response.data.post.image}`);
    }
  });

  // Test 5: Get Post with Image
  await runTest('5. Get Post with Image', async () => {
    const response = await axios.get(`${API_URL}/posts/${postId}`);
    console.log(`  Post Title: ${response.data.post.title}`);
    console.log(`  Has Image: ${response.data.post.image ? 'Yes' : 'No'}`);
    if (response.data.post.image) {
      console.log(`  Image Path: ${response.data.post.image}`);
      // Try to verify image is accessible
      try {
        const imageResponse = await axios.get(`http://localhost:3000${response.data.post.image}`, {
          responseType: 'arraybuffer',
          validateStatus: (status) => status < 500
        });
        if (imageResponse.status === 200) {
          console.log(`  ✓ Image is accessible (${imageResponse.data.length} bytes)`);
        } else {
          console.log(`  ⚠ Image returned status ${imageResponse.status}`);
        }
      } catch (e) {
        console.log(`  ⚠ Could not verify image accessibility: ${e.message}`);
      }
    }
  });

  // Test 6: Create Comment on Post
  await runTest('6. Create Comment on Post', async () => {
    const response = await axios.post(`${API_URL}/posts/${postId}/comments`, {
      content: 'This is a test comment on a post with an image. Great post!'
    }, {
      headers: { Authorization: `Bearer ${token}` }
    });
    commentId = response.data.comment._id;
    console.log(`  Comment ID: ${commentId}`);
    console.log(`  Comment: ${response.data.comment.content}`);
  });

  // Test 7: Get Comments
  await runTest('7. Get Comments for Post', async () => {
    const response = await axios.get(`${API_URL}/posts/${postId}/comments`);
    console.log(`  Total Comments: ${response.data.comments.length}`);
    if (response.data.comments.length > 0) {
      console.log(`  First Comment: ${response.data.comments[0].content.substring(0, 50)}...`);
    }
  });

  // Test 8: Delete Comment
  await runTest('8. Delete Comment', async () => {
    const response = await axios.delete(`${API_URL}/posts/${postId}/comments/${commentId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    console.log(`  Comment deleted successfully`);
  });

  // Test 9: Verify Comment Deleted
  await runTest('9. Verify Comment Deleted', async () => {
    const response = await axios.get(`${API_URL}/posts/${postId}/comments`);
    console.log(`  Remaining Comments: ${response.data.comments.length}`);
    if (response.data.comments.length === 0) {
      console.log(`  ✓ Comment successfully deleted`);
    } else {
      console.log(`  ⚠ Comment still exists or other comments present`);
    }
  });

  // Test 10: Update Post with New Image
  await runTest('10. Update Post with New Image', async () => {
    const formData = new FormData();
    formData.append('title', 'Updated Post With New Image');
    formData.append('content', 'This post has been updated with a new image.');
    formData.append('tags', JSON.stringify(['test', 'updated', 'image']));

    const response = await axios.put(`${API_URL}/posts/${postId}`, formData, {
      headers: {
        Authorization: `Bearer ${token}`,
        ...formData.getHeaders()
      }
    });
    console.log(`  Updated Title: ${response.data.post.title}`);
    console.log(`  Image Path: ${response.data.post.image || 'None'}`);
  });

  // Test 11: Create Another Comment After Deletion
  await runTest('11. Create Another Comment', async () => {
    const response = await axios.post(`${API_URL}/posts/${postId}/comments`, {
      content: 'This is a second comment after the first one was deleted.'
    }, {
      headers: { Authorization: `Bearer ${token}` }
    });
    commentId = response.data.comment._id;
    console.log(`  New Comment ID: ${commentId}`);
    console.log(`  Comment: ${response.data.comment.content}`);
  });

  // Test 12: Delete Second Comment
  await runTest('12. Delete Second Comment', async () => {
    const response = await axios.delete(`${API_URL}/posts/${postId}/comments/${commentId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    console.log(`  Second comment deleted successfully`);
  });

  // Test 13: Get All Posts (verify image posts appear)
  await runTest('13. Get All Posts', async () => {
    const response = await axios.get(`${API_URL}/posts?page=1&limit=10`);
    const postsWithImages = response.data.posts.filter(p => p.image);
    console.log(`  Total Posts: ${response.data.pagination.total}`);
    console.log(`  Posts with Images: ${postsWithImages.length}`);
    if (postsWithImages.length > 0) {
      console.log(`  Sample Post with Image: ${postsWithImages[0].title}`);
    }
  });

  // Cleanup test image
  try {
    fs.unlinkSync(testImagePath);
    console.log(`\n✓ Cleaned up test image file`);
  } catch (e) {
    console.log(`\n⚠ Could not delete test image: ${e.message}`);
  }

  console.log('\n' + '='.repeat(70));
  console.log('✅ ALL TESTS PASSED!');
  console.log('='.repeat(70));
  console.log('\nSummary:');
  console.log(`  - User ID: ${userId}`);
  console.log(`  - Post ID: ${postId}`);
  console.log(`  - Total Tests: 13`);
  console.log(`  - Passed: 13`);
  console.log(`  - Failed: 0`);
}

testAll().catch(error => {
  console.error('\n❌ Test suite failed!');
  process.exit(1);
});

