const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const morgan = require('morgan');
const mongoSanitize = require('express-mongo-sanitize');

const logger = require('./utils/logger');
const apiRoutes = require('./routes');
const { apiLimiter } = require('./middleware/rateLimiter');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

const app = express();

// Trust reverse proxy headers (required for rate-limit behind Vercel/proxies)
app.set('trust proxy', 1);

// Security HTTP headers
app.use(helmet());

// CORS configuration (strip trailing slashes so exact Origin header matches)
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:3000')
  .split(',')
  .map((u) => u.trim().replace(/\/+$/, ''))
  .filter(Boolean);
app.use(
  cors({
    origin: allowedOrigins.length === 1 ? allowedOrigins[0] : allowedOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// Body parsers
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Cookie parser for JWT in HTTP-only cookies
app.use(cookieParser());

// Data sanitization against NoSQL query injection
app.use(mongoSanitize());

// Lightweight XSS sanitization middleware
app.use((req, res, next) => {
  const sanitizeValue = (val) => {
    if (typeof val === 'string') {
      return val.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '').trim();
    }
    if (typeof val === 'object' && val !== null) {
      for (const k in val) {
        val[k] = sanitizeValue(val[k]);
      }
    }
    return val;
  };
  if (req.body) req.body = sanitizeValue(req.body);
  if (req.query) req.query = sanitizeValue(req.query);
  if (req.params) req.params = sanitizeValue(req.params);
  next();
});

// Apply general API rate limiter
app.use('/api', apiLimiter);

// HTTP request logger via Morgan streaming to Winston
app.use(
  morgan(':method :url :status :res[content-length] - :response-time ms', {
    stream: logger.stream,
    // Do not log test routes if automated tests run in future
    skip: () => process.env.NODE_ENV === 'test',
  })
);

// Root info route
app.get('/', (req, res) => {
  const mongoose = require('mongoose');
  return res.status(200).json({
    success: true,
    message: 'VOLUNTECH API is running',
    health: '/api/v1/health',
    dbReadyState: mongoose.connection.readyState,
  });
});

// On Vercel serverless, lazily connect to MongoDB per cold start for API routes
if (process.env.VERCEL) {
  const mongoose = require('mongoose');
  const connectDB = require('./config/db');
  app.use('/api/v1', async (req, res, next) => {
    if (req.path === '/health') return next();
    try {
      if (mongoose.connection.readyState === 0) {
        await connectDB();
      }
      return next();
    } catch (err) {
      return res.status(500).json({
        success: false,
        error: {
          code: 'SERVERLESS_DB_ERROR',
          message: err.message || 'Database connection failed',
        },
      });
    }
  });
}

// Mount main API v1 router
app.use('/api/v1', apiRoutes);

// Catch 404 and forward to central error handler
app.use(notFoundHandler);

// Centralized error handler
app.use(errorHandler);

// Serve uploaded files when using local storage
if (process.env.MULTER_STORAGE === 'local') {
  const path = require('path');
  app.use('/uploads', express.static(path.join(__dirname, '../../uploads')));
}

module.exports = app;

