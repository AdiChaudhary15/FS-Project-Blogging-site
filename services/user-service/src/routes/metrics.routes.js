const express = require('express');
const router = express.Router();

// Simple metrics endpoint
router.get('/', (req, res) => {
  const metrics = {
    service: 'user-service',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    memory: {
      heapUsed: process.memoryUsage().heapUsed,
      heapTotal: process.memoryUsage().heapTotal,
      external: process.memoryUsage().external,
      rss: process.memoryUsage().rss
    },
    cpu: process.cpuUsage(),
    nodeVersion: process.version,
    platform: process.platform
  };

  res.json(metrics);
});

module.exports = router;

