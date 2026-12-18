import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  isValidDateKey,
  isValidEmail,
  slotsOverlap,
  validateSessionPayload,
} from '../src/utils/validation.js';

describe('server/utils/validation', () => {
  it('validates real calendar YYYY-MM-DD date keys', () => {
    assert.equal(isValidDateKey('2026-12-18'), true);
    assert.equal(isValidDateKey('2024-02-29'), true);
    assert.equal(isValidDateKey('2025-02-29'), false);
    assert.equal(isValidDateKey('2026-13-01'), false);
    assert.equal(isValidDateKey('18-12-2026'), false);
  });

  it('validates email addresses', () => {
    assert.equal(isValidEmail('alex@example.com'), true);
    assert.equal(isValidEmail('invalid-email'), false);
    assert.equal(isValidEmail(''), false);
  });

  it('detects overlapping time slots including overnight wrap', () => {
    assert.equal(
      slotsOverlap({ start: '09:00', end: '12:00' }, { start: '11:00', end: '14:00' }),
      true
    );
    assert.equal(
      slotsOverlap({ start: '09:00', end: '12:00' }, { start: '12:00', end: '15:00' }),
      false
    );
    // Overnight slot 22:00 -> 02:00 overlaps with 01:00 -> 03:00
    assert.equal(
      slotsOverlap({ start: '22:00', end: '02:00' }, { start: '01:00', end: '03:00' }),
      true
    );
  });

  it('validates session payloads and rejects cross-session overlaps on shared days', () => {
    const existing = [
      {
        _id: 's1',
        label: 'Deep Work',
        days: ['Mon', 'Wed'],
        timeSlots: [{ start: '09:00', end: '12:00' }],
      },
    ];

    const overlapping = validateSessionPayload(
      {
        label: 'Study',
        days: ['Mon'],
        timeSlots: [{ start: '11:30', end: '13:00' }],
      },
      existing
    );
    assert.equal(overlapping.valid, false);
    assert.match(overlapping.errors.timeSlots, /Deep Work/);

    const nonOverlappingDay = validateSessionPayload(
      {
        label: 'Study',
        days: ['Tue'],
        timeSlots: [{ start: '10:00', end: '12:00' }],
      },
      existing
    );
    assert.equal(nonOverlappingDay.valid, true);
  });
});
