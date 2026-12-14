export const VALID_CATEGORIES = ['Work', 'Study', 'Personal', 'Health', 'General'];
export const VALID_PRIORITIES = ['High', 'Medium', 'Low'];
export const VALID_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidDateKey(dateKey) {
  if (typeof dateKey !== 'string' || !DATE_KEY_RE.test(dateKey)) return false;
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

export function isValidEmail(email) {
  return typeof email === 'string' && EMAIL_RE.test(email.trim());
}

function timeToMinutes(hhmm) {
  if (!TIME_RE.test(hhmm)) return NaN;
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

function expandSlotIntervals(slot) {
  const start = timeToMinutes(slot.start);
  const end = timeToMinutes(slot.end);
  if (Number.isNaN(start) || Number.isNaN(end) || start === end) return [];
  if (end > start) return [[start, end]];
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

export function validateSessionPayload(payload, existingSessions = [], editingId = null) {
  const errors = {};
  const label = typeof payload.label === 'string' ? payload.label.trim() : '';

  if (!label) {
    errors.label = 'Session name is required.';
  } else if (label.length > 60) {
    errors.label = 'Session name must be 60 characters or fewer.';
  }

  const days = Array.isArray(payload.days)
    ? payload.days.filter((d) => VALID_DAYS.includes(d))
    : [];
  if (days.length === 0) {
    errors.days = 'Select at least one valid day of the week.';
  }

  const slots = Array.isArray(payload.timeSlots) ? payload.timeSlots : [];
  if (slots.length === 0) {
    errors.timeSlots = 'Add at least one time slot.';
    return { valid: false, errors };
  }

  for (let i = 0; i < slots.length; i++) {
    const s = slots[i];
    if (!s || !TIME_RE.test(s.start) || !TIME_RE.test(s.end)) {
      errors.timeSlots = `Time slot ${i + 1} has an invalid HH:MM format.`;
      break;
    }
    if (s.start === s.end) {
      errors.timeSlots = `Time slot ${i + 1}: start and end times cannot be identical.`;
      break;
    }
  }

  if (!errors.timeSlots) {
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
    const others = existingSessions.filter((s) => String(s._id) !== String(editingId));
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
