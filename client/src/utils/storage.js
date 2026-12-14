import { isValidDateKey } from './date';

export const STORAGE_KEYS = {
  MASTER_TASKS: 'ff_masterTasks',
  DAILY_PLANS: 'ff_dailyPlans',
  DAILY_PROGRESS: 'ff_dailyProgress',
  SESSIONS: 'ff_sessions',
  PROFILE: 'ff_profile',
  SIDEBAR_OPEN: 'ff_sidebarOpen',
};

export const VALID_CATEGORIES = ['Work', 'Study', 'Personal', 'Health', 'General'];
export const VALID_PRIORITIES = ['High', 'Medium', 'Low'];
export const VALID_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/**
 * Safely reads and validates JSON from localStorage.
 * If data is corrupted or fails validation, returns fallback and optionally repairs storage.
 */
export function loadStorage(key, fallback, sanitize) {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    const parsed = JSON.parse(raw);
    if (typeof sanitize === 'function') {
      const result = sanitize(parsed);
      if (result.repaired) {
        saveStorage(key, result.value);
      }
      return result.value;
    }
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

export function saveStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

/**
 * Sanitizers for each persisted domain entity to recover from corrupted/legacy data.
 */
export function sanitizeMasterTasks(raw) {
  if (!Array.isArray(raw)) return { value: [], repaired: true };
  let repaired = false;
  const seen = new Set();
  const clean = [];

  for (const item of raw) {
    if (!item || typeof item !== 'object' || typeof item.title !== 'string' || !item.title.trim()) {
      repaired = true;
      continue;
    }
    const id = typeof item.id === 'string' && item.id ? item.id : crypto.randomUUID();
    if (seen.has(id)) {
      repaired = true;
      continue;
    }
    seen.add(id);

    const category = VALID_CATEGORIES.includes(item.category) ? item.category : 'General';
    const priority = VALID_PRIORITIES.includes(item.priority) ? item.priority : 'Medium';
    const createdAt = isValidDateKey(item.createdAt) ? item.createdAt : '';

    // Strip legacy `completed` field from master task library (single source of truth is dailyProgress)
    if ('completed' in item) repaired = true;

    clean.push({
      id,
      title: item.title.trim(),
      description: typeof item.description === 'string' ? item.description.trim() : '',
      category,
      priority,
      createdAt,
    });
  }

  return { value: clean, repaired };
}

export function sanitizeDailyPlans(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { value: {}, repaired: true };
  }
  let repaired = false;
  const clean = {};

  for (const [dateKey, ids] of Object.entries(raw)) {
    if (!isValidDateKey(dateKey) || !Array.isArray(ids)) {
      repaired = true;
      continue;
    }
    const uniqueIds = [...new Set(ids.filter((id) => typeof id === 'string' && id.length > 0))];
    if (uniqueIds.length !== ids.length) repaired = true;
    clean[dateKey] = uniqueIds;
  }

  return { value: clean, repaired };
}

export function sanitizeDailyProgress(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { value: {}, repaired: true };
  }
  let repaired = false;
  const clean = {};

  for (const [dateKey, map] of Object.entries(raw)) {
    if (!isValidDateKey(dateKey) || !map || typeof map !== 'object' || Array.isArray(map)) {
      repaired = true;
      continue;
    }
    const dayClean = {};
    for (const [taskId, val] of Object.entries(map)) {
      if (typeof taskId === 'string' && taskId.length > 0) {
        dayClean[taskId] = Boolean(val);
      } else {
        repaired = true;
      }
    }
    clean[dateKey] = dayClean;
  }

  return { value: clean, repaired };
}

export function sanitizeSessions(raw) {
  if (!Array.isArray(raw)) return { value: [], repaired: true };
  let repaired = false;
  const clean = [];

  for (const item of raw) {
    if (!item || typeof item !== 'object' || typeof item.label !== 'string' || !item.label.trim()) {
      repaired = true;
      continue;
    }
    const id = typeof item.id === 'string' && item.id ? item.id : crypto.randomUUID();
    const days = Array.isArray(item.days)
      ? item.days.filter((d) => VALID_DAYS.includes(d))
      : [...VALID_DAYS];
    const timeSlots = Array.isArray(item.timeSlots)
      ? item.timeSlots.filter(
          (s) =>
            s &&
            typeof s.start === 'string' &&
            typeof s.end === 'string' &&
            /^\d{2}:\d{2}$/.test(s.start) &&
            /^\d{2}:\d{2}$/.test(s.end)
        )
      : [];

    if (timeSlots.length === 0) {
      repaired = true;
      continue;
    }

    clean.push({
      id,
      label: item.label.trim(),
      description: typeof item.description === 'string' ? item.description.trim() : '',
      color: typeof item.color === 'string' && item.color ? item.color : '#3b82f6',
      days: days.length > 0 ? days : [...VALID_DAYS],
      timeSlots,
    });
  }

  return { value: clean, repaired };
}

export const DEFAULT_PROFILE = {
  name: '',
  age: '',
  profession: '',
  email: '',
  bio: '',
};

export function sanitizeProfile(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { value: { ...DEFAULT_PROFILE }, repaired: true };
  }
  return {
    value: {
      name: typeof raw.name === 'string' ? raw.name : '',
      age: raw.age !== undefined && raw.age !== null ? String(raw.age) : '',
      profession: typeof raw.profession === 'string' ? raw.profession : '',
      email: typeof raw.email === 'string' ? raw.email : '',
      bio: typeof raw.bio === 'string' ? raw.bio : '',
    },
    repaired: false,
  };
}
