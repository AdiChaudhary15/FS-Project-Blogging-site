const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');

const API_URL = 'http://localhost:3000/api/v1';
let token = '';

console.log('='.repeat(70));
console.log('TEST: Image Upload via Frontend Flow');
console.log('='.repeat(70));

async function test() {
  try {
    // Register
    const timestamp = Date.now();
    const registerRes = await axios.post(`${API_URL}/users/register`, {
      username: `imgtest${timestamp}`,
      email: `imgtest${timestamp}@example.com`,
      password: 'test123',
      fullName: 'Image Test'
    });
    token = registerRes.data.token;
    console.log('✓ User registered');

    // Upload image using FormData (simulating frontend)
    const imagesDir = path.join(__dirname, 'images');
    const imageFiles = fs.readdirSync(imagesDir).filter(f => /\.(jpg|jpeg|png)$/i.test(f));
    
    if (imageFiles.length === 0) {
      console.log('✗ No images found');
      return;
    }

    const testImage = imageFiles[0];
    const imagePath = path.join(imagesDir, testImage);
    const stats = fs.statSync(imagePath);
    const fileSizeMB = (stats.size / (1024 * 1024)).toFixed(2);

    console.log(`\n📤 Uploading ${testImage} (${fileSizeMB}MB)...`);

    const formData = new FormData();
    formData.append('title', 'Frontend Image Test Post');
    formData.append('content', 'This post was created with an image using FormData, simulating the frontend.');
    formData.append('tags', JSON.stringify(['test', 'frontend', 'image']));
    formData.append('status', 'published');
    formData.append('image', fs.createReadStream(imagePath));

    const postRes = await axios.post(`${API_URL}/posts`, formData, {
      headers: {
        Authorization: `Bearer ${token}`,
        ...formData.getHeaders()
      },
      maxContentLength: Infinity,
      maxBodyLength: Infinity
    });

    const postId = postRes.data.post._id;
    const imagePathInDb = postRes.data.post.image;

    console.log(`\n✅ Post created!`);
    console.log(`   Post ID: ${postId}`);
    console.log(`   Image: ${imagePathInDb || 'NONE (ERROR!)'}`);

    if (!imagePathInDb) {
      console.log(`\n❌ ERROR: Image was not saved!`);
      console.log(`   This means the FormData upload failed.`);
      return;
    }

    // Verify image is accessible
    const imageUrl = `http://localhost:3000${imagePathInDb}`;
    try {
      const imgRes = await axios.get(imageUrl, {
        responseType: 'arraybuffer',
        validateStatus: () => true
      });
      if (imgRes.status === 200) {
        console.log(`   ✓ Image accessible (${(imgRes.data.length / 1024).toFixed(2)} KB)`);
      } else {
        console.log(`   ✗ Image returned ${imgRes.status}`);
      }
    } catch (e) {
      console.log(`   ✗ Image error: ${e.message}`);
    }

    console.log(`\n🌐 Test in browser: http://localhost:3004/posts/${postId}`);
    console.log(`\n✅ Image upload test complete!`);

  } catch (error) {
    console.error('\n❌ Test failed!');
    if (error.response) {
      console.error('Status:', error.response.status);
      console.error('Error:', JSON.stringify(error.response.data, null, 2));
    } else {
      console.error('Error:', error.message);
    }
  }
}

test();

