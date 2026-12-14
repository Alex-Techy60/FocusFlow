import { Router } from 'express';
import { DailyPlan } from '../models/DailyPlan.js';
import { Task } from '../models/Task.js';
import { AppError } from '../utils/AppError.js';
import { isValidDateKey } from '../utils/validation.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

function formatPlanResponse(plans) {
  const dailyPlans = {};
  const dailyProgress = {};

  for (const plan of plans) {
    dailyPlans[plan.dateKey] = plan.items.map((item) => String(item.taskId));
    dailyProgress[plan.dateKey] = {};
    for (const item of plan.items) {
      dailyProgress[plan.dateKey][String(item.taskId)] = Boolean(item.completed);
    }
  }

  return { dailyPlans, dailyProgress };
}

router.get('/', async (req, res, next) => {
  try {
    const plans = await DailyPlan.find({ userId: req.userId }).sort({ dateKey: 1 });
    res.json(formatPlanResponse(plans));
  } catch (err) {
    next(err);
  }
});

router.get('/:dateKey', async (req, res, next) => {
  try {
    const { dateKey } = req.params;
    if (!isValidDateKey(dateKey)) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Invalid dateKey format (expected YYYY-MM-DD).');
    }
    const plan = await DailyPlan.findOne({ userId: req.userId, dateKey });
    res.json({
      dateKey,
      items: (plan?.items || []).map((i) => ({
        taskId: String(i.taskId),
        completed: Boolean(i.completed),
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/:dateKey/tasks', async (req, res, next) => {
  try {
    const { dateKey } = req.params;
    const { taskId } = req.body || {};

    if (!isValidDateKey(dateKey)) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Invalid dateKey format (expected YYYY-MM-DD).');
    }
    if (!taskId) {
      throw new AppError(400, 'VALIDATION_ERROR', 'taskId is required.');
    }

    // Ownership check: ensure task belongs to the authenticated user
    const task = await Task.findOne({ _id: taskId, userId: req.userId });
    if (!task) {
      throw new AppError(404, 'TASK_NOT_FOUND', 'Task not found.');
    }

    let plan = await DailyPlan.findOne({ userId: req.userId, dateKey });
    if (!plan) {
      plan = await DailyPlan.create({
        userId: req.userId,
        dateKey,
        items: [{ taskId: task._id, completed: false }],
      });
    } else {
      const exists = plan.items.some((i) => String(i.taskId) === String(task._id));
      if (!exists) {
        plan.items.push({ taskId: task._id, completed: false });
        await plan.save();
      }
    }

    res.status(201).json({
      dateKey,
      taskId: String(task._id),
      completed: false,
    });
  } catch (err) {
    next(err);
  }
});

router.patch('/:dateKey/tasks/:taskId', async (req, res, next) => {
  try {
    const { dateKey, taskId } = req.params;
    const { completed } = req.body || {};

    if (!isValidDateKey(dateKey)) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Invalid dateKey format.');
    }

    const plan = await DailyPlan.findOne({ userId: req.userId, dateKey });
    if (!plan) {
      throw new AppError(404, 'PLAN_NOT_FOUND', 'No plan found for this date.');
    }

    const item = plan.items.find((i) => String(i.taskId) === String(taskId));
    if (!item) {
      throw new AppError(404, 'TASK_NOT_IN_PLAN', 'Task is not in this day\'s plan.');
    }

    item.completed = typeof completed === 'boolean' ? completed : !item.completed;
    await plan.save();

    res.json({
      dateKey,
      taskId: String(item.taskId),
      completed: item.completed,
    });
  } catch (err) {
    next(err);
  }
});

router.delete('/:dateKey/tasks/:taskId', async (req, res, next) => {
  try {
    const { dateKey, taskId } = req.params;
    if (!isValidDateKey(dateKey)) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Invalid dateKey format.');
    }

    await DailyPlan.updateOne(
      { userId: req.userId, dateKey },
      { $pull: { items: { taskId } } }
    );

    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

export default router;
