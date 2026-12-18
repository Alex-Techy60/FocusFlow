import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { rateLimit } from 'express-rate-limit';
import { env } from './config/env.js';
import { isDatabaseConnected } from './config/db.js';
import { requestLogger } from './middleware/requestLogger.js';
import authRoutes from './routes/auth.routes.js';
import profileRoutes from './routes/profile.routes.js';
import tasksRoutes from './routes/tasks.routes.js';
import plansRoutes from './routes/plans.routes.js';
import sessionsRoutes from './routes/sessions.routes.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';

const app = express();

// Required behind reverse proxies (Render, Railway, Fly, Nginx) for rate limiting & secure cookies
app.set('trust proxy', 1);

app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || env.clientOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Origin not allowed by CORS'));
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '256kb' }));
app.use(cookieParser());
app.use(requestLogger);

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => env.nodeEnv === 'test',
  message: {
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many requests. Please try again shortly.',
    },
  },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => env.nodeEnv === 'test',
  message: {
    error: {
      code: 'AUTH_RATE_LIMITED',
      message: 'Too many authentication attempts. Please wait a few minutes and try again.',
    },
  },
});

app.use('/api', apiLimiter);

app.get('/', (_req, res) => {
  res.json({
    service: 'FocusFlow API',
    status: 'running',
    health: '/api/health',
  });
});

app.get('/api/health', (_req, res) => {
  const dbConnected = isDatabaseConnected();
  res.status(dbConnected ? 200 : 503).json({
    status: dbConnected ? 'ok' : 'degraded',
    service: 'focusflow-api',
    database: dbConnected ? 'connected' : 'disconnected',
  });
});

// Return a clear 503 JSON response instead of hanging or crashing when Atlas is unreachable
app.use('/api', (req, res, next) => {
  if (req.path === '/health' || isDatabaseConnected()) {
    return next();
  }
  return res.status(503).json({
    error: {
      code: 'DATABASE_UNAVAILABLE',
      message:
        'Database is not connected. Please whitelist your IP in MongoDB Atlas (Network Access) and verify MONGODB_URI in server/.env.',
    },
  });
});

app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/tasks', tasksRoutes);
app.use('/api/plans', plansRoutes);
app.use('/api/sessions', sessionsRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
