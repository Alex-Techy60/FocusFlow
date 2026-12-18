import { describe, it, expect } from 'vitest';
import {
  getTodayKey,
  isValidDateKey,
  diffCalendarDays,
} from '../utils/date';
import {
  sanitizeMasterTasks,
  sanitizeDailyPlans,
  sanitizeDailyProgress,
  sanitizeSessions,
} from '../utils/storage';
import { validateTask, validateSession, validateProfile } from '../utils/validation';

describe('date utilities', () => {
  it('formats local YYYY-MM-DD keys without UTC shift', () => {
    const dt = new Date(2026, 11, 18, 0, 30, 0); // Dec 18 00:30 local
    expect(getTodayKey(dt)).toBe('2026-12-18');
  });

  it('validates calendar dates and computes exact day diffs', () => {
    expect(isValidDateKey('2026-12-18')).toBe(true);
    expect(isValidDateKey('2026-02-30')).toBe(false);
    expect(diffCalendarDays('2026-12-18', '2026-12-15')).toBe(3);
  });
});

describe('storage sanitizers', () => {
  it('strips corrupted entries and legacy completed flags from masterTasks', () => {
    const res = sanitizeMasterTasks([
      null,
      { id: '1', title: '  Write tests  ', category: 'Work', priority: 'High', completed: true },
      { id: '2', title: '' },
    ]);
    expect(res.repaired).toBe(true);
    expect(res.value).toHaveLength(1);
    expect(res.value[0].title).toBe('Write tests');
    expect('completed' in res.value[0]).toBe(false);
  });

  it('recovers from non-object dailyPlans and dailyProgress', () => {
    expect(sanitizeDailyPlans('corrupt').value).toEqual({});
    expect(sanitizeDailyProgress(null).value).toEqual({});
  });

  it('filters invalid sessions', () => {
    const res = sanitizeSessions([
      { id: 's1', label: 'Work', days: ['Mon'], timeSlots: [{ start: '09:00', end: '12:00' }] },
      { id: 's2', label: 'Broken', days: ['Mon'], timeSlots: [] },
    ]);
    expect(res.repaired).toBe(true);
    expect(res.value).toHaveLength(1);
  });
});

describe('domain validation', () => {
  it('validates tasks and profiles', () => {
    expect(validateTask({ title: '' }).valid).toBe(false);
    expect(validateTask({ title: 'Valid task', category: 'Work', priority: 'High' }).valid).toBe(true);
    expect(validateProfile({ email: 'bad-email' }).valid).toBe(false);
    expect(validateProfile({ email: 'alex@example.com', age: '25' }).valid).toBe(true);
  });

  it('rejects overlapping sessions on shared days', () => {
    const existing = [
      { id: 's1', label: 'Work', days: ['Mon'], timeSlots: [{ start: '09:00', end: '13:00' }] },
    ];
    const res = validateSession(
      { label: 'Study', days: ['Mon'], timeSlots: [{ start: '12:00', end: '14:00' }] },
      existing
    );
    expect(res.valid).toBe(false);
    expect(res.errors.timeSlots).toContain('Work');
  });
});
