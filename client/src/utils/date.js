/**
 * Local-timezone-safe date helpers for YYYY-MM-DD keys.
 * Avoids Date.prototype.toISOString() which shifts dates in non-UTC timezones.
 */

const DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Returns today's date key in local timezone (YYYY-MM-DD).
 */
export function getTodayKey(now = new Date()) {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Validates whether a string is a real YYYY-MM-DD calendar date.
 */
export function isValidDateKey(dateKey) {
  if (typeof dateKey !== 'string' || !DATE_KEY_RE.test(dateKey)) {
    return false;
  }
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return (
    dt.getFullYear() === y &&
    dt.getMonth() === m - 1 &&
    dt.getDate() === d
  );
}

/**
 * Parses a YYYY-MM-DD key into a local midnight Date.
 * Returns null if invalid.
 */
export function parseDateKey(dateKey) {
  if (!isValidDateKey(dateKey)) return null;
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/**
 * Formats a YYYY-MM-DD key into a full human-readable local date.
 */
export function formatFullDate(dateKey) {
  const dt = parseDateKey(dateKey);
  if (!dt) return dateKey || '';
  return dt.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

/**
 * Formats a YYYY-MM-DD key into a short label (e.g., "Mon, Dec 14").
 */
export function formatShortDate(dateKey) {
  const dt = parseDateKey(dateKey);
  if (!dt) return dateKey || '';
  return dt.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

/**
 * Returns the exact integer number of calendar days between two YYYY-MM-DD keys (a - b).
 */
export function diffCalendarDays(dateKeyA, dateKeyB) {
  const a = parseDateKey(dateKeyA);
  const b = parseDateKey(dateKeyB);
  if (!a || !b) return NaN;
  const utcA = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const utcB = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((utcA - utcB) / 86400000);
}

/**
 * Returns a greeting based on the current local hour.
 */
export function getTimeGreeting(now = new Date()) {
  const h = now.getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}
