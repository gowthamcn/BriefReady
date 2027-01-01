import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import { rateLimit } from 'express-rate-limit';
import helmet from 'helmet';
import { config } from './config.js';
import { closeDb, getDb } from './database.js';
import analysisRoutes from './routes/analysisRoutes.js';
import authRoutes from './routes/authRoutes.js';
import briefRoutes from './routes/briefRoutes.js';
import chatRoutes from './routes/chatRoutes.js';
import otpRoutes from './routes/otpRoutes.js';
import profileRoutes from './routes/profileRoutes.js';
import trashRoutes from './routes/trashRoutes.js';
import { AppError } from './utils/appError.js';

const __filename = fileURLToPath(import.meta.url);

function isSameOrigin(origin, req) {
  try {
    const originUrl = new URL(origin);
    const forwardedHost = req.headers['x-forwarded-host'];
    const hostHeader = Array.isArray(forwardedHost) ? forwardedHost[0] : forwardedHost;
    const host = hostHeader || req.headers.host;
    return Boolean(host && originUrl.host === host);
  } catch {
    return false;
  }
}

export function mountApiRoutes(app) {
  // Initialize SQLite database and schema once on startup.
  getDb();

  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  const corsDelegate = (req, callback) => {
    const origin = req.headers.origin;
    const baseOptions = {
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    };

    if (!origin) {
      return callback(null, { ...baseOptions, origin: false });
    }

    const normalized = origin.replace(/\/+$/, '');
    if (config.allowedOrigins.includes(normalized) || isSameOrigin(normalized, req)) {
      return callback(null, { ...baseOptions, origin: true });
    }

    return callback(new AppError(403, 'Origin is not allowed by CORS policy.', 'CORS_FORBIDDEN'));
  };

  app.use('/api', helmet());
  app.use('/api', cors(corsDelegate));
  app.use('/api', express.json({ limit: '100kb' }));
  app.use('/api', cookieParser());

  const globalLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: 'Too many requests. Please try again later.' },
  });
  app.use('/api', globalLimiter);

  app.get('/api/health', (_req, res) => {
    res.status(200).json({
      status: 'ok',
      service: 'briefready-backend',
      timestamp: new Date().toISOString(),
      smtpConfigured: config.isSmtpConfigured(),
      aiConfigured: config.isGeminiConfigured(),
    });
  });

  app.use('/api/otp', otpRoutes);
  app.use('/api/auth', authRoutes);
  app.use('/api/analyze', analysisRoutes);
  app.use('/api/briefs', briefRoutes);
  app.use('/api/chat', chatRoutes);
  app.use('/api/profile', profileRoutes);
  app.use('/api/trash', trashRoutes);

  app.use('/api', (_req, _res, next) => {
    next(new AppError(404, 'API endpoint not found.', 'NOT_FOUND'));
  });
}

export function mountApiErrorHandler(app) {
  app.use((err, _req, res, _next) => {
    if (err?.type === 'entity.parse.failed') {
      return res.status(400).json({ message: 'Invalid JSON request body.' });
    }
    if (err?.type === 'entity.too.large') {
      return res.status(413).json({ message: 'Request payload is too large.' });
    }

    if (err instanceof AppError) {
      return res.status(err.statusCode).json({
        message: err.message,
        code: err.code,
      });
    }

    if (!config.isProduction) {
      console.error('[BriefReady Backend Error]', err?.name || 'Error', err?.message || '');
    }

    return res.status(500).json({
      message: 'An unexpected server error occurred. Please try again later.',
      code: 'INTERNAL_ERROR',
    });
  });
}

export function createBackendApp() {
  const app = express();
  mountApiRoutes(app);
  mountApiErrorHandler(app);
  return app;
}

const isDirectRun =
  Boolean(process.argv[1]) && path.resolve(process.argv[1]) === __filename;

if (isDirectRun) {
  const app = createBackendApp();
  const server = app.listen(config.port, '0.0.0.0', () => {
    console.log(
      `BriefReady backend listening on http://localhost:${config.port} (SMTP: ${
        config.isSmtpConfigured() ? 'configured' : 'unconfigured'
      }, AI: ${config.isGeminiConfigured() ? 'configured' : 'unconfigured'})`,
    );
  });

  const shutdown = () => {
    server.close(() => {
      closeDb();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}
