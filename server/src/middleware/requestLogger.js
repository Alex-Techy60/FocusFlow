import { env } from '../config/env.js';

export function requestLogger(req, res, next) {
  if (env.nodeEnv === 'test') return next();

  const start = Date.now();
  res.on('finish', () => {
    const durationMs = Date.now() - start;
    const log = {
      timestamp: new Date().toISOString(),
      method: req.method,
      path: req.originalUrl,
      status: res.statusCode,
      durationMs,
    };
    if (env.nodeEnv === 'production') {
      console.log(JSON.stringify(log));
    } else {
      console.log(`${log.method} ${log.path} ${log.status} ${log.durationMs}ms`);
    }
  });

  return next();
}
