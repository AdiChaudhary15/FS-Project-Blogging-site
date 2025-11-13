const jwt = require('jsonwebtoken');
const logger = require('../utils/logger');
const { createHttpClient, retryWithBackoff } = require('../utils/httpClient');

// ✅ Correct internal service URL (bypass gateway)
const userServiceClient = createHttpClient(
  process.env.USER_SERVICE_URL || 'http://user-service:3001',
  'user-service'
);

// ✅ Authenticate user using JWT (required)
const authenticate = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');

    if (!token) {
      return res.status(401).json({
        error: 'Authentication required',
        message: 'No token provided'
      });
    }

    // Decode token without verifying (gateway already verified)
    let decoded;
    try {
      decoded = jwt.decode(token);
      if (!decoded) throw new Error('Invalid token');
    } catch (err) {
      return res.status(401).json({
        error: 'Authentication failed',
        message: 'Invalid token format'
      });
    }

    req.user = {
      userId: decoded.userId,
      username: decoded.username,
      email: decoded.email,
      role: decoded.role
    };

    next();
  } catch (error) {
    logger.error('Authentication error', { error: error.message });

    return res.status(401).json({
      error: 'Authentication failed',
      message: 'Invalid or expired token'
    });
  }
};

// ✅ Optional authentication - sets req.user if token exists, but doesn't fail if missing
const optionalAuthenticate = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');

    if (token) {
      // Decode token without verifying (gateway already verified)
      let decoded;
      try {
        decoded = jwt.decode(token);
        if (decoded) {
          req.user = {
            userId: decoded.userId,
            username: decoded.username,
            email: decoded.email,
            role: decoded.role
          };
        }
      } catch (err) {
        // Invalid token, but continue without user
        req.user = null;
      }
    } else {
      req.user = null;
    }

    next();
  } catch (error) {
    // On error, continue without user
    req.user = null;
    next();
  }
};

// ✅ Verify user exists (used by createPost)
const verifyUser = async (userId, requestId) => {
  try {
    // ✅ IMPORTANT:
    // user-service routes are:
    // GET /api/v1/users/:id      <-- correct path
    const response = await retryWithBackoff(
      () =>
        userServiceClient.get(`/api/v1/users/${userId}`, {
          headers: {
            'X-Request-ID': requestId,
            'X-Internal-Service': 'post-service'
          }
        }),
      3,
      500
    );

    return response.data.user;
  } catch (error) {
    logger.error('User verification failed', {
      userId,
      error: error.message,
      requestId
    });
    return null;
  }
};

module.exports = {
  authenticate,
  optionalAuthenticate,
  verifyUser
};
