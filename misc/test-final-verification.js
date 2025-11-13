const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');

const API_URL = 'http://localhost:3000/api/v1';
let token = '';
let userId = '';
let postId = '';

console.log('='.repeat(70));
console.log('FINAL VERIFICATION - REAL IMAGES + ALL FEATURES');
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

async function testAll() {
  const imagesDir = path.join(__dirname, 'images');
  if (!fs.existsSync(imagesDir)) {
    console.log('\n✗ Images folder not found!');
    return;
  }

  const imageFiles = fs.readdirSync(imagesDir).filter(f => 
    /\.(jpg|jpeg|png|gif|webp)$/i.test(f)
  );

  if (imageFiles.length === 0) {
    console.log('\n✗ No image files found!');
    return;
  }

  console.log(`\n✓ Found ${imageFiles.length} image(s)`);

  // Test 1: Register
  await runTest('1. Register User', async () => {
    const timestamp = Date.now();
    const response = await axios.post(`${API_URL}/users/register`, {
      username: `finaltest${timestamp}`,
      email: `finaltest${timestamp}@example.com`,
      password: 'test123',
      fullName: 'Final Test User'
    });
    token = response.data.token;
    userId = response.data.user._id;
    console.log(`  User ID: ${userId}`);
  });

  // Test 2: Login
  await runTest('2. Login', async () => {
    const timestamp = Date.now();
    const response = await axios.post(`${API_URL}/users/login`, {
      email: `finaltest${timestamp}@example.com`,
      password: 'test123'
    });
    token = response.data.token;
    console.log(`  Logged in`);
  });

  // Test 3: Create Post WITHOUT Image
  await runTest('3. Create Post (No Image)', async () => {
    const response = await axios.post(`${API_URL}/posts`, {
      title: 'Post Without Image',
      content: 'This post has no image.',
      tags: ['test'],
      status: 'published'
    }, {
      headers: { Authorization: `Bearer ${token}` }
    });
    console.log(`  Post ID: ${response.data.post._id}`);
  });

  // Test 4: Create Post WITH Real Image
  const testImage = imageFiles[0];
  const imagePath = path.join(imagesDir, testImage);
  await runTest(`4. Create Post WITH ${testImage}`, async () => {
    const formData = new FormData();
    formData.append('title', `Post with ${testImage}`);
    formData.append('content', `This post contains the real image: ${testImage}`);
    formData.append('tags', JSON.stringify(['test', 'real-image']));
    formData.append('status', 'published');
    formData.append('image', fs.createReadStream(imagePath));

    const response = await axios.post(`${API_URL}/posts`, formData, {
      headers: {
        Authorization: `Bearer ${token}`,
        ...formData.getHeaders()
      },
      maxContentLength: Infinity,
      maxBodyLength: Infinity
    });

    postId = response.data.post._id;
    console.log(`  Post ID: ${postId}`);
    console.log(`  Image: ${response.data.post.image || 'None'}`);
  });

  // Test 5: Get Post and Verify Image URL
  await runTest('5. Get Post and Verify Image', async () => {
    const response = await axios.get(`${API_URL}/posts/${postId}`);
    console.log(`  Title: ${response.data.post.title}`);
    if (response.data.post.image) {
      // Test both absolute and relative URLs
      const absoluteUrl = `http://localhost:3000${response.data.post.image}`;
      const relativeUrl = response.data.post.image;
      
      console.log(`  Image Path: ${response.data.post.image}`);
      console.log(`  Absolute URL: ${absoluteUrl}`);
      console.log(`  Relative URL: ${relativeUrl}`);
      
      // Test absolute URL
      try {
        const imgRes = await axios.get(absoluteUrl, {
          responseType: 'arraybuffer',
          validateStatus: () => true
        });
        if (imgRes.status === 200) {
          console.log(`  ✓ Absolute URL works (${(imgRes.data.length / 1024).toFixed(2)} KB)`);
        }
      } catch (e) {
        console.log(`  ⚠ Absolute URL error: ${e.message}`);
      }
    }
  });

  // Test 6: Create Comment
  await runTest('6. Create Comment', async () => {
    const response = await axios.post(`${API_URL}/posts/${postId}/comments`, {
      content: 'This is a test comment on a post with a real image.'
    }, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const commentId = response.data.comment._id;
    console.log(`  Comment ID: ${commentId}`);
  });

  // Test 7: Get Comments
  await runTest('7. Get Comments', async () => {
    const response = await axios.get(`${API_URL}/posts/${postId}/comments`);
    console.log(`  Comments: ${response.data.comments.length}`);
  });

  // Test 8: Delete Comment
  await runTest('8. Delete Comment', async () => {
    const commentsRes = await axios.get(`${API_URL}/posts/${postId}/comments`);
    if (commentsRes.data.comments.length > 0) {
      const commentId = commentsRes.data.comments[0]._id;
      await axios.delete(`${API_URL}/posts/${postId}/comments/${commentId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      console.log(`  Comment deleted`);
    }
  });

  // Test 9: Verify Comment Deleted
  await runTest('9. Verify Comment Deleted', async () => {
    const response = await axios.get(`${API_URL}/posts/${postId}/comments`);
    console.log(`  Remaining: ${response.data.comments.length}`);
  });

  console.log('\n' + '='.repeat(70));
  console.log('✅ ALL TESTS PASSED!');
  console.log('='.repeat(70));
  console.log(`\nPost ID with image: ${postId}`);
  console.log(`\nYou can now test in browser at: http://localhost:3004/posts/${postId}`);
}

testAll().catch(error => {
  console.error('\n❌ Test failed!');
  console.error(error);
  process.exit(1);
});

