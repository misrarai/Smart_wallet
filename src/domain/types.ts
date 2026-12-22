/** Where money comes from / is spent from. */
export type Source = 'salary' | 'extra';

export type MonthStatus = 'active' | 'closed';

/** Dates are stored as local calendar dates: 'YYYY-MM-DD'. */
export type ISODate = string;

export interface Month {
  id: number;
  name: string;
  startDate: ISODate;
  endDate: ISODate | null;
  status: MonthStatus;
}

/** "Paise": money put in, either salary or Extra. */
export interface Fund {
  id: number;
  monthId: number;
  source: Source;
  /** Amount × 1000, always a positive integer. */
  amountMilli: number;
  date: ISODate;
  note: string | null;
}

/** "Kharcha": money spent. */
export interface Expense {
  id: number;
  monthId: number;
  source: Source;
  categoryId: number;
  /** Amount × 1000, always a positive integer. */
  amountMilli: number;
  date: ISODate;
  note: string | null;
}

export interface Category {
  id: number;
  /** Stable key for the built-in categories (e.g. 'food'); null for user-made ones. */
  code: string | null;
  name: string;
}

export type Language = 'ur' | 'en';

export type DomainErrorCode =
  | 'NO_ACTIVE_MONTH'
  | 'SALARY_REQUIRED'
  | 'MONTH_CLOSED'
  | 'NOT_FOUND'
  | 'INVALID_AMOUNT'
  | 'CATEGORY_IN_USE'
  | 'CATEGORY_EXISTS'
  | 'INVALID_NAME'
  | 'DATE_BEFORE_MONTH'
  | 'INVALID_BACKUP';

/** A rule violation the UI should explain to the user (via i18n key `error.<code>`). */
export class DomainError extends Error {
  readonly code: DomainErrorCode;
  constructor(code: DomainErrorCode, message?: string) {
    super(message ?? code);
    this.name = 'DomainError';
    this.code = code;
  }
}

export function isDomainError(e: unknown, code?: DomainErrorCode): e is DomainError {
  return (
    typeof e === 'object' &&
    e !== null &&
    (e as { name?: unknown }).name === 'DomainError' &&
    (code === undefined || (e as DomainError).code === code)
  );
}
