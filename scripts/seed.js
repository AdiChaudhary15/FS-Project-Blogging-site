const axios = require('axios');

const API_URL = process.env.API_URL || 'http://localhost:3000/api/v1';

// Create axios instance with better connection settings
const api = axios.create({
  baseURL: API_URL,
  timeout: 30000, // 30 seconds
  headers: {
    'Connection': 'keep-alive',
    'Content-Type': 'application/json'
  },
  httpAgent: new (require('http').Agent)({ keepAlive: true }),
  httpsAgent: new (require('https').Agent)({ keepAlive: true })
});

// Helper function to retry requests
async function retryRequest(fn, maxRetries = 3, delay = 2000) {
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (error) {
      if (i === maxRetries - 1) throw error;
      console.log(`  Retrying... (attempt ${i + 1}/${maxRetries})`);
      await new Promise(resolve => setTimeout(resolve, delay * (i + 1)));
    }
  }
}

// Wait for API to be ready
async function waitForAPI() {
  console.log('Waiting for API to be ready...');
  for (let i = 0; i < 10; i++) {
    try {
      const response = await axios.get(API_URL.replace('/api/v1', '/health'), { timeout: 5000 });
      if (response.status === 200) {
        console.log('✓ API is ready!\n');
        return true;
      }
    } catch (error) {
      if (i < 9) {
        process.stdout.write('.');
        await new Promise(resolve => setTimeout(resolve, 2000));
      } else {
        console.log('\n⚠ API might not be ready, but continuing anyway...\n');
        return false;
      }
    }
  }
  return false;
}

// Seed data
const users = [
  {
    username: 'admin',
    email: 'admin@example.com',
    password: 'admin123',
    fullName: 'Admin User',
    role: 'admin'
  },
  {
    username: 'johndoe',
    email: 'john@example.com',
    password: 'password123',
    fullName: 'John Doe'
  },
  {
    username: 'janedoe',
    email: 'jane@example.com',
    password: 'password123',
    fullName: 'Jane Doe'
  }
];

const posts = [
  {
    title: 'Welcome to the Microservices Blogging Platform',
    content: 'This is a comprehensive microservices-based blogging platform built with Node.js, Express, MongoDB, and React. It demonstrates best practices in microservices architecture including service decomposition, API Gateway, service discovery, and resilience patterns.',
    tags: ['microservices', 'architecture', 'nodejs'],
    status: 'published'
  },
  {
    title: 'Understanding Service Decomposition',
    content: 'Service decomposition is a critical aspect of microservices architecture. It involves breaking down a monolithic application into smaller, independently deployable services. Each service should have a well-defined domain and own its data.',
    tags: ['microservices', 'architecture', 'design'],
    status: 'published'
  },
  {
    title: 'API Gateway Pattern',
    content: 'The API Gateway serves as a single entry point for all client requests. It handles routing, authentication, rate limiting, and request logging. This pattern simplifies client interactions and provides a centralized point for cross-cutting concerns.',
    tags: ['api-gateway', 'patterns', 'architecture'],
    status: 'published'
  }
];

async function seed() {
  console.log('Starting seed process...\n');

  try {
    // Wait for API to be ready
    await waitForAPI();

    // Register users and get tokens
    const tokens = {};
    for (const user of users) {
      try {
        const response = await retryRequest(() => api.post('/users/register', user));
        tokens[user.email] = response.data.token;
        console.log(`✓ Registered user: ${user.username}`);
      } catch (error) {
        if (error.response?.status === 409) {
          // User already exists, try to login
          try {
            const loginResponse = await retryRequest(() => api.post('/users/login', {
              email: user.email,
              password: user.password
            }));
            tokens[user.email] = loginResponse.data.token;
            console.log(`✓ Logged in existing user: ${user.username}`);
          } catch (loginError) {
            console.error(`✗ Failed to login user ${user.username}:`, loginError.message);
          }
        } else {
          console.error(`✗ Failed to register user ${user.username}:`, error.message || error.code);
        }
      }
    }

    // Create posts
    const adminToken = tokens['admin@example.com'];
    if (adminToken) {
      for (const post of posts) {
        try {
          await retryRequest(() => api.post(
            '/posts',
            post,
            {
              headers: {
                Authorization: `Bearer ${adminToken}`
              }
            }
          ));
          console.log(`✓ Created post: ${post.title}`);
        } catch (error) {
          console.error(`✗ Failed to create post ${post.title}:`, error.message || error.code);
        }
      }
    } else {
      console.log('⚠ No admin token available, skipping post creation');
    }

    // Get posts and create comments
    try {
      const postsResponse = await retryRequest(() => api.get('/posts'));
      const createdPosts = postsResponse.data.posts;

      if (createdPosts && createdPosts.length > 0) {
        const johnToken = tokens['john@example.com'];
        if (johnToken) {
          try {
            const comment = {
              content: 'Great post! This is very informative.'
            };
            await retryRequest(() => api.post(
              `/posts/${createdPosts[0]._id}/comments`,
              comment,
              {
                headers: {
                  Authorization: `Bearer ${johnToken}`
                }
              }
            ));
            console.log(`✓ Created comment on post: ${createdPosts[0].title}`);
          } catch (error) {
            console.error(`✗ Failed to create comment:`, error.message || error.code);
          }
        } else {
          console.log('⚠ No user token available, skipping comment creation');
        }
      } else {
        console.log('⚠ No posts found, skipping comment creation');
      }
    } catch (error) {
      console.error(`✗ Failed to get posts:`, error.message || error.code);
    }

    console.log('\n✓ Seed process completed successfully!');
  } catch (error) {
    console.error('\n✗ Seed process failed:', error.message);
    process.exit(1);
  }
}

seed();

