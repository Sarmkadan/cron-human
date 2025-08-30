// =============================================================================
// Author: Vladyslav Zaiets | https://sarmkadan.com
// CTO & Software Architect
// =============================================================================

'use strict';

const CronParser     = require('./src/parser');
const CronDescriptor = require('./src/descriptor');
const CronScheduler  = require('./src/scheduler');
const utils          = require('./src/utils');

// ─── CronExpression class ──────────────────────────────────────────────────

/**
 * A parsed, queryable cron expression.
 *
 * @example
 * const expr = new CronExpression('0 9 * * 1-5');
 * console.log(expr.description);   // "At 9:00 AM, Monday through Friday"
 * console.log(expr.next(3));        // [Date, Date, Date]
 */
class CronExpression {
  constructor(expression) {
    this._parsed    = CronParser.parse(expression);
    this._scheduler = new CronScheduler(this._parsed);
  }

  // ─── Properties ────────────────────────────────────────────────────────────

  /** The original cron expression string. */
  get expression() {
    return this._parsed.raw;
  }

  /** Plain-English description. */
  get description() {
    return CronDescriptor.describe(this._parsed);
  }

  /** Parsed field descriptors (minute, hour, dayOfMonth, month, dayOfWeek). */
  get fields() {
    const { minute, hour, dayOfMonth, month, dayOfWeek } = this._parsed;
    return { minute, hour, dayOfMonth, month, dayOfWeek };
  }

  // ─── Scheduling ────────────────────────────────────────────────────────────

  /**
   * Return the next `n` scheduled Date objects after `after` (default: now).
   * @param {number} n
   * @param {Date} after
   * @returns {Date[]}
   */
  next(n = 1, after = new Date()) {
    return this._scheduler.next(n, after);
  }

  /**
   * Return the previous `n` scheduled Date objects before `before` (default: now).
   * @param {number} n
   * @param {Date} before
   * @returns {Date[]}
   */
  prev(n = 1, before = new Date()) {
    return this._scheduler.prev(n, before);
  }

  /**
   * Return true if the given date matches this expression.
   * @param {Date} date
   * @returns {boolean}
   */
  matches(date) {
    return this._scheduler.matches(date);
  }

  /**
   * Return time until the next execution.
   * @param {Date} from
   * @returns {{ date: Date, ms: number, human: string } | null}
   */
  timeUntilNext(from = new Date()) {
    const [next] = this._scheduler.next(1, from);
    if (!next) return null;
    const ms = next - from;
    return { date: next, ms, human: utils.humanDuration(ms) };
  }

  /**
   * Return time elapsed since the last execution.
   * @param {Date} from
   * @returns {{ date: Date, ms: number, human: string } | null}
   */
  timeSinceLast(from = new Date()) {
    const [last] = this._scheduler.prev(1, from);
    if (!last) return null;
    const ms = from - last;
    return { date: last, ms, human: utils.humanDuration(ms) };
  }

  /**
   * Return a formatted multi-line schedule table string.
   * @param {number} n
   * @param {Date} after
   * @returns {string}
   */
  schedule(n = 5, after = new Date()) {
    const dates = this._scheduler.next(n, after);
    return utils.formatScheduleTable(dates, this._parsed.raw);
  }

  // ─── Serialization ─────────────────────────────────────────────────────────

  toString() {
    return `[CronExpression "${this._parsed.raw}"] ${this.description}`;
  }

  toJSON() {
    return {
      expression:  this._parsed.raw,
      description: this.description,
    };
  }
}

// ─── Standalone helpers ────────────────────────────────────────────────────

/**
 * Parse a cron expression and return a CronExpression instance.
 *
 * @param {string} expression
 * @returns {CronExpression}
 *
 * @example
 * const { parse } = require('@sarmkadan/cron-human');
 * const job = parse('0 9 * * 1-5');
 * console.log(job.description);  // "At 9:00 AM, Monday through Friday"
 * console.log(job.next(2));       // [Date, Date]
 */
function parse(expression) {
  return new CronExpression(expression);
}

/**
 * Validate a cron expression without throwing.
 *
 * @param {string} expression
 * @returns {{ valid: boolean, error?: string }}
 *
 * @example
 * validate('0 9 * * 1-5');  // { valid: true }
 * validate('99 * * * *');   // { valid: false, error: '...' }
 */
function validate(expression) {
  return CronParser.validate(expression);
}

/**
 * Return a plain-English description of a cron expression.
 *
 * @param {string} expression
 * @returns {string}
 *
 * @example
 * describe('0 0 1 1 *');  // "At midnight on the 1st, in January"
 */
function describe(expression) {
  return CronDescriptor.describe(CronParser.parse(expression));
}

/**
 * Return the next `n` run dates for a cron expression.
 *
 * @param {string} expression
 * @param {number} n
 * @param {Date} after
 * @returns {Date[]}
 */
function nextRuns(expression, n = 5, after = new Date()) {
  return new CronScheduler(CronParser.parse(expression)).next(n, after);
}

/**
 * Return the previous `n` run dates for a cron expression.
 *
 * @param {string} expression
 * @param {number} n
 * @param {Date} before
 * @returns {Date[]}
 */
function prevRuns(expression, n = 5, before = new Date()) {
  return new CronScheduler(CronParser.parse(expression)).prev(n, before);
}

// ─── Exports ───────────────────────────────────────────────────────────────

module.exports = {
  // Primary class
  CronExpression,

  // Standalone functions
  parse,
  validate,
  describe,
  nextRuns,
  prevRuns,

  // Utility helpers
  utils,
};
