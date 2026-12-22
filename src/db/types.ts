/**
 * The small subset of expo-sqlite's SQLiteDatabase that the app uses.
 * Repositories depend on this interface (not on expo-sqlite directly) so the
 * same SQL runs on the phone and in Jest against Node's built-in SQLite.
 */
export type SqlValue = string | number | null;

export interface RunResult {
  lastInsertRowId: number;
  changes: number;
}

export interface SqlDb {
  execAsync(source: string): Promise<void>;
  runAsync(source: string, params: SqlValue[]): Promise<RunResult>;
  getFirstAsync<T>(source: string, params: SqlValue[]): Promise<T | null>;
  getAllAsync<T>(source: string, params: SqlValue[]): Promise<T[]>;
  /** Runs the task in a transaction; rolls back if it throws. */
  withTransactionAsync(task: () => Promise<void>): Promise<void>;
}
