const express = require('express');
const connectDB = require('./config/db');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const logger = require('./utils/logger');
const { requestIdMiddleware, errorHandler } = require('./middleware');
const postRoutes = require('./routes/post.routes');
const healthRoutes = require('./routes/health.routes');
const metricsRoutes = require('./routes/metrics.routes');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3002;

// Trust proxy (needed when behind a reverse proxy/gateway)
app.set('trust proxy', true);

// Security middleware
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));
app.use(cors({
  origin: '*', // Allow all origins for image requests
  credentials: false
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: 'Too many requests from this IP, please try again later.'
});
app.use('/api/v1/', limiter);

// Body parsing middleware
// Note: express.json() and express.urlencoded() automatically skip multipart/form-data
// Multer will handle multipart requests in the routes
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Request ID middleware for tracing
app.use(requestIdMiddleware);

// Request logging
app.use((req, res, next) => {
  logger.info('Incoming request', {
    method: req.method,
    path: req.path,
    ip: req.ip,
    requestId: req.requestId
  });
  next();
});

app.use((req, res, next) => {
  console.log("📩 POST-SERVICE RECEIVED:", req.method, req.originalUrl);
  next();
});

// Serve uploaded images statically
const path = require('path');
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Routes
app.use('/health', healthRoutes);
app.use('/metrics', metricsRoutes);
app.use('/api/v1/posts', postRoutes);

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    service: 'post-service',
    version: '1.0.0',
    status: 'running'
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    error: 'Not Found',
    message: `Route ${req.method} ${req.path} not found`
  });
});

// Error handler
app.use(errorHandler);

// Connect to MongoDB and start server
connectDB()
  .then(() => {
    app.listen(PORT, () => {
      logger.info(`Post Service running on port ${PORT}`, { port: PORT, env: process.env.NODE_ENV });
    });
  })
  .catch((error) => {
    logger.error('MongoDB connection error', { error: error.message });
    process.exit(1);
  });

module.exports = app;
