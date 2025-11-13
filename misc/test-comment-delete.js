const axios = require('axios');

const API_URL = 'http://localhost:3000/api/v1';
let token1 = '';
let token2 = '';
let postId = '';
let commentId = '';

console.log('='.repeat(70));
console.log('TEST: Comment Deletion');
console.log('='.repeat(70));

async function test() {
  try {
    // Create User 1
    const timestamp1 = Date.now();
    const user1Res = await axios.post(`${API_URL}/users/register`, {
      username: `user1${timestamp1}`,
      email: `user1${timestamp1}@example.com`,
      password: 'test123',
      fullName: 'User 1'
    });
    token1 = user1Res.data.token;
    const userId1 = user1Res.data.user._id;
    console.log('✓ User 1 created:', userId1);

    // Create User 2
    const timestamp2 = Date.now();
    const user2Res = await axios.post(`${API_URL}/users/register`, {
      username: `user2${timestamp2}`,
      email: `user2${timestamp2}@example.com`,
      password: 'test123',
      fullName: 'User 2'
    });
    token2 = user2Res.data.token;
    const userId2 = user2Res.data.user._id;
    console.log('✓ User 2 created:', userId2);

    // User 1 creates a post
    const postRes = await axios.post(`${API_URL}/posts`, {
      title: 'Test Post for Comments',
      content: 'This is a test post for comment deletion testing.',
      tags: ['test'],
      status: 'published'
    }, {
      headers: { Authorization: `Bearer ${token1}` }
    });
    postId = postRes.data.post._id;
    console.log('✓ Post created:', postId);

    // User 2 creates a comment on User 1's post
    const commentRes = await axios.post(`${API_URL}/posts/${postId}/comments`, {
      content: 'This is a comment from User 2 that should be deletable by User 2.'
    }, {
      headers: { Authorization: `Bearer ${token2}` }
    });
    commentId = commentRes.data.comment._id;
    console.log('✓ Comment created:', commentId);
    console.log('   Comment authorId:', commentRes.data.comment.authorId);
    console.log('   User 2 userId:', userId2);
    console.log('   Match:', commentRes.data.comment.authorId === userId2);

    // Get comments to see the structure
    const commentsRes = await axios.get(`${API_URL}/posts/${postId}/comments`);
    console.log('\n📋 Comments structure:');
    commentsRes.data.comments.forEach(c => {
      console.log(`   Comment ID: ${c._id}`);
      console.log(`   Author ID: ${c.authorId} (type: ${typeof c.authorId})`);
      console.log(`   Author Username: ${c.authorUsername}`);
    });

    // User 2 tries to delete their own comment
    console.log('\n🗑️  User 2 attempting to delete their own comment...');
    try {
      const deleteRes = await axios.delete(`${API_URL}/posts/${postId}/comments/${commentId}`, {
        headers: { Authorization: `Bearer ${token2}` }
      });
      console.log('✅ Comment deleted successfully!');
      console.log('   Response:', deleteRes.data);
    } catch (deleteErr) {
      console.log('❌ Delete failed!');
      console.log('   Status:', deleteErr.response?.status);
      console.log('   Error:', JSON.stringify(deleteErr.response?.data, null, 2));
    }

    // Verify comment is deleted
    const commentsAfterRes = await axios.get(`${API_URL}/posts/${postId}/comments`);
    console.log('\n📋 Comments after deletion:', commentsAfterRes.data.comments.length);

    // Test: User 1 tries to delete User 2's comment (should fail)
    console.log('\n🚫 User 1 attempting to delete User 2\'s comment (should fail)...');
    try {
      await axios.delete(`${API_URL}/posts/${postId}/comments/${commentId}`, {
        headers: { Authorization: `Bearer ${token1}` }
      });
      console.log('❌ ERROR: User 1 was able to delete User 2\'s comment!');
    } catch (deleteErr) {
      if (deleteErr.response?.status === 404) {
        console.log('✓ Comment already deleted (expected)');
      } else if (deleteErr.response?.status === 403) {
        console.log('✓ Correctly prevented User 1 from deleting User 2\'s comment');
      } else {
        console.log('⚠ Unexpected error:', deleteErr.response?.status);
      }
    }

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

