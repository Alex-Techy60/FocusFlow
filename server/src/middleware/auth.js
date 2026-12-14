import { AppError } from '../utils/AppError.js';
import { verifyAccessToken } from '../utils/jwt.js';

export function requireAuth(req, _res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return next(new AppError(401, 'UNAUTHORIZED', 'Authentication token is missing.'));
  }

  try {
    const payload = verifyAccessToken(token);
    if (payload.type !== 'access' || !payload.sub) {
      return next(new AppError(401, 'INVALID_TOKEN', 'Invalid authentication token.'));
    }
    req.userId = payload.sub;
    return next();
  } catch {
    return next(new AppError(401, 'TOKEN_EXPIRED', 'Access token is invalid or expired.'));
  }
}
