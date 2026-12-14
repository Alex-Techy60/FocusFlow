import { Router } from 'express';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { isValidEmail } from '../utils/validation.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

router.get('/', async (req, res, next) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) throw new AppError(404, 'USER_NOT_FOUND', 'User not found.');
    res.json({ profile: user.toClientProfile() });
  } catch (err) {
    next(err);
  }
});

router.patch('/', async (req, res, next) => {
  try {
    const { name, age, profession, email, bio } = req.body || {};
    const user = await User.findById(req.userId);
    if (!user) throw new AppError(404, 'USER_NOT_FOUND', 'User not found.');

    const errors = {};
    if (name !== undefined && typeof name === 'string' && name.trim().length > 80) {
      errors.name = 'Name must be 80 characters or fewer.';
    }
    if (age !== undefined && String(age).trim() !== '') {
      const n = Number(age);
      if (!Number.isInteger(n) || n < 1 || n > 120) {
        errors.age = 'Age must be a whole number between 1 and 120.';
      }
    }
    if (email !== undefined && String(email).trim() !== '' && !isValidEmail(email)) {
      errors.email = 'Please enter a valid email address.';
    }
    if (bio !== undefined && typeof bio === 'string' && bio.trim().length > 300) {
      errors.bio = 'Bio must be 300 characters or fewer.';
    }

    if (Object.keys(errors).length > 0) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Profile validation failed.', errors);
    }

    if (email !== undefined && email.trim()) {
      const normalized = email.trim().toLowerCase();
      if (normalized !== user.email) {
        const existing = await User.findOne({ email: normalized, _id: { $ne: user._id } });
        if (existing) {
          throw new AppError(409, 'EMAIL_IN_USE', 'That email address is already in use.');
        }
        user.email = normalized;
      }
    }

    if (name !== undefined) user.profile.name = String(name).trim();
    if (age !== undefined) user.profile.age = String(age).trim();
    if (profession !== undefined) user.profile.profession = String(profession).trim();
    if (bio !== undefined) user.profile.bio = String(bio).trim();

    await user.save();
    res.json({ profile: user.toClientProfile() });
  } catch (err) {
    next(err);
  }
});

export default router;
