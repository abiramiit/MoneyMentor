import NodeCache from 'node-cache';

// TTL in seconds: 60s for volatile data, 300s for stable data
const cache = new NodeCache({ stdTTL: 60, checkperiod: 120, useClones: false });

export const getCache = <T>(key: string): T | undefined => cache.get<T>(key);

export const setCache = <T>(key: string, value: T, ttl?: number): void => {
  if (ttl !== undefined) cache.set(key, value, ttl);
  else cache.set(key, value);
};

export const delCache = (pattern: string): void => {
  const keys = cache.keys().filter((k) => k.startsWith(pattern));
  keys.forEach((k) => cache.del(k));
};

export const cacheMiddleware = (ttl: number, keyFn?: (req: import('express').Request) => string) => {
  return (req: import('express').Request, res: import('express').Response, next: import('express').NextFunction): void => {
    const key = keyFn ? keyFn(req) : `${req.method}:${req.originalUrl}:${(req as any).user?._id}`;
    const cached = getCache(key);
    if (cached) {
      res.json(cached);
      return;
    }
    const originalJson = res.json.bind(res);
    res.json = (body: unknown) => {
      if (res.statusCode === 200) setCache(key, body, ttl);
      return originalJson(body);
    };
    next();
  };
};
