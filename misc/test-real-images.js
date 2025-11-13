const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');

const API_URL = 'http://localhost:3000/api/v1';
let token = '';
let userId = '';
let postId = '';

console.log('='.repeat(70));
console.log('TESTING WITH REAL IMAGES FROM /images FOLDER');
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
  // Check if images folder exists
  const imagesDir = path.join(__dirname, 'images');
  if (!fs.existsSync(imagesDir)) {
    console.log('\n✗ Images folder not found!');
    return;
  }

  const imageFiles = fs.readdirSync(imagesDir).filter(f => 
    /\.(jpg|jpeg|png|gif|webp)$/i.test(f)
  );

  if (imageFiles.length === 0) {
    console.log('\n✗ No image files found in images folder!');
    return;
  }

  console.log(`\n✓ Found ${imageFiles.length} image(s) in images folder:`);
  imageFiles.forEach(f => console.log(`  - ${f}`));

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

  // Test 2: Test each image
  for (const imageFile of imageFiles) {
    const imagePath = path.join(imagesDir, imageFile);
    const stats = fs.statSync(imagePath);
    const fileSizeMB = (stats.size / (1024 * 1024)).toFixed(2);

    await runTest(`2. Upload ${imageFile} (${fileSizeMB}MB)`, async () => {
      const formData = new FormData();
      formData.append('title', `Test Post with ${imageFile}`);
      formData.append('content', `This post contains the image: ${imageFile}`);
      formData.append('tags', JSON.stringify(['test', 'real-image', imageFile.split('.')[0]]));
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
        // Test image accessibility
        const imageUrl = `http://localhost:3000${response.data.post.image}`;
        console.log(`  Image URL: ${imageUrl}`);
        
        try {
          const imageResponse = await axios.get(imageUrl, {
            responseType: 'arraybuffer',
            validateStatus: (status) => status < 500,
            timeout: 5000
          });
          
          if (imageResponse.status === 200) {
            console.log(`  ✓ Image accessible (${(imageResponse.data.length / 1024).toFixed(2)} KB)`);
          } else {
            console.log(`  ⚠ Image returned status ${imageResponse.status}`);
          }
        } catch (imgErr) {
          console.log(`  ✗ Image not accessible: ${imgErr.message}`);
        }
      }
    });

    // Test 3: Get the post and verify image
    await runTest(`3. Get Post with ${imageFile}`, async () => {
      const response = await axios.get(`${API_URL}/posts/${postId}`);
      console.log(`  Title: ${response.data.post.title}`);
      console.log(`  Has Image: ${response.data.post.image ? 'Yes' : 'No'}`);
      
      if (response.data.post.image) {
        const imageUrl = `http://localhost:3000${response.data.post.image}`;
        console.log(`  Image URL: ${imageUrl}`);
      }
    });
  }

  console.log('\n' + '='.repeat(70));
  console.log('✅ IMAGE UPLOAD TESTS COMPLETE');
  console.log('='.repeat(70));
}

testAll().catch(error => {
  console.error('\n❌ Test failed!');
  console.error(error);
  process.exit(1);
});

