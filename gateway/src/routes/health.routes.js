const express = require('express');
const router = express.Router();
const axios = require('axios');

const services = {
  user: process.env.USER_SERVICE_URL || 'http://localhost:3001',
  post: process.env.POST_SERVICE_URL || 'http://localhost:3002',
  comment: process.env.COMMENT_SERVICE_URL || 'http://localhost:3003'
};

router.get('/', async (req, res) => {
  const healthCheck = {
    service: 'api-gateway',
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    memory: {
      used: Math.round(process.memoryUsage().heapUsed / 1024 / 1024) + 'MB',
      total: Math.round(process.memoryUsage().heapTotal / 1024 / 1024) + 'MB'
    },
    services: {}
  };

  // Check downstream services
  const serviceChecks = await Promise.allSettled(
    Object.entries(services).map(async ([name, url]) => {
      try {
        const response = await axios.get(`${url}/health`, { timeout: 3000 });
        return { name, status: 'healthy', data: response.data };
      } catch (error) {
        return { name, status: 'unhealthy', error: error.message };
      }
    })
  );

  serviceChecks.forEach((result, index) => {
    const serviceName = Object.keys(services)[index];
    healthCheck.services[serviceName] = result.status === 'fulfilled' 
      ? result.value 
      : { status: 'unhealthy', error: result.reason?.message || 'Unknown error' };
  });

  // Determine overall status
  const allHealthy = Object.values(healthCheck.services).every(
    service => service.status === 'healthy'
  );
  healthCheck.status = allHealthy ? 'healthy' : 'degraded';

  const statusCode = healthCheck.status === 'healthy' ? 200 : 503;
  res.status(statusCode).json(healthCheck);
});

module.exports = router;

