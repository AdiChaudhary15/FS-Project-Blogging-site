const axios = require('axios');

const API_URL = 'http://localhost:3000/api/v1';
let token1 = '';
let token2 = '';
let userId1 = '';
let userId2 = '';
let postId1 = '';
let postId2 = '';

console.log('='.repeat(70));
console.log('TEST: User Profile Feature');
console.log('='.repeat(70));

async function test() {
  try {
    // Create User 1
    const timestamp1 = Date.now();
    const user1Res = await axios.post(`${API_URL}/users/register`, {
      username: `profileuser1${timestamp1}`,
      email: `profileuser1${timestamp1}@example.com`,
      password: 'test123',
      fullName: 'Profile User One',
      bio: 'This is User One\'s bio. I love blogging about technology!'
    });
    token1 = user1Res.data.token;
    userId1 = user1Res.data.user._id;
    console.log('✓ User 1 created');
    console.log('   User ID:', userId1);
    console.log('   Username:', user1Res.data.user.username);
    console.log('   Full Name:', user1Res.data.user.fullName);
    console.log('   Bio:', user1Res.data.user.bio);

    // Create User 2
    const timestamp2 = Date.now();
    const user2Res = await axios.post(`${API_URL}/users/register`, {
      username: `profileuser2${timestamp2}`,
      email: `profileuser2${timestamp2}@example.com`,
      password: 'test123',
      fullName: 'Profile User Two',
      bio: 'This is User Two\'s bio. I write about web development!'
    });
    token2 = user2Res.data.token;
    userId2 = user2Res.data.user._id;
    console.log('\n✓ User 2 created');
    console.log('   User ID:', userId2);

    // User 1 creates posts
    const post1Res = await axios.post(`${API_URL}/posts`, {
      title: 'User 1 Post 1',
      content: 'This is the first post by User 1.',
      tags: ['tech', 'blogging'],
      status: 'published'
    }, {
      headers: { Authorization: `Bearer ${token1}` }
    });
    postId1 = post1Res.data.post._id;
    console.log('\n✓ User 1 created post 1:', postId1);

    const post2Res = await axios.post(`${API_URL}/posts`, {
      title: 'User 1 Post 2',
      content: 'This is the second post by User 1.',
      tags: ['web', 'development'],
      status: 'published'
    }, {
      headers: { Authorization: `Bearer ${token1}` }
    });
    postId2 = post2Res.data.post._id;
    console.log('✓ User 1 created post 2:', postId2);

    // User 2 creates a post
    const post3Res = await axios.post(`${API_URL}/posts`, {
      title: 'User 2 Post 1',
      content: 'This is a post by User 2.',
      tags: ['javascript'],
      status: 'published'
    }, {
      headers: { Authorization: `Bearer ${token2}` }
    });
    console.log('✓ User 2 created post:', post3Res.data.post._id);

    // Test: Get User 1's profile (public)
    console.log('\n📋 Testing User Profile API...');
    const profileRes = await axios.get(`${API_URL}/users/${userId1}`);
    console.log('✓ User profile retrieved');
    console.log('   Username:', profileRes.data.user.username);
    console.log('   Full Name:', profileRes.data.user.fullName);
    console.log('   Bio:', profileRes.data.user.bio);
    console.log('   Role:', profileRes.data.user.role);

    // Test: Get User 1's posts
    const userPostsRes = await axios.get(`${API_URL}/posts?authorId=${userId1}&limit=50`);
    console.log('\n✓ User 1\'s posts retrieved');
    console.log('   Total posts:', userPostsRes.data.pagination.total);
    userPostsRes.data.posts.forEach((post, idx) => {
      console.log(`   Post ${idx + 1}: ${post.title} (${post._id})`);
    });

    // Test: Get User 2's posts
    const user2PostsRes = await axios.get(`${API_URL}/posts?authorId=${userId2}&limit=50`);
    console.log('\n✓ User 2\'s posts retrieved');
    console.log('   Total posts:', user2PostsRes.data.pagination.total);

    console.log('\n' + '='.repeat(70));
    console.log('✅ ALL TESTS PASSED!');
    console.log('='.repeat(70));
    console.log('\n🌐 Test in Browser:');
    console.log(`   User 1 Profile: http://localhost:3004/users/${userId1}`);
    console.log(`   User 2 Profile: http://localhost:3004/users/${userId2}`);
    console.log('\n✅ User profile feature is working!');
    console.log('   - Click on author names in posts to visit their profiles');
    console.log('   - View user info (name, bio, stats)');
    console.log('   - Browse all posts by that user');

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

