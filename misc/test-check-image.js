const axios = require('axios');

const API_URL = 'http://localhost:3000/api/v1';

async function checkPost() {
  try {
    // Get a post with image
    const response = await axios.get(`${API_URL}/posts?page=1&limit=10`);
    const postsWithImages = response.data.posts.filter(p => p.image);
    
    if (postsWithImages.length === 0) {
      console.log('No posts with images found');
      return;
    }
    
    const post = postsWithImages[0];
    console.log('Post with image found:');
    console.log(`  Post ID: ${post._id}`);
    console.log(`  Title: ${post.title}`);
    console.log(`  Image field: ${post.image}`);
    console.log(`  Image type: ${typeof post.image}`);
    console.log(`  Full post data:`, JSON.stringify(post, null, 2));
    
    // Test image URL
    if (post.image) {
      const imageUrl = `http://localhost:3000${post.image}`;
      console.log(`\nTesting image URL: ${imageUrl}`);
      try {
        const imgRes = await axios.get(imageUrl, {
          responseType: 'arraybuffer',
          validateStatus: () => true
        });
        console.log(`  Status: ${imgRes.status}`);
        if (imgRes.status === 200) {
          console.log(`  ✓ Image accessible (${(imgRes.data.length / 1024).toFixed(2)} KB)`);
        }
      } catch (e) {
        console.log(`  ✗ Error: ${e.message}`);
      }
    }
  } catch (error) {
    console.error('Error:', error.response?.data || error.message);
  }
}

checkPost();

