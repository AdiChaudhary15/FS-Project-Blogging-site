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

    // Decode token (gateway validates, we just decode)
    let decoded;
    try {
      decoded = jwt.decode(token);
      if (!decoded) {
        throw new Error('Invalid token');
      }
    } catch (error) {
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

module.exports = {
  authenticate
};

