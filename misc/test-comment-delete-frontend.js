const axios = require('axios');

const API_URL = 'http://localhost:3000/api/v1';
let token1 = '';
let token2 = '';
let postId = '';
let commentId = '';

console.log('='.repeat(70));
console.log('TEST: Comment Deletion - Frontend Logic');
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
    console.log('✓ User 1 created');
    console.log('   User object:', JSON.stringify(user1Res.data.user, null, 2));
    console.log('   User _id:', userId1);
    console.log('   User userId:', user1Res.data.user.userId);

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
    console.log('\n✓ User 2 created');
    console.log('   User object:', JSON.stringify(user2Res.data.user, null, 2));
    console.log('   User _id:', userId2);
    console.log('   User userId:', user2Res.data.user.userId);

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
    console.log('\n✓ Post created:', postId);

    // User 2 creates a comment on User 1's post
    const commentRes = await axios.post(`${API_URL}/posts/${postId}/comments`, {
      content: 'This is a comment from User 2 that should be deletable by User 2.'
    }, {
      headers: { Authorization: `Bearer ${token2}` }
    });
    commentId = commentRes.data.comment._id;
    console.log('\n✓ Comment created:', commentId);
    console.log('   Comment authorId:', commentRes.data.comment.authorId);

    // Get comments to see the structure
    const commentsRes = await axios.get(`${API_URL}/posts/${postId}/comments`);
    console.log('\n📋 Comments:');
    commentsRes.data.comments.forEach(c => {
      console.log(`   Comment ID: ${c._id}`);
      console.log(`   Author ID: ${c.authorId}`);
      console.log(`   Author Username: ${c.authorUsername}`);
    });

    // Simulate frontend logic
    console.log('\n🔍 Frontend Logic Check:');
    const user2 = user2Res.data.user;
    const comment = commentsRes.data.comments[0];
    
    console.log('   user._id:', user2._id);
    console.log('   user.userId:', user2.userId);
    console.log('   comment.authorId:', comment.authorId);
    
    // Old logic (broken)
    const canDeleteOld = user2 && (user2.userId === comment.authorId || user2.role === 'admin');
    console.log('   Old logic (user.userId):', canDeleteOld);
    
    // New logic (fixed)
    const canDeleteNew = user2 && ((user2._id || user2.userId) === comment.authorId || user2.role === 'admin');
    console.log('   New logic (user._id || user.userId):', canDeleteNew);

    // User 2 tries to delete their own comment
    console.log('\n🗑️  User 2 attempting to delete their own comment...');
    try {
      const deleteRes = await axios.delete(`${API_URL}/posts/${postId}/comments/${commentId}`, {
        headers: { Authorization: `Bearer ${token2}` }
      });
      console.log('✅ Comment deleted successfully!');
    } catch (deleteErr) {
      console.log('❌ Delete failed!');
      console.log('   Status:', deleteErr.response?.status);
      console.log('   Error:', JSON.stringify(deleteErr.response?.data, null, 2));
    }

    console.log('\n✅ Test complete!');
    console.log('\nThe frontend should now correctly show the delete button for your own comments.');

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

