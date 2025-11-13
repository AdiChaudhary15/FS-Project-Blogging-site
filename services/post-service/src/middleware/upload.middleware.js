const multer = require('multer');
const path = require('path');
const fs = require('fs');
const logger = require('../utils/logger');

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, '../../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Configure storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    // Generate unique filename: timestamp-random-originalname
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    const name = path.basename(file.originalname, ext).replace(/[^a-zA-Z0-9]/g, '-');
    cb(null, `${name}-${uniqueSuffix}${ext}`);
  }
});

// File filter - only allow images
const fileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|gif|webp/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);

  if (mimetype && extname) {
    return cb(null, true);
  } else {
    cb(new Error('Only image files are allowed (jpeg, jpg, png, gif, webp)'));
  }
};

// Configure multer
const upload = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB max file size
  },
  fileFilter: fileFilter
});

// Middleware for single image upload
const uploadImage = upload.single('image');

// Error handling wrapper
const handleUpload = (req, res, next) => {
  uploadImage(req, res, (err) => {
    if (err) {
      logger.error('File upload error', {
        error: err.message,
        requestId: req.requestId
      });

      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return res.status(400).json({
            error: 'File too large',
            message: 'Image size must be less than 5MB'
          });
        }
        return res.status(400).json({
          error: 'Upload error',
          message: err.message
        });
      }

      return res.status(400).json({
        error: 'Invalid file',
        message: err.message
      });
    }

    // If file was uploaded, store the path
    if (req.file) {
      // Store relative path that can be served via API
      req.body.image = `/uploads/${req.file.filename}`;
      logger.info('File uploaded successfully', {
        filename: req.file.filename,
        size: req.file.size,
        requestId: req.requestId
      });
    }

    next();
  });
};

module.exports = {
  handleUpload,
  upload
};

