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

// CORS configuration
const allowedOrigin = process.env.CLIENT_URL || 'http://localhost:3000';
app.use(
  cors({
    origin: allowedOrigin,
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
  return res.status(200).json({
    success: true,
    message: 'VOLUNTECH API is running',
    health: '/api/v1/health',
  });
});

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

