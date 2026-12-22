import { isValidISODate, toISODate } from '../domain/dates';
import { DomainError } from '../domain/types';
import { LATEST_SCHEMA_VERSION } from './migrations';
import type { SqlDb } from './types';

/**
 * Backup = every table as plain rows in one JSON file. Restore validates the
 * whole file first, then replaces everything in ONE transaction, so a bad file
 * never leaves the app half-restored.
 */

export const BACKUP_APP_ID = 'kharcha';

export interface BackupMonth { id: number; name: string; start_date: string; end_date: string | null; status: 'active' | 'closed' }
export interface BackupCategory { id: number; code: string | null; name: string }
export interface BackupFund { id: number; month_id: number; source: 'salary' | 'extra'; amount_milli: number; date: string; note: string | null }
export interface BackupExpense extends BackupFund { category_id: number }
export interface BackupSetting { key: string; value: string }

export interface BackupFile {
  app: typeof BACKUP_APP_ID;
  schemaVersion: number;
  exportedAt: string;
  data: {
    months: BackupMonth[];
    categories: BackupCategory[];
    funds: BackupFund[];
    expenses: BackupExpense[];
    settings: BackupSetting[];
  };
}

const SETTING_KEYS = new Set(['currency_code', 'language', 'onboarded']);

export async function createBackup(db: SqlDb, now: Date = new Date()): Promise<BackupFile> {
  const [months, categories, funds, expenses, settings] = await Promise.all([
    db.getAllAsync<BackupMonth>('SELECT id, name, start_date, end_date, status FROM months ORDER BY id', []),
    db.getAllAsync<BackupCategory>('SELECT id, code, name FROM categories ORDER BY id', []),
    db.getAllAsync<BackupFund>('SELECT id, month_id, source, amount_milli, date, note FROM funds ORDER BY id', []),
    db.getAllAsync<BackupExpense>(
      'SELECT id, month_id, source, category_id, amount_milli, date, note FROM expenses ORDER BY id',
      [],
    ),
    db.getAllAsync<BackupSetting>('SELECT key, value FROM settings ORDER BY key', []),
  ]);
  return {
    app: BACKUP_APP_ID,
    schemaVersion: LATEST_SCHEMA_VERSION,
    exportedAt: now.toISOString(),
    data: { months, categories, funds, expenses, settings },
  };
}

export function backupFileName(now: Date = new Date()): string {
  return `smart-wallet-backup-${toISODate(now)}.json`;
}

export function backupStats(b: BackupFile): { months: number; entries: number } {
  return { months: b.data.months.length, entries: b.data.funds.length + b.data.expenses.length };
}

// ---------- Validation ----------

function fail(reason: string): never {
  throw new DomainError('INVALID_BACKUP', `Invalid backup: ${reason}`);
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isId = (v: unknown): v is number => Number.isSafeInteger(v) && (v as number) > 0;
const isStr = (v: unknown, max = 500): v is string => typeof v === 'string' && v.length <= max;
const isNullableStr = (v: unknown, max = 500) => v === null || isStr(v, max);
const isDate = (v: unknown) => typeof v === 'string' && isValidISODate(v);
const isSource = (v: unknown) => v === 'salary' || v === 'extra';
const isAmount = (v: unknown) => Number.isSafeInteger(v) && (v as number) > 0;

function rows(data: Record<string, unknown>, name: string): Record<string, unknown>[] {
  const list = data[name];
  if (!Array.isArray(list) || !list.every(isObj)) fail(`${name} must be a list`);
  return list as Record<string, unknown>[];
}

function uniqueIds(list: { id: number }[], name: string): Set<number> {
  const ids = new Set(list.map((r) => r.id));
  if (ids.size !== list.length) fail(`duplicate ${name} id`);
  return ids;
}

/** Parses and fully validates a backup file's text. Throws DomainError('INVALID_BACKUP'). */
export function parseBackup(text: string): BackupFile {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    fail('not JSON');
  }
  if (!isObj(json) || json.app !== BACKUP_APP_ID) fail('not a Kharcha backup');
  const version = json.schemaVersion;
  if (!Number.isSafeInteger(version) || (version as number) < 1 || (version as number) > LATEST_SCHEMA_VERSION) {
    fail(`unsupported schemaVersion ${String(version)}`);
  }
  if (!isObj(json.data)) fail('missing data');
  const data = json.data;

  const months = rows(data, 'months').map((r): BackupMonth => {
    if (!isId(r.id) || !isStr(r.name, 50) || !isDate(r.start_date)) fail('bad month');
    if (r.status !== 'active' && r.status !== 'closed') fail('bad month status');
    if (!(r.end_date === null || isDate(r.end_date))) fail('bad month end_date');
    return { id: r.id, name: r.name, start_date: r.start_date as string, end_date: r.end_date as string | null, status: r.status };
  });
  if (months.filter((m) => m.status === 'active').length > 1) fail('more than one active month');

  const categories = rows(data, 'categories').map((r): BackupCategory => {
    if (!isId(r.id) || !isNullableStr(r.code, 30) || !isStr(r.name, 100) || !r.name.trim()) fail('bad category');
    return { id: r.id, code: r.code as string | null, name: r.name };
  });

  const fund = (r: Record<string, unknown>): BackupFund => {
    if (!isId(r.id) || !isId(r.month_id) || !isSource(r.source) || !isAmount(r.amount_milli) || !isDate(r.date)) {
      fail('bad entry');
    }
    if (!isNullableStr(r.note)) fail('bad note');
    return {
      id: r.id,
      month_id: r.month_id,
      source: r.source as BackupFund['source'],
      amount_milli: r.amount_milli as number,
      date: r.date as string,
      note: r.note as string | null,
    };
  };
  const funds = rows(data, 'funds').map(fund);
  const expenses = rows(data, 'expenses').map((r): BackupExpense => {
    if (!isId(r.category_id)) fail('bad expense category');
    return { ...fund(r), category_id: r.category_id };
  });

  const settings = rows(data, 'settings')
    .filter((r) => typeof r.key === 'string' && SETTING_KEYS.has(r.key))
    .map((r): BackupSetting => {
      if (!isStr(r.value, 20)) fail('bad setting');
      return { key: r.key as string, value: r.value };
    });

  // References must point at rows inside the same file.
  const monthIds = uniqueIds(months, 'month');
  const categoryIds = uniqueIds(categories, 'category');
  uniqueIds(funds, 'fund');
  uniqueIds(expenses, 'expense');
  for (const f of [...funds, ...expenses]) if (!monthIds.has(f.month_id)) fail('entry without month');
  for (const e of expenses) if (!categoryIds.has(e.category_id)) fail('expense without category');

  return {
    app: BACKUP_APP_ID,
    schemaVersion: version as number,
    exportedAt: isStr(json.exportedAt, 40) ? json.exportedAt : '',
    data: { months, categories, funds, expenses, settings },
  };
}

// ---------- Restore ----------

/** Replaces ALL data with the backup's, atomically. Validate with parseBackup first. */
export async function restoreBackup(db: SqlDb, backup: BackupFile): Promise<void> {
  const { months, categories, funds, expenses, settings } = backup.data;
  await db.withTransactionAsync(async () => {
    await db.execAsync('DELETE FROM expenses; DELETE FROM funds; DELETE FROM months; DELETE FROM categories;');
    for (const c of categories) {
      await db.runAsync('INSERT INTO categories (id, code, name) VALUES (?, ?, ?)', [c.id, c.code, c.name]);
    }
    for (const m of months) {
      await db.runAsync('INSERT INTO months (id, name, start_date, end_date, status) VALUES (?, ?, ?, ?, ?)', [
        m.id,
        m.name,
        m.start_date,
        m.end_date,
        m.status,
      ]);
    }
    for (const f of funds) {
      await db.runAsync('INSERT INTO funds (id, month_id, source, amount_milli, date, note) VALUES (?, ?, ?, ?, ?, ?)', [
        f.id,
        f.month_id,
        f.source,
        f.amount_milli,
        f.date,
        f.note,
      ]);
    }
    for (const e of expenses) {
      await db.runAsync(
        'INSERT INTO expenses (id, month_id, source, category_id, amount_milli, date, note) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [e.id, e.month_id, e.source, e.category_id, e.amount_milli, e.date, e.note],
      );
    }
    // Settings missing from the file keep their current values.
    for (const s of settings) {
      await db.runAsync(
        'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value',
        [s.key, s.value],
      );
    }
  });
}
