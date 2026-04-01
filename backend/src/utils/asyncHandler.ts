import { Request, Response, NextFunction } from 'express';

export const timeout = (ms = 20000) => (_req: Request, res: Response, next: NextFunction): void => {
  const timer = setTimeout(() => {
    if (!res.headersSent) res.status(503).json({ success: false, message: 'Request timeout — try again' });
  }, ms);
  res.on('finish', () => clearTimeout(timer));
  res.on('close', () => clearTimeout(timer));
  next();
};

// Wraps async route handlers — catches all thrown errors and forwards to errorHandler
export const asyncHandler = (fn: (req: Request, res: Response, next: NextFunction) => Promise<void>) =>
  (req: Request, res: Response, next: NextFunction): void => {
    Promise.resolve(fn(req, res, next)).catch((err) => {
      console.error(`[ASYNC ERROR] ${req.method} ${req.originalUrl} —`, err?.message || err);
      next(err);
    });
  };
