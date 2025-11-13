const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');

const API_URL = 'http://localhost:3000/api/v1';
let token = '';
let postId = '';

console.log('='.repeat(70));
console.log('BROWSER IMAGE DISPLAY TEST');
console.log('='.repeat(70));

async function test() {
  // Register
  const timestamp = Date.now();
  const registerRes = await axios.post(`${API_URL}/users/register`, {
    username: `browsertest${timestamp}`,
    email: `browsertest${timestamp}@example.com`,
    password: 'test123',
    fullName: 'Browser Test'
  });
  token = registerRes.data.token;

  // Upload image
  const imagesDir = path.join(__dirname, 'images');
  const imageFiles = fs.readdirSync(imagesDir).filter(f => /\.(jpg|jpeg|png)$/i.test(f));
  const testImage = imageFiles[0];
  const imagePath = path.join(imagesDir, testImage);

  const formData = new FormData();
  formData.append('title', 'Browser Image Test Post');
  formData.append('content', 'This post is for testing image display in browser.');
  formData.append('tags', JSON.stringify(['browser-test']));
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

  postId = postRes.data.post._id;
  const imagePathInDb = postRes.data.post.image;

  console.log('\n✅ Post created with image!');
  console.log(`\nPost ID: ${postId}`);
  console.log(`Image Path: ${imagePathInDb}`);
  console.log(`\n📱 Test in Browser:`);
  console.log(`   URL: http://localhost:3004/posts/${postId}`);
  console.log(`\n🔗 Image URLs to test:`);
  console.log(`   Relative (should work): ${imagePathInDb}`);
  console.log(`   Gateway: http://localhost:3000${imagePathInDb}`);
  console.log(`   Nginx: http://localhost:3004${imagePathInDb}`);
  
  // Test all URLs
  console.log(`\n🧪 Testing image URLs...`);
  
  // Test relative URL through nginx
  try {
    const res1 = await axios.get(`http://localhost:3004${imagePathInDb}`, {
      responseType: 'arraybuffer',
      validateStatus: () => true
    });
    if (res1.status === 200) {
      console.log(`   ✓ Nginx URL works (${(res1.data.length / 1024).toFixed(2)} KB)`);
    } else {
      console.log(`   ✗ Nginx URL returned ${res1.status}`);
    }
  } catch (e) {
    console.log(`   ✗ Nginx URL error: ${e.message}`);
  }

  // Test gateway URL
  try {
    const res2 = await axios.get(`http://localhost:3000${imagePathInDb}`, {
      responseType: 'arraybuffer',
      validateStatus: () => true
    });
    if (res2.status === 200) {
      console.log(`   ✓ Gateway URL works (${(res2.data.length / 1024).toFixed(2)} KB)`);
    } else {
      console.log(`   ✗ Gateway URL returned ${res2.status}`);
    }
  } catch (e) {
    console.log(`   ✗ Gateway URL error: ${e.message}`);
  }

  console.log(`\n✅ The image should display in your browser now!`);
  console.log(`\nIf image doesn't show, check browser console for errors.`);
}

test().catch(console.error);

