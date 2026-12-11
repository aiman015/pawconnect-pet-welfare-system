import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import mongoSanitize from 'express-mongo-sanitize';
import hpp from 'hpp';
import env from './config/env.js';
import apiRoutes from './routes/index.js';
import notFound from './middleware/notFound.js';
import errorHandler from './middleware/error.js';
import xssSanitizer from './middleware/sanitize.js';
import ApiError from './utils/ApiError.js';
import { apiSuccess } from './utils/apiResponse.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.set('trust proxy', 1);

// Security headers (allow cross-origin media for uploaded pet images)
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// CORS configured for the React client origin
const allowedOrigins = env.clientUrl.split(',').map((origin) => origin.trim());
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new ApiError(403, `CORS policy blocked origin: ${origin}`));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// Request logging
app.use(morgan(env.isDev ? 'dev' : 'combined'));

// Body & cookie parsing with safe size limits
app.use(cookieParser());
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));

// Prevent NoSQL injection, XSS payloads, and HTTP parameter pollution
app.use(mongoSanitize());
app.use(xssSanitizer);
app.use(hpp());

// API rate limiting
// Not applied while developing locally: one page with maps, filters and
// notifications sends many small requests, and testing would hit the limit.
const apiLimiter = rateLimit({
  windowMs: env.rateLimitWindowMs,
  max: env.rateLimitMax,
  skip: () => env.isDev,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests from this IP. Please pause a moment and try again.',
    data: null,
    errors: null,
  },
});
app.use('/api', apiLimiter);

// Local uploads static fallback
app.use('/uploads', express.static(path.resolve(__dirname, '../uploads')));

// Root welcome route
app.get('/', (_req, res) => {
  return apiSuccess(
    res,
    {
      name: 'PawConnect – Pet Welfare and Care System API',
      health: '/api/v1/health',
    },
    'Welcome to PawConnect API'
  );
});

// Versioned API routes
app.use('/api/v1', apiRoutes);

// 404 & centralized error handling
app.use(notFound);
app.use(errorHandler);

export default app;

