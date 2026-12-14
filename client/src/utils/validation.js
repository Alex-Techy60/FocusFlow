import { VALID_CATEGORIES, VALID_PRIORITIES } from './storage';

const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Validates a task payload. Returns { valid, errors }.
 */
export function validateTask({ title, description = '', category, priority }) {
  const errors = {};
  const trimmedTitle = typeof title === 'string' ? title.trim() : '';

  if (!trimmedTitle) {
    errors.title = 'Task title is required.';
  } else if (trimmedTitle.length > 120) {
    errors.title = 'Task title must be 120 characters or fewer.';
  }

  if (typeof description === 'string' && description.trim().length > 500) {
    errors.description = 'Description must be 500 characters or fewer.';
  }

  if (category && !VALID_CATEGORIES.includes(category)) {
    errors.category = 'Please select a valid category.';
  }

  if (priority && !VALID_PRIORITIES.includes(priority)) {
    errors.priority = 'Please select a valid priority.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

/**
 * Converts HH:MM to minutes from midnight.
 */
export function timeToMinutes(hhmm) {
  if (!TIME_RE.test(hhmm)) return NaN;
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

/**
 * Expands a time slot into [start, end] minute intervals, handling overnight wrap (e.g. 21:00 -> 03:00).
 */
function expandSlotIntervals(slot) {
  const start = timeToMinutes(slot.start);
  const end = timeToMinutes(slot.end);
  if (Number.isNaN(start) || Number.isNaN(end) || start === end) return [];
  if (end > start) {
    return [[start, end]];
  }
  // Overnight slot wraps past midnight: [start, 1440) and [0, end)
  return [
    [start, 1440],
    [0, end],
  ];
}

function intervalsOverlap(a, b) {
  return a[0] < b[1] && b[0] < a[1];
}

export function slotsOverlap(slotA, slotB) {
  const intsA = expandSlotIntervals(slotA);
  const intsB = expandSlotIntervals(slotB);
  for (const ia of intsA) {
    for (const ib of intsB) {
      if (intervalsOverlap(ia, ib)) return true;
    }
  }
  return false;
}

/**
 * Validates a session payload including:
 * - non-empty label
 * - at least one active day
 * - valid HH:MM time slots where start !== end
 * - no overlapping slots within the same session
 * - no overlapping slots with other existing sessions on shared active days
 */
export function validateSession(session, existingSessions = [], editingId = null) {
  const errors = {};
  const label = typeof session.label === 'string' ? session.label.trim() : '';

  if (!label) {
    errors.label = 'Session name is required.';
  } else if (label.length > 60) {
    errors.label = 'Session name must be 60 characters or fewer.';
  }

  const days = Array.isArray(session.days) ? session.days : [];
  if (days.length === 0) {
    errors.days = 'Select at least one day of the week.';
  }

  const slots = Array.isArray(session.timeSlots) ? session.timeSlots : [];
  if (slots.length === 0) {
    errors.timeSlots = 'Add at least one time slot.';
    return { valid: false, errors };
  }

  for (let i = 0; i < slots.length; i++) {
    const s = slots[i];
    if (!TIME_RE.test(s.start) || !TIME_RE.test(s.end)) {
      errors.timeSlots = `Time slot ${i + 1} has an invalid time format.`;
      break;
    }
    if (s.start === s.end) {
      errors.timeSlots = `Time slot ${i + 1}: start and end times cannot be identical.`;
      break;
    }
  }

  if (!errors.timeSlots) {
    // Check intra-session overlaps
    for (let i = 0; i < slots.length; i++) {
      for (let j = i + 1; j < slots.length; j++) {
        if (slotsOverlap(slots[i], slots[j])) {
          errors.timeSlots = `Time slots ${i + 1} and ${j + 1} overlap.`;
          break;
        }
      }
      if (errors.timeSlots) break;
    }
  }

  if (!errors.timeSlots && days.length > 0) {
    // Check overlaps against other sessions on shared days
    const others = existingSessions.filter((s) => s.id !== editingId);
    for (const other of others) {
      const sharedDays = (other.days || []).filter((d) => days.includes(d));
      if (sharedDays.length === 0) continue;

      for (const slot of slots) {
        for (const otherSlot of other.timeSlots || []) {
          if (slotsOverlap(slot, otherSlot)) {
            errors.timeSlots = `Overlaps with "${other.label}" (${otherSlot.start}–${otherSlot.end}) on ${sharedDays.join(', ')}.`;
            break;
          }
        }
        if (errors.timeSlots) break;
      }
      if (errors.timeSlots) break;
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

/**
 * Validates profile fields.
 */
export function validateProfile(profile) {
  const errors = {};
  const name = typeof profile.name === 'string' ? profile.name.trim() : '';
  const email = typeof profile.email === 'string' ? profile.email.trim() : '';
  const age = profile.age !== undefined && profile.age !== null ? String(profile.age).trim() : '';

  if (name.length > 80) {
    errors.name = 'Name must be 80 characters or fewer.';
  }

  if (age !== '') {
    const num = Number(age);
    if (!Number.isInteger(num) || num < 1 || num > 120) {
      errors.age = 'Age must be a whole number between 1 and 120.';
    }
  }

  if (email !== '' && !EMAIL_RE.test(email)) {
    errors.email = 'Please enter a valid email address.';
  }

  if (typeof profile.bio === 'string' && profile.bio.trim().length > 300) {
    errors.bio = 'Bio must be 300 characters or fewer.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}
