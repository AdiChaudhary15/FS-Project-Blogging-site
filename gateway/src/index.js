const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const logger = require('./utils/logger');
const { requestIdMiddleware, errorHandler } = require('./middleware');
const { authenticate } = require('./middleware/auth.middleware');
const { createProxy } = require('./utils/proxy');
const healthRoutes = require('./routes/health.routes');
const metricsRoutes = require('./routes/metrics.routes');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Debug: every request into gateway
app.use((req, _res, next) => {
  console.log('➡️  GATEWAY RECEIVED:', req.method, req.originalUrl);
  next();
});

// Security
app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3004',
  credentials: true,
  exposedHeaders: ['Content-Type', 'Content-Length']
}));

// Rate limiter for API
app.use('/api/v1/', rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  message: 'Too many requests from this IP, try later.'
}));

// Trace
app.use(requestIdMiddleware);

// Structured logs
app.use((req, _res, next) => {
  logger.info('Incoming request', {
    method: req.method,
    path: req.path,
    ip: req.ip,
    requestId: req.requestId
  });
  next();
});

// Health & metrics
app.use('/health', healthRoutes);
app.use('/metrics', metricsRoutes);

// API Version headers
app.use('/api/v1', (req, res, next) => {
  res.setHeader('X-API-Version', 'v1');
  res.setHeader('X-API-Deprecated', 'false');
  next();
});

// Build Proxies
const userServiceProxy = createProxy(
  process.env.USER_SERVICE_URL || 'http://user-service:3001',
  'user-service'
);

const postServiceProxy = createProxy(
  process.env.POST_SERVICE_URL || 'http://post-service:3002',
  'post-service'
);

const commentServiceProxy = createProxy(
  process.env.COMMENT_SERVICE_URL || 'http://comment-service:3003',
  'comment-service'
);

// --------------------
// ✅ ROUTE WIRING
// --------------------

// ✅ USER SERVICE
app.use('/api/v1/users/register', userServiceProxy);
app.use('/api/v1/users/login', userServiceProxy);
// Public: GET user profile by ID (for viewing other users' profiles)
app.get('/api/v1/users/:id', userServiceProxy);
// Protected: profile management and other user operations
app.use('/api/v1/users', authenticate, userServiceProxy);

// ✅ COMMENT SERVICE (order matters: comments before posts)
// GET comments is public, POST/PUT/DELETE require auth (handled by comment-service)
app.use('/api/v1/posts/:postId/comments', commentServiceProxy);

// ✅ POST SERVICE - Public GET routes, protected POST/PUT/DELETE
// Note: Post service handles auth internally for protected routes
app.use('/api/v1/posts', postServiceProxy);

// ✅ Serve uploaded images from post-service
app.use('/uploads', postServiceProxy);

// ✅ Root
app.get('/', (_req, res) => {
  res.json({
    service: 'api-gateway',
    version: '1.0.0',
    status: 'running',
    endpoints: {
      users: '/api/v1/users',
      posts: '/api/v1/posts',
      comments: '/api/v1/posts/:postId/comments'
    }
  });
});

// ✅ 404 Handler
app.use((req, res) => {
  res.status(404).json({
    error: 'Not Found',
    message: `Route ${req.method} ${req.path} not found`
  });
});

// ✅ Error handler
app.use(errorHandler);

// ✅ Start server
app.listen(PORT, () => {
  logger.info(`API Gateway running on port ${PORT}`, {
    port: PORT,
    env: process.env.NODE_ENV,
    userService: process.env.USER_SERVICE_URL || 'http://user-service:3001',
    postService: process.env.POST_SERVICE_URL || 'http://post-service:3002',
    commentService: process.env.COMMENT_SERVICE_URL || 'http://comment-service:3003'
  });
});

// ✅ Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  process.exit(0);
});

module.exports = app;
