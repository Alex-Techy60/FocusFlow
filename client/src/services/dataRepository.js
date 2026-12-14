import { getTodayKey } from '../utils/date';
import {
  STORAGE_KEYS,
  DEFAULT_PROFILE,
  loadStorage,
  saveStorage,
  sanitizeMasterTasks,
  sanitizeDailyPlans,
  sanitizeDailyProgress,
  sanitizeSessions,
  sanitizeProfile,
} from '../utils/storage';
import {
  hasAccessToken,
  profileApi,
  tasksApi,
  plansApi,
  sessionsApi,
} from './api';

/**
 * Unified data repository.
 * - Authenticated (accessToken present): delegates all reads & writes to the Express + MongoDB API.
 * - Guest (no accessToken): persists all data locally in browser localStorage.
 */
export const dataRepository = {
  async loadWorkspace() {
    if (hasAccessToken()) {
      const [tasksRes, plansRes, sessionsRes, profileRes] = await Promise.all([
        tasksApi.list(),
        plansApi.listAll(),
        sessionsApi.list(),
        profileApi.get(),
      ]);
      return {
        masterTasks: tasksRes.tasks || [],
        dailyPlans: plansRes.dailyPlans || {},
        dailyProgress: plansRes.dailyProgress || {},
        sessions: sessionsRes.sessions || [],
        profile: profileRes.profile || { ...DEFAULT_PROFILE },
      };
    }

    return {
      masterTasks: loadStorage(STORAGE_KEYS.MASTER_TASKS, [], sanitizeMasterTasks),
      dailyPlans: loadStorage(STORAGE_KEYS.DAILY_PLANS, {}, sanitizeDailyPlans),
      dailyProgress: loadStorage(STORAGE_KEYS.DAILY_PROGRESS, {}, sanitizeDailyProgress),
      sessions: loadStorage(STORAGE_KEYS.SESSIONS, [], sanitizeSessions),
      profile: loadStorage(STORAGE_KEYS.PROFILE, { ...DEFAULT_PROFILE }, sanitizeProfile),
    };
  },

  async createTask(payload) {
    if (hasAccessToken()) {
      const res = await tasksApi.create(payload);
      return res.task;
    }

    const task = {
      id: crypto.randomUUID(),
      title: payload.title.trim(),
      description: (payload.description || '').trim(),
      category: payload.category || 'General',
      priority: payload.priority || 'Medium',
      createdAt: payload.dateKey || getTodayKey(),
    };

    const existing = loadStorage(STORAGE_KEYS.MASTER_TASKS, [], sanitizeMasterTasks);
    saveStorage(STORAGE_KEYS.MASTER_TASKS, [task, ...existing]);

    if (payload.dateKey) {
      const plans = loadStorage(STORAGE_KEYS.DAILY_PLANS, {}, sanitizeDailyPlans);
      const progress = loadStorage(STORAGE_KEYS.DAILY_PROGRESS, {}, sanitizeDailyProgress);
      plans[payload.dateKey] = [...(plans[payload.dateKey] || []), task.id];
      progress[payload.dateKey] = { ...(progress[payload.dateKey] || {}), [task.id]: false };
      saveStorage(STORAGE_KEYS.DAILY_PLANS, plans);
      saveStorage(STORAGE_KEYS.DAILY_PROGRESS, progress);
    }

    return task;
  },

  async updateTask(id, updates) {
    if (hasAccessToken()) {
      const res = await tasksApi.update(id, updates);
      return res.task;
    }

    const existing = loadStorage(STORAGE_KEYS.MASTER_TASKS, [], sanitizeMasterTasks);
    let updatedTask = null;
    const next = existing.map((t) => {
      if (t.id !== id) return t;
      updatedTask = {
        ...t,
        title: updates.title !== undefined ? updates.title.trim() : t.title,
        description: updates.description !== undefined ? updates.description.trim() : t.description,
        category: updates.category || t.category,
        priority: updates.priority || t.priority,
      };
      return updatedTask;
    });
    saveStorage(STORAGE_KEYS.MASTER_TASKS, next);
    return updatedTask;
  },

  async deleteTask(id) {
    if (hasAccessToken()) {
      await tasksApi.remove(id);
      return;
    }

    const tasks = loadStorage(STORAGE_KEYS.MASTER_TASKS, [], sanitizeMasterTasks);
    saveStorage(
      STORAGE_KEYS.MASTER_TASKS,
      tasks.filter((t) => t.id !== id)
    );

    const plans = loadStorage(STORAGE_KEYS.DAILY_PLANS, {}, sanitizeDailyPlans);
    for (const date of Object.keys(plans)) {
      plans[date] = plans[date].filter((tid) => tid !== id);
    }
    saveStorage(STORAGE_KEYS.DAILY_PLANS, plans);

    const progress = loadStorage(STORAGE_KEYS.DAILY_PROGRESS, {}, sanitizeDailyProgress);
    for (const date of Object.keys(progress)) {
      if (progress[date] && id in progress[date]) {
        delete progress[date][id];
      }
    }
    saveStorage(STORAGE_KEYS.DAILY_PROGRESS, progress);
  },

  async addTaskToPlan(dateKey, taskId) {
    if (hasAccessToken()) {
      await plansApi.addTask(dateKey, taskId);
      return;
    }

    const plans = loadStorage(STORAGE_KEYS.DAILY_PLANS, {}, sanitizeDailyPlans);
    const existing = plans[dateKey] || [];
    if (!existing.includes(taskId)) {
      plans[dateKey] = [...existing, taskId];
      saveStorage(STORAGE_KEYS.DAILY_PLANS, plans);
    }

    const progress = loadStorage(STORAGE_KEYS.DAILY_PROGRESS, {}, sanitizeDailyProgress);
    const dayProg = progress[dateKey] || {};
    if (dayProg[taskId] === undefined) {
      progress[dateKey] = { ...dayProg, [taskId]: false };
      saveStorage(STORAGE_KEYS.DAILY_PROGRESS, progress);
    }
  },

  async removeTaskFromPlan(dateKey, taskId) {
    if (hasAccessToken()) {
      await plansApi.removeTask(dateKey, taskId);
      return;
    }

    const plans = loadStorage(STORAGE_KEYS.DAILY_PLANS, {}, sanitizeDailyPlans);
    if (plans[dateKey]) {
      plans[dateKey] = plans[dateKey].filter((id) => id !== taskId);
      saveStorage(STORAGE_KEYS.DAILY_PLANS, plans);
    }

    const progress = loadStorage(STORAGE_KEYS.DAILY_PROGRESS, {}, sanitizeDailyProgress);
    if (progress[dateKey] && taskId in progress[dateKey]) {
      delete progress[dateKey][taskId];
      saveStorage(STORAGE_KEYS.DAILY_PROGRESS, progress);
    }
  },

  async toggleTaskInPlan(dateKey, taskId, completed) {
    if (hasAccessToken()) {
      await plansApi.toggleTask(dateKey, taskId, completed);
      return;
    }

    const progress = loadStorage(STORAGE_KEYS.DAILY_PROGRESS, {}, sanitizeDailyProgress);
    progress[dateKey] = { ...(progress[dateKey] || {}), [taskId]: completed };
    saveStorage(STORAGE_KEYS.DAILY_PROGRESS, progress);
  },

  async createSession(session) {
    if (hasAccessToken()) {
      const res = await sessionsApi.create(session);
      return res.session;
    }

    const created = { id: crypto.randomUUID(), ...session };
    const existing = loadStorage(STORAGE_KEYS.SESSIONS, [], sanitizeSessions);
    saveStorage(STORAGE_KEYS.SESSIONS, [created, ...existing]);
    return created;
  },

  async updateSession(id, updates) {
    if (hasAccessToken()) {
      const res = await sessionsApi.update(id, updates);
      return res.session;
    }

    const existing = loadStorage(STORAGE_KEYS.SESSIONS, [], sanitizeSessions);
    let updatedSession = null;
    const next = existing.map((s) => {
      if (s.id !== id) return s;
      updatedSession = { ...s, ...updates };
      return updatedSession;
    });
    saveStorage(STORAGE_KEYS.SESSIONS, next);
    return updatedSession;
  },

  async deleteSession(id) {
    if (hasAccessToken()) {
      await sessionsApi.remove(id);
      return;
    }

    const existing = loadStorage(STORAGE_KEYS.SESSIONS, [], sanitizeSessions);
    saveStorage(
      STORAGE_KEYS.SESSIONS,
      existing.filter((s) => s.id !== id)
    );
  },

  async updateProfile(updates) {
    if (hasAccessToken()) {
      const res = await profileApi.update(updates);
      return res.profile;
    }

    const existing = loadStorage(STORAGE_KEYS.PROFILE, { ...DEFAULT_PROFILE }, sanitizeProfile);
    const next = { ...existing, ...updates };
    saveStorage(STORAGE_KEYS.PROFILE, next);
    return next;
  },
};
