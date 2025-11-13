const axios = require('axios');

const API_URL = process.env.API_URL || 'http://localhost:3000/api/v1';
const CONCURRENT_REQUESTS = 10;
const REQUESTS_PER_ENDPOINT = 50;

let metrics = {
  totalRequests: 0,
  successfulRequests: 0,
  failedRequests: 0,
  responseTimes: [],
  errors: []
};

function logMetrics() {
  const avgResponseTime = metrics.responseTimes.length > 0
    ? metrics.responseTimes.reduce((a, b) => a + b, 0) / metrics.responseTimes.length
    : 0;
  const minResponseTime = metrics.responseTimes.length > 0
    ? Math.min(...metrics.responseTimes)
    : 0;
  const maxResponseTime = metrics.responseTimes.length > 0
    ? Math.max(...metrics.responseTimes)
    : 0;

  console.log('\n' + '='.repeat(50));
  console.log('Load Test Results');
  console.log('='.repeat(50));
  console.log(`Total Requests: ${metrics.totalRequests}`);
  console.log(`Successful: ${metrics.successfulRequests}`);
  console.log(`Failed: ${metrics.failedRequests}`);
  console.log(`Success Rate: ${((metrics.successfulRequests / metrics.totalRequests) * 100).toFixed(2)}%`);
  console.log(`Average Response Time: ${avgResponseTime.toFixed(2)}ms`);
  console.log(`Min Response Time: ${minResponseTime.toFixed(2)}ms`);
  console.log(`Max Response Time: ${maxResponseTime.toFixed(2)}ms`);
  
  if (metrics.errors.length > 0) {
    console.log('\nErrors:');
    const errorCounts = {};
    metrics.errors.forEach(error => {
      errorCounts[error] = (errorCounts[error] || 0) + 1;
    });
    Object.entries(errorCounts).forEach(([error, count]) => {
      console.log(`  ${error}: ${count}`);
    });
  }
}

async function makeRequest(url, options = {}) {
  const startTime = Date.now();
  try {
    const response = await axios.get(url, { timeout: 10000, ...options });
    const responseTime = Date.now() - startTime;
    metrics.totalRequests++;
    metrics.successfulRequests++;
    metrics.responseTimes.push(responseTime);
    return { success: true, responseTime };
  } catch (error) {
    const responseTime = Date.now() - startTime;
    metrics.totalRequests++;
    metrics.failedRequests++;
    metrics.responseTimes.push(responseTime);
    const errorMessage = error.response?.status 
      ? `HTTP ${error.response.status}` 
      : error.message;
    metrics.errors.push(errorMessage);
    return { success: false, responseTime, error: errorMessage };
  }
}

async function runConcurrentRequests(url, count) {
  const promises = [];
  for (let i = 0; i < count; i++) {
    promises.push(makeRequest(url));
  }
  return Promise.all(promises);
}

async function runLoadTests() {
  console.log('Running Load Tests...\n');
  console.log(`API URL: ${API_URL}`);
  console.log(`Concurrent Requests: ${CONCURRENT_REQUESTS}`);
  console.log(`Requests Per Endpoint: ${REQUESTS_PER_ENDPOINT}\n`);

  // Test 1: Health Check
  console.log('Testing Health Check endpoint...');
  await runConcurrentRequests(`${API_URL.replace('/api/v1', '')}/health`, REQUESTS_PER_ENDPOINT);

  // Test 2: Get Posts
  console.log('Testing Get Posts endpoint...');
  await runConcurrentRequests(`${API_URL}/posts`, REQUESTS_PER_ENDPOINT);

  // Test 3: Get Post By ID (if posts exist)
  try {
    const postsResponse = await axios.get(`${API_URL}/posts`, { timeout: 5000 });
    if (postsResponse.data.posts && postsResponse.data.posts.length > 0) {
      const postId = postsResponse.data.posts[0]._id;
      console.log('Testing Get Post By ID endpoint...');
      await runConcurrentRequests(`${API_URL}/posts/${postId}`, REQUESTS_PER_ENDPOINT);
    }
  } catch (error) {
    console.log('Skipping Get Post By ID test (no posts available)');
  }

  // Test 4: Get Comments (if posts exist)
  try {
    const postsResponse = await axios.get(`${API_URL}/posts`, { timeout: 5000 });
    if (postsResponse.data.posts && postsResponse.data.posts.length > 0) {
      const postId = postsResponse.data.posts[0]._id;
      console.log('Testing Get Comments endpoint...');
      await runConcurrentRequests(`${API_URL}/posts/${postId}/comments`, REQUESTS_PER_ENDPOINT);
    }
  } catch (error) {
    console.log('Skipping Get Comments test (no posts available)');
  }

  // Display results
  logMetrics();

  // Determine if tests passed (success rate > 90%)
  const successRate = (metrics.successfulRequests / metrics.totalRequests) * 100;
  if (successRate >= 90) {
    console.log('\n✓ Load tests passed!');
    process.exit(0);
  } else {
    console.log('\n✗ Load tests failed (success rate < 90%)');
    process.exit(1);
  }
}

runLoadTests().catch(error => {
  console.error('Load tests failed with error:', error);
  process.exit(1);
});

