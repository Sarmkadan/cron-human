# @sarmkadan/cron-human

> Cron expression parser with human-readable descriptions and next-run calculation.

Zero dependencies. Pure JavaScript. Works in Node.js ≥ 12.

---

## Install

```bash
npm install @sarmkadan/cron-human
```

---

## Quick start

```js
const { parse, describe, validate, nextRuns } = require('@sarmkadan/cron-human');

// Human-readable description
describe('0 9 * * 1-5');   // "At 9:00 AM, Monday through Friday"
describe('*/15 * * * *');  // "Every 15 minutes"
describe('0 0 1 1 *');     // "At midnight on the 1st, in January"
describe('@daily');         // "At midnight"

// Next scheduled runs
const dates = nextRuns('0 9 * * 1-5', 3);
// [Mon Jan 15 09:00, Tue Jan 16 09:00, Wed Jan 17 09:00]

// Full-featured expression object
const job = parse('0 9 * * 1-5');
console.log(job.description);      // "At 9:00 AM, Monday through Friday"
console.log(job.next(3));           // Date[]
console.log(job.timeUntilNext());   // { date, ms, human: "6 hours" }
console.log(job.matches(new Date())); // true/false

// Validation
validate('0 9 * * 1-5');  // { valid: true }
validate('99 * * * *');   // { valid: false, error: 'Value 99 out of range...' }
```

---

## Cron format

```
┌─────────── minute       (0–59)
│  ┌──────── hour         (0–23)
│  │  ┌───── day-of-month (1–31)
│  │  │  ┌── month        (1–12)
│  │  │  │  ┌─ day-of-week (0–7, 0 and 7 = Sunday)
│  │  │  │  │
*  *  *  *  *
```

### Special characters

| Character | Meaning                          | Example         |
|-----------|----------------------------------|-----------------|
| `*`       | Any value                        | `* * * * *`     |
| `?`       | Any value (alias for `*`)        | `0 9 ? * 1-5`   |
| `,`       | List separator                   | `0 9,17 * * *`  |
| `-`       | Range                            | `0 9 * * 1-5`   |
| `/`       | Step                             | `*/15 * * * *`  |
| `L`       | Last day (dom or dow)            | `0 0 L * *`     |
| `W`       | Nearest weekday                  | `0 9 15W * *`   |
| `LW`      | Last weekday of the month        | `0 9 LW * *`    |
| `#`       | Nth weekday of the month         | `0 9 * * 1#2`   |
| `L-n`     | N days before end of month       | `0 0 L-3 * *`   |

### Aliases

| Alias        | Equivalent     | Description                     |
|--------------|----------------|---------------------------------|
| `@yearly`    | `0 0 1 1 *`    | Once a year, January 1st        |
| `@annually`  | `0 0 1 1 *`    | Same as `@yearly`               |
| `@monthly`   | `0 0 1 * *`    | Once a month, 1st at midnight   |
| `@weekly`    | `0 0 * * 0`    | Once a week, Sunday at midnight |
| `@daily`     | `0 0 * * *`    | Once a day at midnight          |
| `@midnight`  | `0 0 * * *`    | Same as `@daily`                |
| `@hourly`    | `0 * * * *`    | Once an hour                    |

---

## API

### `parse(expression) → CronExpression`

Parse a cron expression and return a `CronExpression` object.

```js
const { parse } = require('@sarmkadan/cron-human');
const job = parse('0 9 * * 1-5');
```

### `validate(expression) → { valid, error? }`

Validate a cron expression without throwing.

```js
validate('0 9 * * 1-5');  // { valid: true }
validate('99 * * * *');   // { valid: false, error: 'Value 99 out of range [0–59]...' }
```

### `describe(expression) → string`

Return a plain-English description.

```js
describe('0 9 * * 1-5');   // "At 9:00 AM, Monday through Friday"
describe('*/5 * * * *');   // "Every 5 minutes"
describe('0 0 L * *');     // "At midnight on the last day of the month"
describe('0 9,17 * * *');  // "At 9:00 AM and 5:00 PM"
describe('0 9 1#2 * *');   // "At 9:00 AM on the 2nd Monday of the month"
```

### `nextRuns(expression, n?, after?) → Date[]`

Return the next `n` run dates (default 5) after `after` (default: now).

```js
const runs = nextRuns('0 9 * * 1-5', 3);
// [Date, Date, Date] — next 3 weekday 9 AM slots
```

### `prevRuns(expression, n?, before?) → Date[]`

Return the previous `n` run dates (default 5) before `before` (default: now).

---

### `CronExpression`

The object returned by `parse()`.

#### Properties

| Property      | Type     | Description                        |
|---------------|----------|------------------------------------|
| `expression`  | `string` | The original cron string           |
| `description` | `string` | Plain-English description          |
| `fields`      | `object` | Parsed field descriptors           |

#### Methods

**`next(n?, after?) → Date[]`**

Return the next `n` scheduled dates (default: 1) after `after` (default: now).

```js
job.next(5);                          // next 5 dates from now
job.next(3, new Date('2024-06-01'));   // next 3 dates after June 1 2024
```

**`prev(n?, before?) → Date[]`**

Return the previous `n` scheduled dates before `before` (default: now).

**`matches(date) → boolean`**

Return `true` if the given `Date` matches this expression.

```js
job.matches(new Date());   // true or false
```

**`timeUntilNext(from?) → { date, ms, human } | null`**

Return the time until the next run.

```js
const result = job.timeUntilNext();
// { date: Date, ms: 21600000, human: "6 hours" }
```

**`timeSinceLast(from?) → { date, ms, human } | null`**

Return the time elapsed since the last run.

**`schedule(n?, after?) → string`**

Return a formatted schedule table as a string (useful for CLI output).

```js
console.log(job.schedule(5));
// Upcoming runs for: 0 9 * * 1-5
// ─────────────────────────────────
//    1. Mon Jan 15 2024  09:00
//    2. Tue Jan 16 2024  09:00
//    3. Wed Jan 17 2024  09:00
//    4. Thu Jan 18 2024  09:00
//    5. Fri Jan 19 2024  09:00
```

---

### `utils`

A collection of standalone helper functions.

```js
const { utils } = require('@sarmkadan/cron-human');
```

| Function                                     | Returns   | Description                            |
|----------------------------------------------|-----------|----------------------------------------|
| `formatDate(date, options?)`                 | `string`  | Locale-aware date string               |
| `humanDuration(ms)`                          | `string`  | `"6 hours"`, `"3 days"`, etc.          |
| `daysInMonth(year, month)`                   | `number`  | Days in the given month (1-based)      |
| `isLeapYear(year)`                           | `boolean` | `true` for leap years                  |
| `dayName(dow, short?)`                       | `string`  | `"Monday"` or `"Mon"`                  |
| `monthName(month, short?)`                   | `string`  | `"January"` or `"Jan"`                 |
| `formatScheduleTable(dates, expression)`     | `string`  | Multi-line ASCII schedule table        |

---

## Examples

```js
const { parse, describe, nextRuns, utils } = require('@sarmkadan/cron-human');

// 1. Describe common patterns
describe('* * * * *');          // "Every minute"
describe('0 0 * * 0');          // "At midnight, on Sundays"
describe('0 8-18 * * 1-5');    // "Every hour from 8:00 AM through 6:00 PM, Monday through Friday"
describe('30 */6 * * *');       // "Every 6 hours at :30"
describe('0 9 15W * *');        // "At 9:00 AM on the nearest weekday to the 15th"
describe('0 9 * * 1#2');        // "At 9:00 AM on the 2nd Monday of the month"

// 2. Get next 10 weekend runs
const runs = nextRuns('0 10 * * 0,6', 10);
console.log(runs.map(d => utils.formatDate(d)));

// 3. Check if a job should have run by now
const backup = parse('0 2 * * *'); // daily at 2 AM
const missed = backup.timeSinceLast();
if (missed && missed.ms > 25 * 60 * 60 * 1000) {
  console.warn(`Backup may have been missed — last run: ${missed.human} ago`);
}

// 4. Build a schedule preview
const report = parse('0 9 * * 1-5');
console.log(report.schedule(10));
```

---

## License

MIT © [Vladyslav Zaiets](https://sarmkadan.com)
