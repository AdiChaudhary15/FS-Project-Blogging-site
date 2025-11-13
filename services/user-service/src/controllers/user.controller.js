const jwt = require('jsonwebtoken');
const User = require('../models/User.model');
const logger = require('../utils/logger');

// Register new user
const register = async (req, res, next) => {
  try {
    const { username, email, password, fullName, bio } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({
      $or: [{ email }, { username }]
    });

    if (existingUser) {
      return res.status(409).json({
        error: 'User already exists',
        message: existingUser.email === email 
          ? 'Email already registered' 
          : 'Username already taken'
      });
    }

    // Create new user
    const user = new User({
      username,
      email,
      password,
      fullName,
      bio
    });

    await user.save();

    logger.info('User registered', {
      userId: user._id,
      username: user.username,
      requestId: req.requestId
    });

    // Generate JWT token
    const token = generateToken(user);

    res.status(201).json({
      message: 'User registered successfully',
      user: user.toPublicJSON(),
      token
    });
  } catch (error) {
    logger.error('Registration error', {
      error: error.message,
      requestId: req.requestId
    });
    next(error);
  }
};

// Login user
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Find user and include password for comparison
    const user = await User.findOne({ email }).select('+password');

    if (!user) {
      return res.status(401).json({
        error: 'Authentication failed',
        message: 'Invalid email or password'
      });
    }

    // Check if user is active
    if (!user.isActive) {
      return res.status(403).json({
        error: 'Account disabled',
        message: 'Your account has been disabled'
      });
    }

    // Compare password
    const isPasswordValid = await user.comparePassword(password);

    if (!isPasswordValid) {
      return res.status(401).json({
        error: 'Authentication failed',
        message: 'Invalid email or password'
      });
    }

    logger.info('User logged in', {
      userId: user._id,
      username: user.username,
      requestId: req.requestId
    });

    // Generate JWT token
    const token = generateToken(user);

    res.json({
      message: 'Login successful',
      user: user.toPublicJSON(),
      token
    });
  } catch (error) {
    logger.error('Login error', {
      error: error.message,
      requestId: req.requestId
    });
    next(error);
  }
};

// Get user profile
const getProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.userId);

    if (!user) {
      return res.status(404).json({
        error: 'User not found'
      });
    }

    res.json({
      user: user.toPublicJSON()
    });
  } catch (error) {
    logger.error('Get profile error', {
      error: error.message,
      requestId: req.requestId
    });
    next(error);
  }
};

// Get user by ID
const getUserById = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        error: 'User not found'
      });
    }

    res.json({
      user: user.toPublicJSON()
    });
  } catch (error) {
    logger.error('Get user by ID error', {
      error: error.message,
      requestId: req.requestId
    });
    next(error);
  }
};

// Update user profile
const updateProfile = async (req, res, next) => {
  try {
    const { fullName, bio, avatar } = req.body;
    const user = await User.findById(req.user.userId);

    if (!user) {
      return res.status(404).json({
        error: 'User not found'
      });
    }

    if (fullName !== undefined) user.fullName = fullName;
    if (bio !== undefined) user.bio = bio;
    if (avatar !== undefined) user.avatar = avatar;

    await user.save();

    logger.info('Profile updated', {
      userId: user._id,
      requestId: req.requestId
    });

    res.json({
      message: 'Profile updated successfully',
      user: user.toPublicJSON()
    });
  } catch (error) {
    logger.error('Update profile error', {
      error: error.message,
      requestId: req.requestId
    });
    next(error);
  }
};

// Generate JWT token
const generateToken = (user) => {
  const payload = {
    userId: user._id.toString(),
    username: user.username,
    email: user.email,
    role: user.role
  };

  return jwt.sign(
    payload,
    process.env.JWT_SECRET || 'your-secret-key',
    {
      expiresIn: process.env.JWT_EXPIRES_IN || '24h'
    }
  );
};

module.exports = {
  register,
  login,
  getProfile,
  getUserById,
  updateProfile
};

