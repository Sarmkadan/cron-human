// =============================================================================
// Author: Vladyslav Zaiets | https://sarmkadan.com
// CTO & Software Architect
// =============================================================================

'use strict';

const { MONTH_NAMES_FULL, DAY_NAMES_FULL, ORDINALS } = require('./constants');

class CronDescriptor {
  /** Return a plain-English description of a parsed cron object. */
  static describe(parsed) {
    const timePart  = CronDescriptor._time(parsed.minute, parsed.hour);
    const monthPart = CronDescriptor._month(parsed.month);

    const domAny = parsed.dayOfMonth.type === 'any';
    const dowAny = parsed.dayOfWeek.type  === 'any';

    let desc = timePart;

    if (!domAny || !dowAny) {
      if (!domAny && !dowAny) {
        // Both fields — DOM flows from time; DOW gets a comma
        desc += ' ' + CronDescriptor._dom(parsed.dayOfMonth);
        desc += ', ' + CronDescriptor._dow(parsed.dayOfWeek);
      } else if (!domAny) {
        // DOM only — no comma; reads as part of the time
        desc += ' ' + CronDescriptor._dom(parsed.dayOfMonth);
      } else {
        // DOW only — comma; it's an extra constraint
        desc += ', ' + CronDescriptor._dow(parsed.dayOfWeek);
      }
    }

    if (monthPart) desc += `, ${monthPart}`;

    return desc.charAt(0).toUpperCase() + desc.slice(1);
  }

  // ─── Time ──────────────────────────────────────────────────────────────────

  static _time(minute, hour) {
    const minAny  = minute.type === 'any';
    const hrAny   = hour.type   === 'any';
    const minStep = minute.type === 'step';
    const hrStep  = hour.type   === 'step';

    // Every minute
    if (minAny && hrAny) return 'every minute';

    // Every N minutes (all hours)
    if (minStep && hrAny) {
      return minute.step === 1 ? 'every minute' : `every ${minute.step} minutes`;
    }

    // Every N minutes within specific hours
    if (minStep && !hrAny) {
      const hrDesc = CronDescriptor._hourRange(hour);
      return `every ${minute.step} minute${minute.step !== 1 ? 's' : ''} ${hrDesc}`;
    }

    // Every hour (on the hour)
    if (minute.type === 'value' && minute.value === 0 && hrAny) {
      return 'every hour';
    }

    // Specific minute, every hour
    if (minute.type === 'value' && hrAny) {
      return `at ${minute.value} minutes past every hour`;
    }

    // Every N hours
    if (minute.type === 'value' && hrStep) {
      const at = minute.value === 0
        ? ''
        : ` at :${String(minute.value).padStart(2, '0')}`;
      const from = hour.start > 0 ? ` starting ${CronDescriptor._fmt(hour.start, 0)}` : '';
      return `every ${hour.step} hour${hour.step !== 1 ? 's' : ''}${at}${from}`;
    }

    // Specific hour + minute
    if (minute.type === 'value' && hour.type === 'value') {
      return `at ${CronDescriptor._fmt(hour.value, minute.value)}`;
    }

    // List of hours + specific minute
    if (minute.type === 'value' && hour.type === 'list') {
      const vals = CronDescriptor._listValues(hour.values);
      if (vals.length) {
        const times = vals.map(h => CronDescriptor._fmt(h, minute.value));
        return `at ${CronDescriptor._join(times)}`;
      }
    }

    // Range of hours + specific minute
    if (minute.type === 'value' && hour.type === 'range') {
      const from = CronDescriptor._fmt(hour.start, minute.value);
      const to   = CronDescriptor._fmt(hour.end,   minute.value);
      return `every hour from ${from} through ${to}`;
    }

    // List of minutes + specific hour
    if (minute.type === 'list' && hour.type === 'value') {
      const mins = CronDescriptor._listValues(minute.values);
      if (mins.length) {
        const times = mins.map(m => CronDescriptor._fmt(hour.value, m));
        return `at ${CronDescriptor._join(times)}`;
      }
    }

    // Fallback
    return `at ${hour.raw}:${minute.raw}`;
  }

  static _hourRange(hour) {
    if (hour.type === 'value') return `past ${CronDescriptor._fmt(hour.value, 0)}`;
    if (hour.type === 'range') {
      return `between ${CronDescriptor._fmt(hour.start, 0)} and ${CronDescriptor._fmt(hour.end, 0)}`;
    }
    if (hour.type === 'list') {
      const vals = CronDescriptor._listValues(hour.values);
      return `during ${CronDescriptor._join(vals.map(h => CronDescriptor._fmt(h, 0)))}`;
    }
    return `(hours: ${hour.raw})`;
  }

  // ─── Day ───────────────────────────────────────────────────────────────────

  static _dom(dom) {
    switch (dom.type) {
      case 'last':
        return 'on the last day of the month';
      case 'lastWeekday':
        return 'on the last weekday of the month';
      case 'lastOffset':
        return `on the ${ORDINALS[dom.offset] || dom.offset + 'th'} to last day of the month`;
      case 'weekday':
        return `on the nearest weekday to the ${ORDINALS[dom.day] || dom.day + 'th'}`;
      case 'value':
        return `on the ${ORDINALS[dom.value] || dom.value + 'th'}`;
      case 'range':
        return `on days ${dom.start} through ${dom.end}`;
      case 'step':
        if (dom.start === 1) return `every ${dom.step} day${dom.step !== 1 ? 's' : ''}`;
        return `every ${dom.step} day${dom.step !== 1 ? 's' : ''} starting on the ${ORDINALS[dom.start]}`;
      case 'list': {
        const days = CronDescriptor._listValues(dom.values);
        if (days.length) return `on the ${days.map(d => ORDINALS[d] || `${d}th`).join(', ')}`;
        return `on day ${dom.raw}`;
      }
      default:
        return `on day ${dom.raw}`;
    }
  }

  static _dow(dow) {
    switch (dow.type) {
      case 'nth': {
        const name = DAY_NAMES_FULL[dow.dow % 7];
        return `on the ${ORDINALS[dow.nth]} ${name} of the month`;
      }
      case 'last':
        return 'on the last day of the week';
      case 'value':
        return `on ${DAY_NAMES_FULL[dow.value % 7]}s`;
      case 'range': {
        const from = DAY_NAMES_FULL[dow.start % 7];
        const to   = DAY_NAMES_FULL[dow.end   % 7];
        return `${from} through ${to}`;
      }
      case 'list': {
        const days = CronDescriptor._listValues(dow.values).map(d => DAY_NAMES_FULL[d % 7]);
        return `on ${CronDescriptor._join(days)}`;
      }
      case 'step':
        return `every ${dow.step} day${dow.step !== 1 ? 's' : ''} of the week`;
      default:
        return `on day-of-week ${dow.raw}`;
    }
  }

  // ─── Month ─────────────────────────────────────────────────────────────────

  static _month(month) {
    switch (month.type) {
      case 'any':
        return '';
      case 'value':
        return `in ${MONTH_NAMES_FULL[month.value - 1]}`;
      case 'range': {
        const from = MONTH_NAMES_FULL[month.start - 1];
        const to   = MONTH_NAMES_FULL[month.end   - 1];
        return `from ${from} through ${to}`;
      }
      case 'list': {
        const months = CronDescriptor._listValues(month.values).map(m => MONTH_NAMES_FULL[m - 1]);
        return `in ${CronDescriptor._join(months)}`;
      }
      case 'step':
        return `every ${month.step} month${month.step !== 1 ? 's' : ''}`;
      default:
        return `in month ${month.raw}`;
    }
  }

  // ─── Helpers ───────────────────────────────────────────────────────────────

  static _fmt(h, m) {
    if (h === 0  && m === 0)  return 'midnight';
    if (h === 12 && m === 0)  return 'noon';
    const hour12 = h % 12 || 12;
    const ampm   = h < 12 ? 'AM' : 'PM';
    const min    = String(m).padStart(2, '0');
    return `${hour12}:${min} ${ampm}`;
  }

  static _listValues(values) {
    return values
      .filter(v => v.type === 'value')
      .map(v => v.value)
      .sort((a, b) => a - b);
  }

  static _join(arr) {
    if (arr.length === 0) return '';
    if (arr.length === 1) return String(arr[0]);
    if (arr.length === 2) return `${arr[0]} and ${arr[1]}`;
    return `${arr.slice(0, -1).join(', ')}, and ${arr[arr.length - 1]}`;
  }
}

module.exports = CronDescriptor;
