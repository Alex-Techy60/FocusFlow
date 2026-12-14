import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { isValidEmail } from '../utils/validation.js';
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  hashToken,
  getRefreshCookieOptions,
} from '../utils/jwt.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
const REFRESH_COOKIE_NAME = 'ff_refresh_token';
const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;

async function issueTokenPair(user, res) {
  const accessToken = signAccessToken(user._id);
  const refreshToken = signRefreshToken(user._id);
  const now = new Date();

  // Keep only non-expired tokens (cap to last 5 active sessions per user)
  const activeTokens = (user.refreshTokens || []).filter((t) => t.expiresAt > now);
  activeTokens.push({
    tokenHash: hashToken(refreshToken),
    expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
    createdAt: now,
  });
  user.refreshTokens = activeTokens.slice(-5);
  await user.save();

  res.cookie(REFRESH_COOKIE_NAME, refreshToken, getRefreshCookieOptions());
  return { accessToken, user: user.toClientProfile() };
}

router.post('/register', async (req, res, next) => {
  try {
    const { email, password, name = '' } = req.body || {};

    if (!isValidEmail(email)) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Please enter a valid email address.', {
        email: 'Please enter a valid email address.',
      });
    }
    if (typeof password !== 'string' || password.length < 8) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Password must be at least 8 characters.', {
        password: 'Password must be at least 8 characters.',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      throw new AppError(409, 'EMAIL_IN_USE', 'An account with this email already exists.');
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({
      email: normalizedEmail,
      passwordHash,
      profile: {
        name: typeof name === 'string' ? name.trim().slice(0, 80) : '',
      },
    });

    const data = await issueTokenPair(user, res);
    res.status(201).json(data);
  } catch (err) {
    next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body || {};

    if (!isValidEmail(email) || typeof password !== 'string' || !password) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Email and password are required.');
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash +refreshTokens');
    if (!user) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
    }

    const validPassword = await bcrypt.compare(password, user.passwordHash);
    if (!validPassword) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
    }

    const data = await issueTokenPair(user, res);
    res.json(data);
  } catch (err) {
    next(err);
  }
});

router.post('/refresh', async (req, res, next) => {
  try {
    const token = req.cookies?.[REFRESH_COOKIE_NAME];
    if (!token) {
      throw new AppError(401, 'NO_REFRESH_TOKEN', 'No active session found.');
    }

    let payload;
    try {
      payload = verifyRefreshToken(token);
    } catch {
      res.clearCookie(REFRESH_COOKIE_NAME, { path: '/api/auth' });
      throw new AppError(401, 'INVALID_REFRESH_TOKEN', 'Session expired. Please sign in again.');
    }

    if (payload.type !== 'refresh' || !payload.sub) {
      throw new AppError(401, 'INVALID_REFRESH_TOKEN', 'Invalid refresh token.');
    }

    const user = await User.findById(payload.sub).select('+refreshTokens');
    if (!user) {
      res.clearCookie(REFRESH_COOKIE_NAME, { path: '/api/auth' });
      throw new AppError(401, 'USER_NOT_FOUND', 'Account no longer exists.');
    }

    const incomingHash = hashToken(token);
    const now = new Date();
    const matching = (user.refreshTokens || []).find(
      (t) => t.tokenHash === incomingHash && t.expiresAt > now
    );

    if (!matching) {
      // Possible token reuse: clear all refresh tokens for safety
      user.refreshTokens = [];
      await user.save();
      res.clearCookie(REFRESH_COOKIE_NAME, { path: '/api/auth' });
      throw new AppError(401, 'REFRESH_REVOKED', 'Session revoked. Please sign in again.');
    }

    // Rotate out the used refresh token
    user.refreshTokens = user.refreshTokens.filter((t) => t.tokenHash !== incomingHash);
    const data = await issueTokenPair(user, res);
    res.json(data);
  } catch (err) {
    next(err);
  }
});

router.post('/logout', async (req, res, next) => {
  try {
    const token = req.cookies?.[REFRESH_COOKIE_NAME];
    if (token) {
      try {
        const payload = verifyRefreshToken(token);
        if (payload?.sub) {
          const incomingHash = hashToken(token);
          await User.updateOne(
            { _id: payload.sub },
            { $pull: { refreshTokens: { tokenHash: incomingHash } } }
          );
        }
      } catch {
        // Ignore expired/invalid token on logout
      }
    }
    res.clearCookie(REFRESH_COOKIE_NAME, { path: '/api/auth' });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) {
      throw new AppError(404, 'USER_NOT_FOUND', 'User not found.');
    }
    res.json({ user: user.toClientProfile() });
  } catch (err) {
    next(err);
  }
});

export default router;
