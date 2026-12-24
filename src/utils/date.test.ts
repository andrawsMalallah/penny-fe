import test from 'node:test';
import assert from 'node:assert/strict';
import {
  currentYear,
  daysUntil,
  formatDateRange,
  formatDayHeading,
  formatMonthName,
  formatShortMonth,
  formatRelativeDays,
  shiftDays,
  shiftMonth,
  isValidYMD,
  formatDisplayDate,
  formatMonthLabel,
  todayYMD,
} from './date';

test('shiftMonth crosses year boundaries accurately', () => {
  assert.equal(shiftMonth('2026-01', -1), '2025-12');
  assert.equal(shiftMonth('2026-12', 1), '2027-01');
  assert.equal(shiftMonth('2026-06', -6), '2025-12');
});

test('isValidYMD validates Gregorian calendar dates strictly', () => {
  assert.equal(isValidYMD('2026-02-28'), true);
  assert.equal(isValidYMD('2026-02-29'), false);
  assert.equal(isValidYMD('2024-02-29'), true);
  assert.equal(isValidYMD('2026-13-01'), false);
});

test('formatDisplayDate does not shift calendar day across timezones', () => {
  assert.equal(formatDisplayDate('2026-03-01', 'en'), 'Mar 1, 2026');
  assert.equal(formatMonthLabel('2026-11', 'en'), 'November 2026');
});

test('todayYMD respects supplied IANA timezone', () => {
  // 2026-05-01T01:30:00Z is still 2026-04-30 in America/Los_Angeles (UTC-7)
  // and already 2026-05-01 in Asia/Baghdad (UTC+3)
  const instant = new Date('2026-05-01T01:30:00Z');
  assert.equal(todayYMD('America/Los_Angeles', instant), '2026-04-30');
  assert.equal(todayYMD('Asia/Baghdad', instant), '2026-05-01');
});

test('shiftDays and daysUntil count calendar days across months and leap years', () => {
  assert.equal(shiftDays('2026-12-28', 7), '2027-01-04');
  assert.equal(shiftDays('2024-03-01', -1), '2024-02-29');
  assert.equal(daysUntil('2027-01-04', '2026-12-28'), 7);
  assert.equal(daysUntil('2026-12-20', '2026-12-24'), -4);
  assert.equal(daysUntil('2026-12-24', '2026-12-24'), 0);
});

test('formatRelativeDays reads naturally in both languages', () => {
  assert.equal(formatRelativeDays(0, 'en'), 'today');
  assert.equal(formatRelativeDays(1, 'en'), 'tomorrow');
  assert.equal(formatRelativeDays(6, 'en'), 'in 6 days');
  assert.equal(formatRelativeDays(-4, 'en'), '4 days ago');
  assert.match(formatRelativeDays(6, 'ar'), /[\u0600-\u06ff]/);
});

test('month names stay inside their month, and Arabic charts use the number', () => {
  assert.equal(formatMonthName('2026-12', 'en'), 'December');
  assert.equal(formatShortMonth('2026-12', 'en'), 'Dec');
  assert.equal(formatShortMonth('2026-09', 'ar'), '9');
});

test('a day heading names the year only when it is another one', () => {
  assert.equal(formatDayHeading('2026-12-24', '2026-12-24', 'en').includes('2026'), false);
  assert.equal(formatDayHeading('2025-12-24', '2026-12-24', 'en').includes('2025'), true);
});

test('the year in About follows the clock', () => {
  assert.equal(currentYear(new Date(2031, 5, 1)), '2031');
});

test('a range of dates names a shared month and year once', () => {
  // Browsers put different kinds of spaces around the dash.
  const range = (start: string, end: string, locale: 'en' | 'ar' = 'en') =>
    formatDateRange(start, end, locale).replace(/\s/g, ' ');
  assert.equal(range('2026-11-01', '2026-11-24'), 'Nov 1 – 24, 2026');
  assert.equal(range('2025-01-01', '2025-12-24'), 'Jan 1 – Dec 24, 2025');
  assert.equal(range('2025-12-20', '2026-01-03'), 'Dec 20, 2025 – Jan 3, 2026');
  assert.equal(range('2026-11-01', '2026-11-24', 'ar').match(/2026/g)?.length, 1);
});
