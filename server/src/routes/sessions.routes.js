import { Router } from 'express';
import { Session } from '../models/Session.js';
import { AppError } from '../utils/AppError.js';
import { validateSessionPayload } from '../utils/validation.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

router.get('/', async (req, res, next) => {
  try {
    const sessions = await Session.find({ userId: req.userId }).sort({ createdAt: -1 });
    res.json({ sessions: sessions.map((s) => s.toClient()) });
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const existing = await Session.find({ userId: req.userId });
    const validation = validateSessionPayload(req.body || {}, existing, null);
    if (!validation.valid) {
      const firstMsg = Object.values(validation.errors)[0] || 'Invalid session data.';
      throw new AppError(400, 'VALIDATION_ERROR', firstMsg, validation.errors);
    }

    const { label, description = '', color = '#2563eb', days, timeSlots } = req.body;
    const session = await Session.create({
      userId: req.userId,
      label: label.trim(),
      description: typeof description === 'string' ? description.trim().slice(0, 200) : '',
      color,
      days,
      timeSlots,
    });

    res.status(201).json({ session: session.toClient() });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', async (req, res, next) => {
  try {
    const session = await Session.findOne({ _id: req.params.id, userId: req.userId });
    if (!session) {
      throw new AppError(404, 'SESSION_NOT_FOUND', 'Session not found.');
    }

    const existing = await Session.find({ userId: req.userId });
    const merged = {
      label: req.body?.label ?? session.label,
      description: req.body?.description ?? session.description,
      color: req.body?.color ?? session.color,
      days: req.body?.days ?? session.days,
      timeSlots: req.body?.timeSlots ?? session.timeSlots,
    };

    const validation = validateSessionPayload(merged, existing, session._id);
    if (!validation.valid) {
      const firstMsg = Object.values(validation.errors)[0] || 'Invalid session data.';
      throw new AppError(400, 'VALIDATION_ERROR', firstMsg, validation.errors);
    }

    session.label = merged.label.trim();
    session.description = typeof merged.description === 'string' ? merged.description.trim().slice(0, 200) : '';
    session.color = merged.color;
    session.days = merged.days;
    session.timeSlots = merged.timeSlots;

    await session.save();
    res.json({ session: session.toClient() });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const deleted = await Session.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    if (!deleted) {
      throw new AppError(404, 'SESSION_NOT_FOUND', 'Session not found.');
    }
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

export default router;
