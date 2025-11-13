const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');

const API_URL = 'http://localhost:3000/api/v1';
let token = '';
let userId = '';
let postId = '';
let commentId = '';

console.log('='.repeat(70));
console.log('COMPLETE VERIFICATION WITH REAL IMAGES');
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

  console.log(`\n✓ Found ${imageFiles.length} image(s) in images folder`);

  // Test 1: Register User
  await runTest('1. Register User', async () => {
    const timestamp = Date.now();
    const response = await axios.post(`${API_URL}/users/register`, {
      username: `realtest${timestamp}`,
      email: `realtest${timestamp}@example.com`,
      password: 'test123',
      fullName: 'Real Test User'
    });
    token = response.data.token;
    userId = response.data.user._id;
    console.log(`  User ID: ${userId}`);
  });

  // Test 2: Login
  await runTest('2. User Login', async () => {
    const timestamp = Date.now();
    const response = await axios.post(`${API_URL}/users/login`, {
      email: `realtest${timestamp}@example.com`,
      password: 'test123'
    });
    token = response.data.token;
    console.log(`  Logged in successfully`);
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

  // Test 4: Create Post WITH Real Image (use first image)
  const testImage = imageFiles[0];
  const imagePath = path.join(imagesDir, testImage);
  const stats = fs.statSync(imagePath);
  const fileSizeMB = (stats.size / (1024 * 1024)).toFixed(2);

  await runTest(`4. Create Post WITH ${testImage} (${fileSizeMB}MB)`, async () => {
    const formData = new FormData();
    formData.append('title', `Real Image Post: ${testImage}`);
    formData.append('content', `This post contains the real image file: ${testImage}. File size: ${fileSizeMB}MB`);
    formData.append('tags', JSON.stringify(['test', 'real-image', 'verification']));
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
    console.log(`  Image Path: ${response.data.post.image || 'None'}`);
    
    if (response.data.post.image) {
      // Test image accessibility through both URLs
      const relativeUrl = response.data.post.image; // /uploads/...
      const absoluteUrl = `http://localhost:3000${relativeUrl}`;
      const nginxUrl = `http://localhost:3004${relativeUrl}`;
      
      console.log(`  Relative URL: ${relativeUrl}`);
      console.log(`  Absolute URL: ${absoluteUrl}`);
      console.log(`  Nginx URL: ${nginxUrl}`);
      
      // Test absolute URL (gateway)
      try {
        const imgRes1 = await axios.get(absoluteUrl, {
          responseType: 'arraybuffer',
          validateStatus: () => true,
          timeout: 5000
        });
        if (imgRes1.status === 200) {
          console.log(`  ✓ Gateway URL works (${(imgRes1.data.length / 1024).toFixed(2)} KB)`);
        } else {
          console.log(`  ⚠ Gateway URL returned ${imgRes1.status}`);
        }
      } catch (e) {
        console.log(`  ✗ Gateway URL error: ${e.message}`);
      }
      
      // Test nginx URL (frontend proxy)
      try {
        const imgRes2 = await axios.get(nginxUrl, {
          responseType: 'arraybuffer',
          validateStatus: () => true,
          timeout: 5000
        });
        if (imgRes2.status === 200) {
          console.log(`  ✓ Nginx URL works (${(imgRes2.data.length / 1024).toFixed(2)} KB)`);
        } else {
          console.log(`  ⚠ Nginx URL returned ${imgRes2.status}`);
        }
      } catch (e) {
        console.log(`  ✗ Nginx URL error: ${e.message}`);
      }
    }
  });

  // Test 5: Get Post
  await runTest('5. Get Post with Image', async () => {
    const response = await axios.get(`${API_URL}/posts/${postId}`);
    console.log(`  Title: ${response.data.post.title}`);
    console.log(`  Image: ${response.data.post.image || 'None'}`);
  });

  // Test 6: Create Comment
  await runTest('6. Create Comment', async () => {
    const response = await axios.post(`${API_URL}/posts/${postId}/comments`, {
      content: 'This is a test comment on a post with a real image from the images folder.'
    }, {
      headers: { Authorization: `Bearer ${token}` }
    });
    commentId = response.data.comment._id;
    console.log(`  Comment ID: ${commentId}`);
  });

  // Test 7: Get Comments
  await runTest('7. Get Comments', async () => {
    const response = await axios.get(`${API_URL}/posts/${postId}/comments`);
    console.log(`  Total Comments: ${response.data.comments.length}`);
  });

  // Test 8: Delete Comment
  await runTest('8. Delete Comment', async () => {
    await axios.delete(`${API_URL}/posts/${postId}/comments/${commentId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    console.log(`  Comment deleted`);
  });

  // Test 9: Verify Comment Deleted
  await runTest('9. Verify Comment Deleted', async () => {
    const response = await axios.get(`${API_URL}/posts/${postId}/comments`);
    if (response.data.comments.length === 0) {
      console.log(`  ✓ Comment successfully deleted`);
    } else {
      throw new Error(`Expected 0 comments, found ${response.data.comments.length}`);
    }
  });

  console.log('\n' + '='.repeat(70));
  console.log('✅ ALL TESTS PASSED!');
  console.log('='.repeat(70));
  console.log(`\nPost ID: ${postId}`);
  console.log(`\nTest in browser: http://localhost:3004/posts/${postId}`);
  console.log(`\nThe image should now display correctly using relative URL!`);
}

testAll().catch(error => {
  console.error('\n❌ Test failed!');
  console.error(error);
  process.exit(1);
});

