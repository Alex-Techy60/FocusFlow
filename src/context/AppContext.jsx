import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { getTodayKey, isValidDateKey } from '../utils/date';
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

const AppContext = createContext(null);

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within AppProvider');
  return context;
};

export function AppProvider({ children }) {
  // ── Master task library (no `completed` flag — single source of truth is dailyProgress) ──
  const [masterTasks, setMasterTasks] = useState(() =>
    loadStorage(STORAGE_KEYS.MASTER_TASKS, [], sanitizeMasterTasks)
  );

  // ── Daily plans: { [YYYY-MM-DD]: taskId[] } ──────────────────────────────────────────────
  const [dailyPlans, setDailyPlans] = useState(() =>
    loadStorage(STORAGE_KEYS.DAILY_PLANS, {}, sanitizeDailyPlans)
  );

  // ── Daily completion records: { [YYYY-MM-DD]: { [taskId]: boolean } } ────────────────────
  const [dailyProgress, setDailyProgress] = useState(() =>
    loadStorage(STORAGE_KEYS.DAILY_PROGRESS, {}, sanitizeDailyProgress)
  );

  // ── Sessions: [{ id, label, description, color, days, timeSlots }] ───────────────────────
  const [sessions, setSessions] = useState(() =>
    loadStorage(STORAGE_KEYS.SESSIONS, [], sanitizeSessions)
  );

  // ── Profile ──────────────────────────────────────────────────────────────────────────────
  const [profile, setProfile] = useState(() =>
    loadStorage(STORAGE_KEYS.PROFILE, { ...DEFAULT_PROFILE }, sanitizeProfile)
  );

  // ── Navigation & UI state ────────────────────────────────────────────────────────────────
  const [activePage, setActivePage] = useState('Dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(() =>
    loadStorage(STORAGE_KEYS.SIDEBAR_OPEN, true)
  );
  const [historyDate, setHistoryDateState] = useState(() => getTodayKey());
  const [toasts, setToasts] = useState([]);

  // Persist to localStorage
  useEffect(() => { saveStorage(STORAGE_KEYS.MASTER_TASKS, masterTasks); }, [masterTasks]);
  useEffect(() => { saveStorage(STORAGE_KEYS.DAILY_PLANS, dailyPlans); }, [dailyPlans]);
  useEffect(() => { saveStorage(STORAGE_KEYS.DAILY_PROGRESS, dailyProgress); }, [dailyProgress]);
  useEffect(() => { saveStorage(STORAGE_KEYS.SESSIONS, sessions); }, [sessions]);
  useEffect(() => { saveStorage(STORAGE_KEYS.PROFILE, profile); }, [profile]);
  useEffect(() => { saveStorage(STORAGE_KEYS.SIDEBAR_OPEN, sidebarOpen); }, [sidebarOpen]);

  const notify = useCallback((message, type = 'info') => {
    const id = crypto.randomUUID();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const setHistoryDate = useCallback((dateKey) => {
    if (isValidDateKey(dateKey)) {
      setHistoryDateState(dateKey);
    }
  }, []);

  // ── Master task CRUD ─────────────────────────────────────────────────────────────────────
  const addMasterTask = useCallback((task) => {
    const id = crypto.randomUUID();
    const cleanTask = {
      id,
      title: task.title.trim(),
      description: (task.description || '').trim(),
      category: task.category || 'General',
      priority: task.priority || 'Medium',
      createdAt: getTodayKey(),
    };
    setMasterTasks((prev) => [cleanTask, ...prev]);
    return id;
  }, []);

  const updateMasterTask = useCallback((id, updates) => {
    setMasterTasks((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t;
        return {
          ...t,
          title: updates.title !== undefined ? updates.title.trim() : t.title,
          description: updates.description !== undefined ? updates.description.trim() : t.description,
          category: updates.category || t.category,
          priority: updates.priority || t.priority,
        };
      })
    );
  }, []);

  const deleteMasterTask = useCallback((id) => {
    setMasterTasks((prev) => prev.filter((t) => t.id !== id));
    setDailyPlans((prev) => {
      const updated = {};
      for (const [date, ids] of Object.entries(prev)) {
        updated[date] = ids.filter((tid) => tid !== id);
      }
      return updated;
    });
    setDailyProgress((prev) => {
      const updated = {};
      for (const [date, map] of Object.entries(prev)) {
        if (map && id in map) {
          const { [id]: _, ...rest } = map;
          updated[date] = rest;
        } else {
          updated[date] = map;
        }
      }
      return updated;
    });
  }, []);

  // ── Daily plan management ────────────────────────────────────────────────────────────────
  const addTaskToDay = useCallback((taskId, dateKey = getTodayKey()) => {
    if (!isValidDateKey(dateKey)) return;
    setDailyPlans((prev) => {
      const existing = prev[dateKey] || [];
      if (existing.includes(taskId)) return prev;
      return { ...prev, [dateKey]: [...existing, taskId] };
    });
    setDailyProgress((prev) => {
      const dayProg = prev[dateKey] || {};
      if (dayProg[taskId] !== undefined) return prev;
      return { ...prev, [dateKey]: { ...dayProg, [taskId]: false } };
    });
  }, []);

  const removeTaskFromDay = useCallback((taskId, dateKey = getTodayKey()) => {
    if (!isValidDateKey(dateKey)) return;
    setDailyPlans((prev) => ({
      ...prev,
      [dateKey]: (prev[dateKey] || []).filter((id) => id !== taskId),
    }));
    setDailyProgress((prev) => {
      const dayProg = prev[dateKey];
      if (!dayProg || !(taskId in dayProg)) return prev;
      const { [taskId]: _, ...rest } = dayProg;
      return { ...prev, [dateKey]: rest };
    });
  }, []);

  const addNewTaskToDay = useCallback((task, dateKey = getTodayKey()) => {
    if (!isValidDateKey(dateKey)) return null;
    const id = crypto.randomUUID();
    const newTask = {
      id,
      title: task.title.trim(),
      description: (task.description || '').trim(),
      category: task.category || 'General',
      priority: task.priority || 'Medium',
      createdAt: dateKey,
    };
    setMasterTasks((prev) => [newTask, ...prev]);
    setDailyPlans((prev) => ({
      ...prev,
      [dateKey]: [...(prev[dateKey] || []), id],
    }));
    setDailyProgress((prev) => ({
      ...prev,
      [dateKey]: { ...(prev[dateKey] || {}), [id]: false },
    }));
    return id;
  }, []);

  // ── Task completion toggle scoped strictly to a specific dateKey ──────────────────────────
  const toggleTaskForDay = useCallback((taskId, dateKey = getTodayKey()) => {
    if (!isValidDateKey(dateKey)) return;
    setDailyProgress((prev) => {
      const dayProg = prev[dateKey] || {};
      return {
        ...prev,
        [dateKey]: { ...dayProg, [taskId]: !dayProg[taskId] },
      };
    });
  }, []);

  // ── Derived selectors ────────────────────────────────────────────────────────────────────
  const getTasksForDay = useCallback(
    (dateKey = getTodayKey()) => {
      const ids = dailyPlans[dateKey] || [];
      const progress = dailyProgress[dateKey] || {};
      const taskMap = new Map(masterTasks.map((t) => [t.id, t]));
      return ids
        .map((id) => {
          const task = taskMap.get(id);
          if (!task) return null;
          return { ...task, completed: Boolean(progress[id]) };
        })
        .filter(Boolean);
    },
    [masterTasks, dailyPlans, dailyProgress]
  );

  const getProgressData = useCallback(() => {
    const taskIdsSet = new Set(masterTasks.map((t) => t.id));
    return Object.keys(dailyPlans)
      .filter((date) => isValidDateKey(date))
      .sort()
      .map((date) => {
        const ids = (dailyPlans[date] || []).filter((id) => taskIdsSet.has(id));
        const progress = dailyProgress[date] || {};
        const total = ids.length;
        const completed = ids.filter((id) => Boolean(progress[id])).length;
        return {
          date,
          total,
          completed,
          pct: total ? Math.round((completed / total) * 100) : 0,
        };
      })
      .filter((d) => d.total > 0);
  }, [dailyPlans, dailyProgress, masterTasks]);

  // ── Sessions CRUD ────────────────────────────────────────────────────────────────────────
  const addSession = useCallback((session) => {
    const id = crypto.randomUUID();
    setSessions((prev) => [{ id, ...session }, ...prev]);
    return id;
  }, []);

  const updateSession = useCallback((id, updates) => {
    setSessions((prev) =>
      prev.map((s) => (s.id === id ? { ...s, ...updates } : s))
    );
  }, []);

  const deleteSession = useCallback((id) => {
    setSessions((prev) => prev.filter((s) => s.id !== id));
  }, []);

  // ── Profile ──────────────────────────────────────────────────────────────────────────────
  const updateProfile = useCallback((updates) => {
    setProfile((prev) => ({ ...prev, ...updates }));
  }, []);

  return (
    <AppContext.Provider
      value={{
        activePage, setActivePage,
        sidebarOpen, setSidebarOpen,
        historyDate, setHistoryDate,
        masterTasks, addMasterTask, updateMasterTask, deleteMasterTask,
        dailyPlans, dailyProgress,
        addTaskToDay, removeTaskFromDay, addNewTaskToDay,
        toggleTaskForDay,
        getTasksForDay,
        getProgressData,
        sessions, addSession, updateSession, deleteSession,
        profile, updateProfile,
        toasts, notify, dismissToast,
        todayKey: getTodayKey,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}
