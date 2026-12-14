import { Router } from 'express';
import { Task } from '../models/Task.js';
import { DailyPlan } from '../models/DailyPlan.js';
import { AppError } from '../utils/AppError.js';
import { VALID_CATEGORIES, VALID_PRIORITIES, isValidDateKey } from '../utils/validation.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

router.get('/', async (req, res, next) => {
  try {
    const tasks = await Task.find({ userId: req.userId }).sort({ createdAt: -1 });
    res.json({ tasks: tasks.map((t) => t.toClient()) });
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const { title, description = '', category = 'General', priority = 'Medium', dateKey } =
      req.body || {};

    const trimmedTitle = typeof title === 'string' ? title.trim() : '';
    if (!trimmedTitle || trimmedTitle.length > 120) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Task title (1–120 chars) is required.');
    }
    if (!VALID_CATEGORIES.includes(category)) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Invalid task category.');
    }
    if (!VALID_PRIORITIES.includes(priority)) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Invalid task priority.');
    }
    if (dateKey !== undefined && !isValidDateKey(dateKey)) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Invalid dateKey format (expected YYYY-MM-DD).');
    }

    const task = await Task.create({
      userId: req.userId,
      title: trimmedTitle,
      description: typeof description === 'string' ? description.trim().slice(0, 500) : '',
      category,
      priority,
      createdDateKey: dateKey || new Date().toISOString().slice(0, 10),
    });

    if (dateKey) {
      await DailyPlan.findOneAndUpdate(
        { userId: req.userId, dateKey },
        { $addToSet: { items: { taskId: task._id, completed: false } } },
        { upsert: true, new: true }
      );
    }

    res.status(201).json({ task: task.toClient() });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', async (req, res, next) => {
  try {
    const { title, description, category, priority } = req.body || {};
    const task = await Task.findOne({ _id: req.params.id, userId: req.userId });
    if (!task) {
      throw new AppError(404, 'TASK_NOT_FOUND', 'Task not found.');
    }

    if (title !== undefined) {
      const trimmed = typeof title === 'string' ? title.trim() : '';
      if (!trimmed || trimmed.length > 120) {
        throw new AppError(400, 'VALIDATION_ERROR', 'Task title (1–120 chars) is required.');
      }
      task.title = trimmed;
    }
    if (description !== undefined) {
      task.description = typeof description === 'string' ? description.trim().slice(0, 500) : '';
    }
    if (category !== undefined) {
      if (!VALID_CATEGORIES.includes(category)) {
        throw new AppError(400, 'VALIDATION_ERROR', 'Invalid task category.');
      }
      task.category = category;
    }
    if (priority !== undefined) {
      if (!VALID_PRIORITIES.includes(priority)) {
        throw new AppError(400, 'VALIDATION_ERROR', 'Invalid task priority.');
      }
      task.priority = priority;
    }

    await task.save();
    res.json({ task: task.toClient() });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const task = await Task.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    if (!task) {
      throw new AppError(404, 'TASK_NOT_FOUND', 'Task not found.');
    }

    // Remove task from all daily plans belonging to this user
    await DailyPlan.updateMany(
      { userId: req.userId },
      { $pull: { items: { taskId: task._id } } }
    );

    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

export default router;
