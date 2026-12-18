import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { getTodayKey, isValidDateKey } from '../utils/date';
import { STORAGE_KEYS, DEFAULT_PROFILE, loadStorage, saveStorage } from '../utils/storage';
import { authApi, setAccessToken, clearAccessToken } from '../services/api';
import { dataRepository } from '../services/dataRepository';

const AppContext = createContext(null);

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within AppProvider');
  return context;
};

export function AppProvider({ children }) {
  // 'loading' | 'authenticated' | 'guest'
  const [authStatus, setAuthStatus] = useState('loading');
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState('');

  // Domain state (sourced from MongoDB when authenticated, or localStorage when guest)
  const [masterTasks, setMasterTasks] = useState([]);
  const [dailyPlans, setDailyPlans] = useState({});
  const [dailyProgress, setDailyProgress] = useState({});
  const [sessions, setSessions] = useState([]);
  const [profile, setProfile] = useState({ ...DEFAULT_PROFILE });

  // UI state
  const [activePage, setActivePage] = useState('Dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(() =>
    loadStorage(STORAGE_KEYS.SIDEBAR_OPEN, true)
  );
  const [historyDate, setHistoryDateState] = useState(() => getTodayKey());
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    saveStorage(STORAGE_KEYS.SIDEBAR_OPEN, sidebarOpen);
  }, [sidebarOpen]);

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

  const loadWorkspaceData = useCallback(async () => {
    setDataLoading(true);
    setDataError('');
    try {
      const workspace = await dataRepository.loadWorkspace();
      setMasterTasks(workspace.masterTasks);
      setDailyPlans(workspace.dailyPlans);
      setDailyProgress(workspace.dailyProgress);
      setSessions(workspace.sessions);
      setProfile(workspace.profile);
    } catch (err) {
      setDataError(err.message || 'Failed to load workspace data.');
    } finally {
      setDataLoading(false);
    }
  }, []);

  // On mount: check for an active backend session via refresh cookie; otherwise start in guest mode
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        await authApi.refresh();
        if (!active) return;
        setAuthStatus('authenticated');
      } catch {
        if (!active) return;
        clearAccessToken();
        setAuthStatus('guest');
      }
      if (active) {
        await loadWorkspaceData();
      }
    })();
    return () => {
      active = false;
    };
  }, [loadWorkspaceData]);

  // ── Auth actions ─────────────────────────────────────────────────────────────────────────
  const login = useCallback(
    async ({ email, password }) => {
      const res = await authApi.login({ email, password });
      setAccessToken(res.accessToken);
      setAuthStatus('authenticated');
      setShowAuthModal(false);
      await loadWorkspaceData();
      notify('Signed in — synced with your cloud account.', 'success');
    },
    [loadWorkspaceData, notify]
  );

  const register = useCallback(
    async ({ name, email, password }) => {
      const res = await authApi.register({ name, email, password });
      setAccessToken(res.accessToken);
      setAuthStatus('authenticated');
      setShowAuthModal(false);
      await loadWorkspaceData();
      notify('Account created — synced with your cloud account.', 'success');
    },
    [loadWorkspaceData, notify]
  );

  const googleLogin = useCallback(
    async (credential) => {
      const res = await authApi.googleLogin(credential);
      setAccessToken(res.accessToken);
      setAuthStatus('authenticated');
      setShowAuthModal(false);
      await loadWorkspaceData();
      notify('Signed in with Google — synced with your cloud account.', 'success');
    },
    [loadWorkspaceData, notify]
  );

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      // Clear local session regardless
    }
    clearAccessToken();
    setAuthStatus('guest');
    setActivePage('Dashboard');
    await loadWorkspaceData();
    notify('Signed out. Switched to local browser storage.', 'info');
  }, [loadWorkspaceData, notify]);

  // ── Master task CRUD ─────────────────────────────────────────────────────────────────────
  const addMasterTask = useCallback(
    async (task) => {
      try {
        const created = await dataRepository.createTask(task);
        setMasterTasks((prev) => [created, ...prev]);
        return created.id;
      } catch (err) {
        notify(err.message || 'Failed to create task.', 'error');
        throw err;
      }
    },
    [notify]
  );

  const updateMasterTask = useCallback(
    async (id, updates) => {
      try {
        const updated = await dataRepository.updateTask(id, updates);
        setMasterTasks((prev) => prev.map((t) => (t.id === id ? updated : t)));
      } catch (err) {
        notify(err.message || 'Failed to update task.', 'error');
        throw err;
      }
    },
    [notify]
  );

  const deleteMasterTask = useCallback(
    async (id) => {
      try {
        await dataRepository.deleteTask(id);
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
      } catch (err) {
        notify(err.message || 'Failed to delete task.', 'error');
        throw err;
      }
    },
    [notify]
  );

  // ── Daily plan management ────────────────────────────────────────────────────────────────
  const addTaskToDay = useCallback(
    async (taskId, dateKey = getTodayKey()) => {
      if (!isValidDateKey(dateKey)) return;
      try {
        await dataRepository.addTaskToPlan(dateKey, taskId);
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
      } catch (err) {
        notify(err.message || 'Failed to add task to plan.', 'error');
      }
    },
    [notify]
  );

  const removeTaskFromDay = useCallback(
    async (taskId, dateKey = getTodayKey()) => {
      if (!isValidDateKey(dateKey)) return;
      try {
        await dataRepository.removeTaskFromPlan(dateKey, taskId);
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
      } catch (err) {
        notify(err.message || 'Failed to remove task from plan.', 'error');
      }
    },
    [notify]
  );

  const addNewTaskToDay = useCallback(
    async (task, dateKey = getTodayKey()) => {
      if (!isValidDateKey(dateKey)) return null;
      try {
        const created = await dataRepository.createTask({ ...task, dateKey });
        setMasterTasks((prev) => [created, ...prev]);
        setDailyPlans((prev) => ({
          ...prev,
          [dateKey]: [...(prev[dateKey] || []), created.id],
        }));
        setDailyProgress((prev) => ({
          ...prev,
          [dateKey]: { ...(prev[dateKey] || {}), [created.id]: false },
        }));
        return created.id;
      } catch (err) {
        notify(err.message || 'Failed to add task.', 'error');
        throw err;
      }
    },
    [notify]
  );

  const toggleTaskForDay = useCallback(
    async (taskId, dateKey = getTodayKey()) => {
      if (!isValidDateKey(dateKey)) return;
      const nextVal = !dailyProgress[dateKey]?.[taskId];
      setDailyProgress((prev) => ({
        ...prev,
        [dateKey]: { ...(prev[dateKey] || {}), [taskId]: nextVal },
      }));
      try {
        await dataRepository.toggleTaskInPlan(dateKey, taskId, nextVal);
      } catch (err) {
        setDailyProgress((prev) => ({
          ...prev,
          [dateKey]: { ...(prev[dateKey] || {}), [taskId]: !nextVal },
        }));
        notify(err.message || 'Failed to update task status.', 'error');
      }
    },
    [dailyProgress, notify]
  );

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
  const addSession = useCallback(
    async (session) => {
      try {
        const created = await dataRepository.createSession(session);
        setSessions((prev) => [created, ...prev]);
        return created.id;
      } catch (err) {
        notify(err.message || 'Failed to create session.', 'error');
        throw err;
      }
    },
    [notify]
  );

  const updateSession = useCallback(
    async (id, updates) => {
      try {
        const updated = await dataRepository.updateSession(id, updates);
        setSessions((prev) => prev.map((s) => (s.id === id ? updated : s)));
      } catch (err) {
        notify(err.message || 'Failed to update session.', 'error');
        throw err;
      }
    },
    [notify]
  );

  const deleteSession = useCallback(
    async (id) => {
      try {
        await dataRepository.deleteSession(id);
        setSessions((prev) => prev.filter((s) => s.id !== id));
      } catch (err) {
        notify(err.message || 'Failed to delete session.', 'error');
        throw err;
      }
    },
    [notify]
  );

  // ── Profile ──────────────────────────────────────────────────────────────────────────────
  const updateProfile = useCallback(
    async (updates) => {
      try {
        const updated = await dataRepository.updateProfile(updates);
        setProfile(updated);
      } catch (err) {
        notify(err.message || 'Failed to update profile.', 'error');
        throw err;
      }
    },
    [notify]
  );

  return (
    <AppContext.Provider
      value={{
        authStatus,
        showAuthModal,
        setShowAuthModal,
        dataLoading,
        dataError,
        retrySync: loadWorkspaceData,
        login,
        register,
        googleLogin,
        logout,
        activePage,
        setActivePage,
        sidebarOpen,
        setSidebarOpen,
        historyDate,
        setHistoryDate,
        masterTasks,
        addMasterTask,
        updateMasterTask,
        deleteMasterTask,
        dailyPlans,
        dailyProgress,
        addTaskToDay,
        removeTaskFromDay,
        addNewTaskToDay,
        toggleTaskForDay,
        getTasksForDay,
        getProgressData,
        sessions,
        addSession,
        updateSession,
        deleteSession,
        profile,
        updateProfile,
        toasts,
        notify,
        dismissToast,
        todayKey: getTodayKey,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}
