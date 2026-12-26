import cors from 'cors';
import express from 'express';
import apiRoutes from './routes/index.js';
import { AppError, notFoundError } from './config/error.js';
import errorMiddleware from './middleware/errorMiddleware.js';

export function createApp(config) {
  const app = express();
  app.disable('x-powered-by');
  app.use(cors({
    origin(origin, callback) {
      if (!origin || config.corsOrigins.includes(origin)) return callback(null, true);
      return callback(new AppError('Origin is not allowed by CORS.', 403));
    },
  }));
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ success: true, data: { status: 'ok' } });
  });
  app.use('/api', apiRoutes);
  app.use((req, _res, next) => next(notFoundError(`${req.method} ${req.originalUrl} was not found.`)));
  app.use(errorMiddleware);
  return app;
}

export default createApp;
