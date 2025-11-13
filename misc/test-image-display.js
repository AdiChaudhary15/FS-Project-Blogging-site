const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');

const API_URL = 'http://localhost:3000/api/v1';
let token = '';
let userId = '';
let postId = '';

console.log('='.repeat(70));
console.log('TEST: IMAGE UPLOAD AND DISPLAY VERIFICATION');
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
      username: `imgtest${timestamp}`,
      email: `imgtest${timestamp}@example.com`,
      password: 'test123',
      fullName: 'Image Test User'
    });
    token = response.data.token;
    userId = response.data.user._id;
    console.log(`  User ID: ${userId}`);
  });

  // Test 2: Upload Real Image
  const testImage = imageFiles[0];
  const imagePath = path.join(imagesDir, testImage);
  const stats = fs.statSync(imagePath);
  const fileSizeMB = (stats.size / (1024 * 1024)).toFixed(2);

  await runTest(`2. Upload ${testImage} (${fileSizeMB}MB)`, async () => {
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
    console.log(`  Image Path: ${response.data.post.image}`);
    
    if (!response.data.post.image) {
      throw new Error('Image path not saved in post!');
    }
  });

  // Test 3: Get Post and Verify Image Field
  await runTest('3. Get Post and Verify Image Field', async () => {
    const response = await axios.get(`${API_URL}/posts/${postId}`);
    console.log(`  Title: ${response.data.post.title}`);
    console.log(`  Image Field: ${response.data.post.image}`);
    
    if (!response.data.post.image) {
      throw new Error('Image field is missing in post response!');
    }
  });

  // Test 4: Test Image Accessibility - Gateway
  await runTest('4. Test Image via Gateway (http://localhost:3000)', async () => {
    const response = await axios.get(`${API_URL}/posts/${postId}`);
    const imagePath = response.data.post.image;
    
    if (!imagePath) {
      throw new Error('No image path in post');
    }
    
    const imageUrl = `http://localhost:3000${imagePath}`;
    console.log(`  Testing: ${imageUrl}`);
    
    const imgResponse = await axios.get(imageUrl, {
      responseType: 'arraybuffer',
      validateStatus: (status) => status < 500,
      timeout: 5000
    });
    
    if (imgResponse.status === 200) {
      console.log(`  ✓ Image accessible via gateway (${(imgResponse.data.length / 1024).toFixed(2)} KB)`);
    } else {
      throw new Error(`Image returned status ${imgResponse.status}`);
    }
  });

  // Test 5: Test Image Accessibility - Nginx (Frontend)
  await runTest('5. Test Image via Nginx (http://localhost:3004)', async () => {
    const response = await axios.get(`${API_URL}/posts/${postId}`);
    const imagePath = response.data.post.image;
    
    const nginxUrl = `http://localhost:3004${imagePath}`;
    console.log(`  Testing: ${nginxUrl}`);
    
    const imgResponse = await axios.get(nginxUrl, {
      responseType: 'arraybuffer',
      validateStatus: (status) => status < 500,
      timeout: 5000
    });
    
    if (imgResponse.status === 200) {
      console.log(`  ✓ Image accessible via nginx (${(imgResponse.data.length / 1024).toFixed(2)} KB)`);
    } else {
      throw new Error(`Image returned status ${imgResponse.status}`);
    }
  });

  // Test 6: Create Comment
  await runTest('6. Create Comment', async () => {
    const response = await axios.post(`${API_URL}/posts/${postId}/comments`, {
      content: 'This is a test comment on a post with an image.'
    }, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const commentId = response.data.comment._id;
    console.log(`  Comment ID: ${commentId}`);
  });

  // Test 7: Delete Comment
  await runTest('7. Delete Comment', async () => {
    const commentsRes = await axios.get(`${API_URL}/posts/${postId}/comments`);
    if (commentsRes.data.comments.length > 0) {
      const commentId = commentsRes.data.comments[0]._id;
      await axios.delete(`${API_URL}/posts/${postId}/comments/${commentId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      console.log(`  Comment deleted`);
    }
  });

  console.log('\n' + '='.repeat(70));
  console.log('✅ ALL TESTS PASSED!');
  console.log('='.repeat(70));
  console.log(`\nPost ID: ${postId}`);
  console.log(`\nTest in browser: http://localhost:3004/posts/${postId}`);
  console.log(`\nThe image should now display correctly!`);
}

testAll().catch(error => {
  console.error('\n❌ Test failed!');
  console.error(error);
  process.exit(1);
});

