const { createProxyMiddleware } = require('http-proxy-middleware');
const CircuitBreaker = require('opossum');
const axios = require('axios');
const logger = require('./logger');

const circuitBreakerOptions = {
  timeout: 10000,
  errorThresholdPercentage: 50,
  resetTimeout: 30000,
  rollingCountTimeout: 10000,
  rollingCountBuckets: 10
};

const createProxy = (target, serviceName) => {
  // health-check circuit (optional — logs when a service is flapping)
  const healthCheckBreaker = new CircuitBreaker(async () => {
    const res = await axios.get(`${target}/health`, { timeout: 5000 });
    return res.status === 200;
  }, circuitBreakerOptions);

  healthCheckBreaker.on('open', () => logger.warn(`Circuit breaker OPEN for ${serviceName}`));
  healthCheckBreaker.on('halfOpen', () => logger.info(`Circuit breaker HALF-OPEN for ${serviceName}`));
  healthCheckBreaker.on('close', () => logger.info(`Circuit breaker CLOSED for ${serviceName}`));

  return createProxyMiddleware({
    target,
    changeOrigin: true,
    secure: false,
    xfwd: true,
    ws: false,
    // ⚠️ Do NOT rewrite /api/v1 — it already matches on both sides.
    // pathRewrite removed on purpose.

    onProxyReq: (proxyReq, req) => {
      // forward tracing + auth explicitly (http-proxy normally keeps them, this is belt & braces)
      if (req.requestId) proxyReq.setHeader('X-Request-ID', req.requestId);
      if (req.headers.authorization) proxyReq.setHeader('Authorization', req.headers.authorization);

      // If the request has a JSON body already parsed (we avoid parsing before proxy, but just in case):
      if (req.body && typeof req.body === 'object') {
        const bodyData = JSON.stringify(req.body);
        proxyReq.setHeader('Content-Type', 'application/json');
        proxyReq.setHeader('Content-Length', Buffer.byteLength(bodyData));
        proxyReq.write(bodyData);
      }

      logger.info('Proxying request', {
        method: req.method,
        originalUrl: req.originalUrl,
        path: req.path,
        target,
        service: serviceName,
        requestId: req.requestId
      });
    },

    onProxyRes: (proxyRes, req, res) => {
      if (proxyRes.headers['x-request-id']) {
        res.setHeader('X-Request-ID', proxyRes.headers['x-request-id']);
      }
      logger.info('Proxy response', {
        method: req.method,
        path: req.path,
        status: proxyRes.statusCode,
        service: serviceName,
        requestId: req.requestId
      });
    },

    onError: (err, req, res) => {
      logger.error('Proxy error', {
        error: err.message,
        code: err.code,
        path: req.path,
        target,
        service: serviceName,
        requestId: req.requestId
      });
      if (!res.headersSent) {
        res.status(503).json({
          error: 'Service Unavailable',
          message: `${serviceName} is temporarily unavailable`,
          requestId: req.requestId
        });
      }
    },

    timeout: 30000,
    proxyTimeout: 30000
  });
};

module.exports = { createProxy };
