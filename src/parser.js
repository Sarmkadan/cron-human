// =============================================================================
// Author: Vladyslav Zaiets | https://sarmkadan.com
// CTO & Software Architect
// =============================================================================

'use strict';

const { FIELDS, ALIASES } = require('./constants');

class CronParser {
  /**
   * Parse a cron expression string into structured field descriptors.
   * Supports standard 5-field cron and the common @ aliases.
   */
  static parse(expression) {
    if (typeof expression !== 'string') {
      throw new TypeError('Cron expression must be a string');
    }

    const trimmed = expression.trim();
    const alias = ALIASES[trimmed.toLowerCase()];
    if (alias) return CronParser.parse(alias);

    const parts = trimmed.split(/\s+/);
    if (parts.length !== 5) {
      throw new Error(
        `Invalid cron expression: expected 5 fields, got ${parts.length}. ` +
        `Format: <minute> <hour> <day-of-month> <month> <day-of-week>`
      );
    }

    const [minuteStr, hourStr, domStr, monthStr, dowStr] = parts;

    return {
      raw:        trimmed,
      minute:     CronParser._parseField(minuteStr, FIELDS[0]),
      hour:       CronParser._parseField(hourStr,   FIELDS[1]),
      dayOfMonth: CronParser._parseField(domStr,    FIELDS[2]),
      month:      CronParser._parseField(monthStr,  FIELDS[3]),
      dayOfWeek:  CronParser._parseField(dowStr,    FIELDS[4]),
    };
  }

  static _parseField(str, field) {
    const { min, max, name } = field;

    if (str === '*' || str === '?') {
      return { type: 'any', raw: str };
    }

    // */n  — step from field minimum
    const stepWild = str.match(/^\*\/(\d+)$/);
    if (stepWild) {
      const step = parseInt(stepWild[1], 10);
      CronParser._assertStep(step, name);
      return { type: 'step', start: min, end: max, step, raw: str };
    }

    // L  — last day of month or last day of week
    if (str === 'L') {
      if (name !== 'dayOfMonth' && name !== 'dayOfWeek') {
        throw new Error(`"L" modifier is not supported for field "${name}"`);
      }
      return { type: 'last', raw: str };
    }

    // L-n  — N days before end of month
    const lastOff = str.match(/^L-(\d+)$/);
    if (lastOff) {
      return { type: 'lastOffset', offset: parseInt(lastOff[1], 10), raw: str };
    }

    // nW  — nearest weekday to day n
    const weekdayM = str.match(/^(\d+)W$/);
    if (weekdayM) {
      const day = parseInt(weekdayM[1], 10);
      CronParser._assertValue(day, min, max, name);
      return { type: 'weekday', day, raw: str };
    }

    // LW  — last weekday of the month
    if (str === 'LW') {
      return { type: 'lastWeekday', raw: str };
    }

    // d#n  — nth weekday of month
    const nth = str.match(/^(\d+)#(\d+)$/);
    if (nth) {
      const dow = parseInt(nth[1], 10);
      const n   = parseInt(nth[2], 10);
      if (n < 1 || n > 5) throw new RangeError(`"#" occurrence must be 1-5, got ${n}`);
      return { type: 'nth', dow, nth: n, raw: str };
    }

    // Comma list — each element may itself be a range or step
    if (str.includes(',')) {
      const values = str.split(',').map(v => CronParser._parseSimple(v, min, max, name));
      return { type: 'list', values, raw: str };
    }

    // a-b/n  — range with step
    const rangeStep = str.match(/^(\d+)-(\d+)\/(\d+)$/);
    if (rangeStep) {
      const start = parseInt(rangeStep[1], 10);
      const end   = parseInt(rangeStep[2], 10);
      const step  = parseInt(rangeStep[3], 10);
      CronParser._assertRange(start, end, min, max, name);
      CronParser._assertStep(step, name);
      return { type: 'step', start, end, step, raw: str };
    }

    // a-b  — range
    const range = str.match(/^(\d+)-(\d+)$/);
    if (range) {
      const start = parseInt(range[1], 10);
      const end   = parseInt(range[2], 10);
      CronParser._assertRange(start, end, min, max, name);
      return { type: 'range', start, end, raw: str };
    }

    // Single numeric value
    const num = parseInt(str, 10);
    if (isNaN(num)) throw new Error(`Invalid token "${str}" in field "${name}"`);
    CronParser._assertValue(num, min, max, name);
    return { type: 'value', value: num, raw: str };
  }

  static _parseSimple(str, min, max, name) {
    const rangeStep = str.match(/^(\d+)-(\d+)\/(\d+)$/);
    if (rangeStep) {
      const start = parseInt(rangeStep[1], 10);
      const end   = parseInt(rangeStep[2], 10);
      const step  = parseInt(rangeStep[3], 10);
      CronParser._assertRange(start, end, min, max, name);
      return { type: 'step', start, end, step };
    }
    const range = str.match(/^(\d+)-(\d+)$/);
    if (range) {
      const start = parseInt(range[1], 10);
      const end   = parseInt(range[2], 10);
      CronParser._assertRange(start, end, min, max, name);
      return { type: 'range', start, end };
    }
    const num = parseInt(str, 10);
    if (isNaN(num)) throw new Error(`Invalid value "${str}" in list for field "${name}"`);
    CronParser._assertValue(num, min, max, name);
    return { type: 'value', value: num };
  }

  static _assertValue(val, min, max, name) {
    if (val < min || val > max) {
      throw new RangeError(`Value ${val} out of range [${min}–${max}] for field "${name}"`);
    }
  }

  static _assertRange(start, end, min, max, name) {
    CronParser._assertValue(start, min, max, name);
    CronParser._assertValue(end,   min, max, name);
    if (start > end) {
      throw new RangeError(`Invalid range ${start}-${end}: start must be ≤ end in field "${name}"`);
    }
  }

  static _assertStep(step, name) {
    if (step < 1) throw new RangeError(`Step must be ≥ 1 in field "${name}"`);
  }

  /**
   * Expand a simple field descriptor to a sorted array of concrete values.
   * Returns null for complex types (last, weekday, nth) that need special logic.
   */
  static expandField(field, min, max) {
    switch (field.type) {
      case 'any':
        return Array.from({ length: max - min + 1 }, (_, i) => i + min);

      case 'value':
        return [field.value];

      case 'range':
        return Array.from({ length: field.end - field.start + 1 }, (_, i) => i + field.start);

      case 'step': {
        const result = [];
        for (let i = field.start; i <= field.end; i += field.step) result.push(i);
        return result;
      }

      case 'list': {
        const set = new Set();
        for (const item of field.values) {
          const expanded = CronParser.expandField(item, min, max);
          if (expanded) expanded.forEach(v => set.add(v));
        }
        return Array.from(set).sort((a, b) => a - b);
      }

      default:
        return null; // last, lastOffset, weekday, lastWeekday, nth
    }
  }

  /** Validate without throwing; returns { valid, error? }. */
  static validate(expression) {
    try {
      CronParser.parse(expression);
      return { valid: true };
    } catch (err) {
      return { valid: false, error: err.message };
    }
  }
}

module.exports = CronParser;
