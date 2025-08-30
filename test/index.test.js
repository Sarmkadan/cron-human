// =============================================================================
// Author: Vladyslav Zaiets | https://sarmkadan.com
// CTO & Software Architect
// =============================================================================

'use strict';

const { parse, validate, describe, nextRuns, prevRuns, CronExpression, utils } = require('../index');

let passed = 0;
let failed = 0;

function assert(condition, label) {
  if (condition) {
    console.log(`  ✓ ${label}`);
    passed++;
  } else {
    console.error(`  ✗ ${label}`);
    failed++;
  }
}

function assertEq(actual, expected, label) {
  const ok = actual === expected;
  if (!ok) console.error(`    actual:   ${actual}\n    expected: ${expected}`);
  assert(ok, label);
}

function section(name) {
  console.log(`\n${name}`);
  console.log('─'.repeat(name.length));
}

// ─── Validation ─────────────────────────────────────────────────────────────

section('Validation');
assert(validate('* * * * *').valid,          'wildcard expression is valid');
assert(validate('0 9 * * 1-5').valid,        'range day-of-week is valid');
assert(validate('*/15 * * * *').valid,       'step expression is valid');
assert(validate('@daily').valid,             '@daily alias is valid');
assert(!validate('99 * * * *').valid,        'out-of-range minute is invalid');
assert(!validate('0 25 * * *').valid,        'out-of-range hour is invalid');
assert(!validate('0 9 * *').valid,           'too few fields is invalid');
assert(!validate('a b c d e').valid,         'non-numeric tokens are invalid');

// ─── Descriptions ───────────────────────────────────────────────────────────

section('Descriptions');
assertEq(describe('* * * * *'),    'Every minute',              '* * * * *');
assertEq(describe('*/5 * * * *'),  'Every 5 minutes',           '*/5 * * * *');
assertEq(describe('0 * * * *'),    'Every hour',                '0 * * * *');
assertEq(describe('0 9 * * *'),    'At 9:00 AM',                '0 9 * * *');
assertEq(describe('30 6 * * *'),   'At 6:30 AM',                '30 6 * * *');
assertEq(describe('0 0 * * *'),    'At midnight',               '0 0 * * *');
assertEq(describe('0 12 * * *'),   'At noon',                   '0 12 * * *');
assertEq(describe('0 9 * * 1-5'),  'At 9:00 AM, Monday through Friday', '0 9 * * 1-5');
assertEq(describe('0 9 * * 1'),    'At 9:00 AM, on Mondays',   '0 9 * * 1');
assertEq(describe('0 0 1 1 *'),    'At midnight on the 1st, in January', '0 0 1 1 *');
assertEq(describe('@yearly'),      'At midnight on the 1st, in January', '@yearly');
assertEq(describe('0 0 L * *'),    'At midnight on the last day of the month', '0 0 L * *');
assertEq(describe('0 9 1 * *'),    'At 9:00 AM on the 1st',    '0 9 1 * *');
assertEq(describe('0 9,17 * * *'), 'At 9:00 AM and 5:00 PM',  '0 9,17 * * *');

// ─── Scheduling ─────────────────────────────────────────────────────────────

section('Scheduling — next runs');

const anchor = new Date('2024-01-15T08:50:00.000Z'); // Monday, 2024-01-15 08:50 UTC

{
  const dates = nextRuns('*/10 * * * *', 3, anchor);
  assert(dates.length === 3, 'returns 3 dates for */10 * * * *');
  assert(dates[0] > anchor,  'first date is after anchor');
  assert(dates[0].getUTCMinutes() % 10 === 0, 'first date falls on a 10-minute boundary');
  assert(dates[1] > dates[0], 'dates are in ascending order');
}

{
  const [next] = nextRuns('0 9 * * *', 1, anchor);
  assert(next.getUTCHours() === 9,   'daily 9 AM — hour is 9');
  assert(next.getUTCMinutes() === 0, 'daily 9 AM — minute is 0');
}

{
  // 0 9 * * 1-5 — weekdays at 9 AM
  const dates = nextRuns('0 9 * * 1-5', 5, anchor);
  assert(dates.every(d => [1,2,3,4,5].includes(d.getUTCDay())), 'all results are weekdays');
}

section('Scheduling — matches');

{
  const expr = parse('0 9 * * 1-5');
  const monday9am = new Date('2024-01-15T09:00:00.000Z');
  const saturday  = new Date('2024-01-20T09:00:00.000Z');
  assert(expr.matches(monday9am), 'Monday 9 AM matches 0 9 * * 1-5');
  assert(!expr.matches(saturday), 'Saturday does not match 0 9 * * 1-5');
}

{
  const expr = parse('*/15 * * * *');
  assert(expr.matches(new Date('2024-01-15T08:00:00Z')), ':00 matches */15');
  assert(expr.matches(new Date('2024-01-15T08:15:00Z')), ':15 matches */15');
  assert(expr.matches(new Date('2024-01-15T08:30:00Z')), ':30 matches */15');
  assert(!expr.matches(new Date('2024-01-15T08:07:00Z')), ':07 does not match */15');
}

section('Scheduling — prev runs');

{
  const dates = prevRuns('0 * * * *', 3, anchor);
  assert(dates.length === 3, 'prevRuns returns 3 dates');
  assert(dates[0] < anchor,  'prev dates are before anchor');
  assert(dates[1] < dates[0], 'prev dates are in descending order');
}

section('CronExpression — timeUntilNext');

{
  const expr = parse('*/5 * * * *');
  const result = expr.timeUntilNext(anchor);
  assert(result !== null,      'timeUntilNext returns a result');
  assert(result.ms > 0,        'ms is positive');
  assert(typeof result.human === 'string', 'human is a string');
  assert(result.date > anchor, 'date is in the future');
}

section('Utils');
assertEq(utils.dayName(0),     'Sunday',    'dayName(0)');
assertEq(utils.dayName(1),     'Monday',    'dayName(1)');
assertEq(utils.dayName(0, true), 'Sun',     'dayName(0, short)');
assertEq(utils.monthName(1),   'January',   'monthName(1)');
assertEq(utils.monthName(12),  'December',  'monthName(12)');
assertEq(utils.monthName(6, true), 'Jun',   'monthName(6, short)');
assertEq(utils.daysInMonth(2024, 2), 29,    'Feb 2024 has 29 days (leap year)');
assertEq(utils.daysInMonth(2023, 2), 28,    'Feb 2023 has 28 days');
assert(utils.isLeapYear(2024),              '2024 is a leap year');
assert(!utils.isLeapYear(2023),             '2023 is not a leap year');

{
  const tbl = utils.formatScheduleTable(nextRuns('0 9 * * 1-5', 3, anchor), '0 9 * * 1-5');
  assert(typeof tbl === 'string' && tbl.includes('0 9 * * 1-5'), 'formatScheduleTable returns string with expression');
}

section('CronExpression — schedule()');
{
  const expr = parse('0 9 * * 1-5');
  const tbl  = expr.schedule(3, anchor);
  assert(tbl.includes('0 9 * * 1-5'), 'schedule() table contains expression');
  assert(tbl.split('\n').length >= 4,  'schedule() table has header + rows');
}

// ─── Summary ─────────────────────────────────────────────────────────────────

console.log(`\n${'═'.repeat(40)}`);
console.log(`Results: ${passed} passed, ${failed} failed`);
if (failed > 0) {
  process.exit(1);
} else {
  console.log('All tests passed.');
}
