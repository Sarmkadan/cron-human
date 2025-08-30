// =============================================================================
// Author: Vladyslav Zaiets | https://sarmkadan.com
// CTO & Software Architect
// =============================================================================

'use strict';

const FIELDS = [
  { name: 'minute',     min: 0,  max: 59 },
  { name: 'hour',       min: 0,  max: 23 },
  { name: 'dayOfMonth', min: 1,  max: 31 },
  { name: 'month',      min: 1,  max: 12 },
  { name: 'dayOfWeek',  min: 0,  max: 7  },
];

const MONTH_NAMES_FULL = [
  'January', 'February', 'March',     'April',   'May',      'June',
  'July',    'August',   'September', 'October', 'November', 'December',
];

const MONTH_NAMES_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

const DAY_NAMES_FULL = [
  'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday',
];

const DAY_NAMES_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const ALIASES = {
  '@yearly':    '0 0 1 1 *',
  '@annually':  '0 0 1 1 *',
  '@monthly':   '0 0 1 * *',
  '@weekly':    '0 0 * * 0',
  '@daily':     '0 0 * * *',
  '@midnight':  '0 0 * * *',
  '@hourly':    '0 * * * *',
};

const ORDINALS = [
  '', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th',
  '11th', '12th', '13th', '14th', '15th', '16th', '17th', '18th', '19th', '20th',
  '21st', '22nd', '23rd', '24th', '25th', '26th', '27th', '28th', '29th', '30th', '31st',
];

module.exports = {
  FIELDS,
  MONTH_NAMES_FULL,
  MONTH_NAMES_SHORT,
  DAY_NAMES_FULL,
  DAY_NAMES_SHORT,
  ALIASES,
  ORDINALS,
};
