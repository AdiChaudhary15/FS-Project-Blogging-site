const jwt = require('jsonwebtoken');
const logger = require('../utils/logger');

// Verify JWT token
const authenticate = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({
        error: 'Authentication required',
        message: 'No token provided'
      });
    }

    // Verify token
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
    } catch (error) {
      logger.warn('Token verification failed', {
        error: error.message,
        requestId: req.requestId
      });
      return res.status(401).json({
        error: 'Authentication failed',
        message: 'Invalid or expired token'
      });
    }

    // Attach user info to request
    req.user = {
      userId: decoded.userId,
      username: decoded.username,
      email: decoded.email,
      role: decoded.role
    };

    logger.debug('User authenticated', {
      userId: decoded.userId,
      username: decoded.username,
      requestId: req.requestId
    });

    next();
  } catch (error) {
    logger.error('Authentication error', {
      error: error.message,
      requestId: req.requestId
    });
    return res.status(401).json({
      error: 'Authentication failed',
      message: 'Invalid or expired token'
    });
  }
};

module.exports = {
  authenticate
};
