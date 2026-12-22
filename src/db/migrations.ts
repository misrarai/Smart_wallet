import { DEFAULT_CURRENCY_CODE } from '../data/currencies';
import type { SqlDb } from './types';

/** Built-in categories. `code` keeps them translatable; names are the Roman Urdu defaults. */
export const DEFAULT_CATEGORIES: readonly { code: string; name: string }[] = [
  { code: 'food', name: 'Khana' },
  { code: 'fuel', name: 'Petrol' },
  { code: 'bills', name: 'Bills' },
  { code: 'rent', name: 'Kiraya' },
  { code: 'shopping', name: 'Shopping' },
  { code: 'health', name: 'Sehat' },
  { code: 'home', name: 'Ghar' },
  { code: 'other', name: 'Other' },
];

const sqlString = (s: string) => `'${s.replace(/'/g, "''")}'`;

/**
 * Ordered migrations. Never edit a released one; append a new entry instead.
 * Each runs in its own transaction together with its PRAGMA user_version bump.
 */
const MIGRATIONS: readonly { version: number; sql: string }[] = [
  {
    version: 1,
    sql: `
      CREATE TABLE months (
        id         INTEGER PRIMARY KEY AUTOINCREMENT,
        name       TEXT    NOT NULL,
        start_date TEXT    NOT NULL,
        end_date   TEXT,
        status     TEXT    NOT NULL CHECK (status IN ('active', 'closed'))
      );
      -- Only one month can be active at a time.
      CREATE UNIQUE INDEX months_one_active ON months (status) WHERE status = 'active';

      CREATE TABLE categories (
        id   INTEGER PRIMARY KEY AUTOINCREMENT,
        code TEXT UNIQUE,
        name TEXT NOT NULL UNIQUE COLLATE NOCASE
      );

      CREATE TABLE funds (
        id           INTEGER PRIMARY KEY AUTOINCREMENT,
        month_id     INTEGER NOT NULL REFERENCES months (id),
        source       TEXT    NOT NULL CHECK (source IN ('salary', 'extra')),
        amount_milli INTEGER NOT NULL CHECK (amount_milli > 0),
        date         TEXT    NOT NULL,
        note         TEXT
      );
      CREATE INDEX funds_month ON funds (month_id);

      CREATE TABLE expenses (
        id           INTEGER PRIMARY KEY AUTOINCREMENT,
        month_id     INTEGER NOT NULL REFERENCES months (id),
        source       TEXT    NOT NULL CHECK (source IN ('salary', 'extra')),
        category_id  INTEGER NOT NULL REFERENCES categories (id),
        amount_milli INTEGER NOT NULL CHECK (amount_milli > 0),
        date         TEXT    NOT NULL,
        note         TEXT
      );
      CREATE INDEX expenses_month ON expenses (month_id);
      CREATE INDEX expenses_category ON expenses (category_id);

      CREATE TABLE settings (
        key   TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );

      INSERT INTO categories (code, name) VALUES
        ${DEFAULT_CATEGORIES.map((c) => `(${sqlString(c.code)}, ${sqlString(c.name)})`).join(',\n        ')};

      INSERT INTO settings (key, value) VALUES
        ('currency_code', ${sqlString(DEFAULT_CURRENCY_CODE)}),
        ('language', 'ur'),
        ('onboarded', '0');
    `,
  },
];

export const LATEST_SCHEMA_VERSION = MIGRATIONS[MIGRATIONS.length - 1].version;

/** Connection setup + migrations. Call once when the database opens (SQLiteProvider onInit). */
export async function initDatabase(db: SqlDb): Promise<void> {
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version', []);
  const current = row?.user_version ?? 0;
  for (const m of MIGRATIONS) {
    if (m.version <= current) continue;
    await db.withTransactionAsync(async () => {
      await db.execAsync(m.sql);
      await db.execAsync(`PRAGMA user_version = ${m.version}`);
    });
  }
}
