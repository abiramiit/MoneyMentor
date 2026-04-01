import dotenv from 'dotenv';
dotenv.config();

// Prevent process crash from unhandled errors
process.on('uncaughtException', (err) => {
  console.error('[FATAL] Uncaught Exception:', err.message);
  console.error(err.stack);
});
process.on('unhandledRejection', (reason) => {
  console.error('[FATAL] Unhandled Rejection:', reason);
});

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import { connectDB } from './config/database';
import './config/passport';

import authRoutes from './routes/auth';
import expenseRoutes from './routes/expenses';
import investmentRoutes from './routes/investments';
import chatRoutes from './routes/chat';
import fireRoutes from './routes/fire';
import scoreRoutes from './routes/score';
import taxRoutes from './routes/tax';
import portfolioRoutes from './routes/portfolio';
import advisorRoutes from './routes/advisor';
import { errorHandler, notFound } from './middleware/errorHandler';
import { timeout } from './utils/asyncHandler';

const app = express();

app.use(helmet({ contentSecurityPolicy: false }));
app.use(compression());
app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:3000', credentials: true }));
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true, limit: '5mb' }));
app.use(timeout(20000));

// Request logger
app.use((req, _res, next) => {
  console.log(`[REQ] ${req.method} ${req.originalUrl}`);
  next();
});

app.use('/api', rateLimit({ windowMs: 15 * 60 * 1000, max: 300, standardHeaders: true, legacyHeaders: false }));
app.use('/api/chat', rateLimit({ windowMs: 60 * 1000, max: 30 }));
app.use('/api/score', rateLimit({ windowMs: 60 * 1000, max: 20 }));
app.use('/api/fire', rateLimit({ windowMs: 60 * 1000, max: 20 }));

app.use('/api/auth', authRoutes);
app.use('/api/expenses', expenseRoutes);
app.use('/api/investments', investmentRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/fire', fireRoutes);
app.use('/api/score', scoreRoutes);
app.use('/api/tax', taxRoutes);
app.use('/api/portfolio', portfolioRoutes);
app.use('/api/advisor', advisorRoutes);

app.get('/health', (_req, res) => res.json({ status: 'ok', ts: Date.now(), env: process.env.NODE_ENV }));

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
connectDB().then(() => {
  app.listen(PORT, () => console.log(`[SERVER] Running on port ${PORT} (${process.env.NODE_ENV || 'development'})`));
}).catch((err) => {
  console.error('[SERVER] Failed to start:', err.message);
});

export default app;
