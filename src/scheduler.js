// =============================================================================
// Author: Vladyslav Zaiets | https://sarmkadan.com
// CTO & Software Architect
// =============================================================================

'use strict';

const CronParser = require('./parser');

const MAX_ITER = 366 * 24 * 60 * 2; // safety cap: ~2 years of minutes

class CronScheduler {
  constructor(parsed) {
    this._parsed = parsed;

    this._minutes = CronParser.expandField(parsed.minute,     0,  59);
    this._hours   = CronParser.expandField(parsed.hour,       0,  23);
    this._doms    = CronParser.expandField(parsed.dayOfMonth, 1,  31);
    this._months  = CronParser.expandField(parsed.month,      1,  12);

    const rawDows = CronParser.expandField(parsed.dayOfWeek,  0,   7);
    this._dows = rawDows
      ? [...new Set(rawDows.map(d => (d === 7 ? 0 : d)))].sort((a, b) => a - b)
      : null;
  }

  /**
   * Return the next `n` dates that match the expression, starting after `after`.
   */
  next(n = 1, after = new Date()) {
    return this._walk(n, after, 1);
  }

  /**
   * Return the previous `n` dates that match the expression, before `before`.
   */
  prev(n = 1, before = new Date()) {
    return this._walk(n, before, -1);
  }

  /**
   * Return true if `date` matches this cron expression (seconds/ms are ignored).
   */
  matches(date) {
    const d = new Date(date);
    d.setSeconds(0, 0);
    return (
      this._okMonth(d) &&
      this._okDay(d)   &&
      this._okHour(d)  &&
      this._okMinute(d)
    );
  }

  // ─── Core walker ───────────────────────────────────────────────────────────

  _walk(n, anchor, dir) {
    const results = [];
    const d = new Date(anchor);
    d.setSeconds(0, 0);

    // Advance/rewind by one minute before entering the loop
    d.setMinutes(d.getMinutes() + dir);

    let iter = 0;
    while (results.length < n && iter++ < MAX_ITER) {
      if (!this._okMonth(d)) {
        dir === 1 ? this._nextMonth(d) : this._prevMonth(d);
        continue;
      }
      if (!this._okDay(d)) {
        dir === 1 ? this._nextDay(d) : this._prevDay(d);
        continue;
      }
      if (!this._okHour(d)) {
        dir === 1 ? this._nextHour(d) : this._prevHour(d);
        continue;
      }
      if (!this._okMinute(d)) {
        d.setMinutes(d.getMinutes() + dir);
        continue;
      }
      results.push(new Date(d));
      d.setMinutes(d.getMinutes() + dir);
    }

    return results;
  }

  // ─── Field matchers ────────────────────────────────────────────────────────

  _okMonth(d) {
    return !this._months || this._months.includes(d.getMonth() + 1);
  }

  _okDay(d) {
    const domAny = this._parsed.dayOfMonth.type === 'any';
    const dowAny = this._parsed.dayOfWeek.type  === 'any';

    if (domAny && dowAny) return true;

    const domOk = domAny ? true : this._matchDom(d);
    const dowOk = dowAny ? true : this._matchDow(d);

    // If both fields are restricted, either one matching is sufficient (POSIX OR semantics)
    if (!domAny && !dowAny) return domOk || dowOk;
    return domAny ? dowOk : domOk;
  }

  _okHour(d) {
    return !this._hours || this._hours.includes(d.getHours());
  }

  _okMinute(d) {
    return !this._minutes || this._minutes.includes(d.getMinutes());
  }

  // ─── DOM matching (handles special types) ──────────────────────────────────

  _matchDom(d) {
    const dom = this._parsed.dayOfMonth;
    const day = d.getDate();

    switch (dom.type) {
      case 'last':
        return day === this._lastDayOf(d);
      case 'lastOffset':
        return day === this._lastDayOf(d) - dom.offset;
      case 'weekday':
        return day === this._nearestWeekday(d.getFullYear(), d.getMonth(), dom.day);
      case 'lastWeekday': {
        const last = this._lastDayOf(d);
        return day === this._nearestWeekday(d.getFullYear(), d.getMonth(), last);
      }
      default:
        return this._doms ? this._doms.includes(day) : true;
    }
  }

  _nearestWeekday(year, month, targetDay) {
    const lastDay = new Date(year, month + 1, 0).getDate();
    const clipped = Math.min(Math.max(targetDay, 1), lastDay);
    const dow = new Date(year, month, clipped).getDay();
    if (dow === 0) return Math.min(clipped + 1, lastDay); // Sunday → Monday
    if (dow === 6) return clipped > 1 ? clipped - 1 : clipped + 2; // Saturday → Friday
    return clipped;
  }

  _lastDayOf(d) {
    return new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  }

  // ─── DOW matching (handles nth) ────────────────────────────────────────────

  _matchDow(d) {
    const dow = this._parsed.dayOfWeek;

    if (dow.type === 'nth') {
      const dayOfWeek = d.getDay();
      if (dayOfWeek !== dow.dow % 7) return false;
      return Math.ceil(d.getDate() / 7) === dow.nth;
    }

    return this._dows ? this._dows.includes(d.getDay()) : true;
  }

  // ─── Navigation helpers ────────────────────────────────────────────────────

  _nextMonth(d)  { d.setMonth(d.getMonth() + 1, 1); d.setHours(0, 0, 0, 0); }
  _nextDay(d)    { d.setDate(d.getDate() + 1);       d.setHours(0, 0, 0, 0); }
  _nextHour(d)   { d.setHours(d.getHours() + 1, 0, 0, 0); }

  _prevMonth(d) {
    d.setDate(1);
    d.setMonth(d.getMonth() - 1);
    const last = new Date(d.getFullYear(), d.getMonth() + 1, 0);
    d.setDate(last.getDate());
    d.setHours(23, 59, 0, 0);
  }

  _prevDay(d)  { d.setDate(d.getDate() - 1); d.setHours(23, 59, 0, 0); }
  _prevHour(d) { d.setHours(d.getHours() - 1, 59, 0, 0); }
}

module.exports = CronScheduler;
