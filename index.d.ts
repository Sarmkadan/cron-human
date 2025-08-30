// =============================================================================
// Author: Vladyslav Zaiets | https://sarmkadan.com
// CTO & Software Architect
// =============================================================================

export type FieldType =
  | 'any'
  | 'value'
  | 'range'
  | 'step'
  | 'list'
  | 'last'
  | 'lastOffset'
  | 'weekday'
  | 'lastWeekday'
  | 'nth';

export interface ParsedField {
  type: FieldType;
  raw: string;
  value?: number;
  start?: number;
  end?: number;
  step?: number;
  offset?: number;
  day?: number;
  dow?: number;
  nth?: number;
  values?: ParsedField[];
}

export interface CronFields {
  minute: ParsedField;
  hour: ParsedField;
  dayOfMonth: ParsedField;
  month: ParsedField;
  dayOfWeek: ParsedField;
}

export interface TimeOffset {
  date: Date;
  ms: number;
  human: string;
}

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export interface FormatDateOptions {
  includeTime?: boolean;
  includeSeconds?: boolean;
  use24h?: boolean;
  locale?: string;
}

// ─── CronExpression ─────────────────────────────────────────────────────────

export declare class CronExpression {
  constructor(expression: string);

  readonly expression: string;
  readonly description: string;
  readonly fields: CronFields;

  next(n?: number, after?: Date): Date[];
  prev(n?: number, before?: Date): Date[];
  matches(date: Date): boolean;
  timeUntilNext(from?: Date): TimeOffset | null;
  timeSinceLast(from?: Date): TimeOffset | null;
  schedule(n?: number, after?: Date): string;

  toString(): string;
  toJSON(): { expression: string; description: string };
}

// ─── Standalone functions ────────────────────────────────────────────────────

export declare function parse(expression: string): CronExpression;
export declare function validate(expression: string): ValidationResult;
export declare function describe(expression: string): string;
export declare function nextRuns(expression: string, n?: number, after?: Date): Date[];
export declare function prevRuns(expression: string, n?: number, before?: Date): Date[];

// ─── Utils ───────────────────────────────────────────────────────────────────

export declare namespace utils {
  function formatDate(date: Date, options?: FormatDateOptions): string;
  function humanDuration(ms: number): string;
  function daysInMonth(year: number, month: number): number;
  function isLeapYear(year: number): boolean;
  function dayName(dow: number, short?: boolean): string;
  function monthName(month: number, short?: boolean): string;
  function formatScheduleTable(dates: Date[], expression: string): string;
}
