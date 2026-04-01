import { Request, Response, NextFunction } from 'express';

export const errorHandler = (err: unknown, req: Request, res: Response, _next: NextFunction): void => {
  const error = err instanceof Error ? err : new Error(String(err));
  console.error(`[ERROR] ${req.method} ${req.originalUrl} —`, error.message);
  if (process.env.NODE_ENV === 'development') console.error(error.stack);
  if (res.headersSent) return;
  res.status(500).json({ success: false, message: 'Internal server error', ...(process.env.NODE_ENV === 'development' && { detail: error.message }) });
};

export const notFound = (req: Request, res: Response): void => {
  res.status(404).json({ success: false, message: `Route ${req.method} ${req.originalUrl} not found` });
};
