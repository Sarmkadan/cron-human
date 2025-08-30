// =============================================================================
// Author: Vladyslav Zaiets | https://sarmkadan.com
// CTO & Software Architect
// =============================================================================

'use strict';

const { DAY_NAMES_FULL, DAY_NAMES_SHORT, MONTH_NAMES_FULL, MONTH_NAMES_SHORT } = require('./constants');

/**
 * Format a Date to a locale-aware human string.
 * Falls back to ISO format in environments without Intl support.
 */
function formatDate(date, options = {}) {
  if (!(date instanceof Date) || isNaN(date)) {
    throw new TypeError('Expected a valid Date object');
  }
  const {
    includeTime = true,
    includeSeconds = false,
    use24h = false,
    locale = 'en-US',
  } = options;

  const intlOpts = {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  };

  if (includeTime) {
    intlOpts.hour = '2-digit';
    intlOpts.minute = '2-digit';
    if (includeSeconds) intlOpts.second = '2-digit';
    if (use24h) intlOpts.hour12 = false;
  }

  try {
    return new Intl.DateTimeFormat(locale, intlOpts).format(date);
  } catch (_) {
    return date.toISOString();
  }
}

/**
 * Convert a millisecond duration to a compact human string.
 * e.g. 90061000 → "1 day"
 */
function humanDuration(ms) {
  if (typeof ms !== 'number' || isNaN(ms)) return 'unknown';
  const abs = Math.abs(ms);

  const seconds = Math.floor(abs / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours   = Math.floor(minutes / 60);
  const days    = Math.floor(hours   / 24);
  const weeks   = Math.floor(days    / 7);
  const months  = Math.floor(days    / 30);
  const years   = Math.floor(days    / 365);

  if (years   >= 1) return `${years}  year${years  !== 1 ? 's' : ''}`;
  if (months  >= 1) return `${months} month${months !== 1 ? 's' : ''}`;
  if (weeks   >= 1) return `${weeks}  week${weeks   !== 1 ? 's' : ''}`;
  if (days    >= 1) return `${days}   day${days     !== 1 ? 's' : ''}`;
  if (hours   >= 1) return `${hours}  hour${hours   !== 1 ? 's' : ''}`;
  if (minutes >= 1) return `${minutes} minute${minutes !== 1 ? 's' : ''}`;
  return `${seconds} second${seconds !== 1 ? 's' : ''}`;
}

/**
 * Return the number of days in a given month (1-based).
 */
function daysInMonth(year, month) {
  return new Date(year, month, 0).getDate();
}

/**
 * Return whether the given year is a leap year.
 */
function isLeapYear(year) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/**
 * Return the day-of-week name for a 0-based index (0 = Sunday).
 */
function dayName(dow, short = false) {
  return (short ? DAY_NAMES_SHORT : DAY_NAMES_FULL)[((dow % 7) + 7) % 7];
}

/**
 * Return the month name for a 1-based month number.
 */
function monthName(month, short = false) {
  if (month < 1 || month > 12) throw new RangeError(`Month must be 1–12, got ${month}`);
  return (short ? MONTH_NAMES_SHORT : MONTH_NAMES_FULL)[month - 1];
}

/**
 * Build a readable schedule summary table string for CLI output.
 * @param {Date[]} dates - Array of dates to format
 * @param {string} expression - The cron expression (for the header)
 */
function formatScheduleTable(dates, expression) {
  if (!dates.length) return '(no upcoming runs)';

  const pad = n => String(n).padStart(2, '0');
  const fmtRow = (d, i) => {
    const dow  = DAY_NAMES_SHORT[d.getDay()];
    const mon  = MONTH_NAMES_SHORT[d.getMonth()];
    const date = pad(d.getDate());
    const yr   = d.getFullYear();
    const hh   = pad(d.getHours());
    const mm   = pad(d.getMinutes());
    return `  ${String(i + 1).padStart(2)}. ${dow} ${mon} ${date} ${yr}  ${hh}:${mm}`;
  };

  const header = `Upcoming runs for: ${expression}`;
  const sep    = '─'.repeat(header.length + 2);
  return [header, sep, ...dates.map(fmtRow)].join('\n');
}

module.exports = {
  formatDate,
  humanDuration,
  daysInMonth,
  isLeapYear,
  dayName,
  monthName,
  formatScheduleTable,
};
