import { DEFAULT_CATEGORIES } from './migrations';
import type { SqlDb } from './types';

/**
 * Deletes every month, salary/Extra entry, kharcha and custom category.
 * Language and currency are kept. With `keepSetup: false` (Forgot PIN) the
 * first-launch currency screen shows again; with `true` (Settings → delete
 * all data) the app goes straight to an empty Home.
 */
export async function resetAllData(db: SqlDb, { keepSetup = false }: { keepSetup?: boolean } = {}): Promise<void> {
  await db.withTransactionAsync(async () => {
    await db.execAsync('DELETE FROM expenses; DELETE FROM funds; DELETE FROM months; DELETE FROM categories;');
    for (const c of DEFAULT_CATEGORIES) {
      await db.runAsync('INSERT INTO categories (code, name) VALUES (?, ?)', [c.code, c.name]);
    }
    if (!keepSetup) await db.runAsync("UPDATE settings SET value = '0' WHERE key = 'onboarded'", []);
  });
}
