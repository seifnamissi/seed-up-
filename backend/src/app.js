const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');
const multer = require('multer');
const fs = require('fs');
const { env } = require('./config/env');
const { limiter } = require('./middleware/rateLimit');
const { apiRouter } = require('./routes');
const { errorHandler } = require('./middleware/errorHandler');

const app = express();

// Ensure uploads directory exists
const uploadDir = process.env.VERCEL
  ? path.join(require('os').tmpdir(), 'seedup-uploads')
  : path.join(__dirname, '../uploads');
try {
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
    console.log('Created uploads directory:', uploadDir);
  }
} catch (error) {
  console.warn('Upload directory unavailable:', error.message);
}

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: env.CORS_ORIGIN === '*' ? true : env.CORS_ORIGIN.split(','), credentials: true }));
app.use(morgan('dev'));

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../uploads');
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  },
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    // Accept only image files
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  },
});

app.use((req, res, next) => {
  // Skip global multer for endpoints with their own multer middleware
  if (req.path === '/kyc/upload' || req.path === '/projects/upload-document') return next();
  // Apply multer only for multipart/form-data requests
  if (req.is('multipart/form-data')) {
    console.log('Processing multipart request for:', req.path);
    return upload.single('image')(req, res, (err) => {
      if (err) {
        console.error('Multer error:', err);
        return res.status(400).json({ error: err.message || 'File upload failed' });
      }
      if (req.file) {
        console.log('✓ File received:', {
          fieldname: req.file.fieldname,
          filename: req.file.filename,
          size: req.file.size,
          path: req.file.path
        });
      } else {
        console.log('✗ No file received in request');
      }
      next();
    });
  }
  next();
});

// Serve static files from uploads directory
app.use('/uploads', express.static(uploadDir));

// Stripe webhook must receive raw body
app.use('/webhooks/stripe', express.raw({ type: 'application/json' }));

app.use((req, res, next) => {
	if (req.originalUrl === '/webhooks/stripe') return next();
	return express.json({ limit: '2mb' })(req, res, next);
});
app.use(limiter);

// Routes API accessibles directement ou préfixées /api sur Vercel
app.use(apiRouter);
app.use('/api', apiRouter);

// Disable cache for API responses to ensure fresh data
app.use((req, res, next) => {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.set('Pragma', 'no-cache');
  res.set('Expires', '0');
  next();
});

app.use(errorHandler);

module.exports = { app };
