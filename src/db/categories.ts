import { DomainError, type Category } from '../domain/types';
import type { SqlDb } from './types';

type CategoryRow = { id: number; code: string | null; name: string };
const toCategory = (r: CategoryRow): Category => ({ id: r.id, code: r.code, name: r.name });

export const MAX_CATEGORY_NAME = 30;

function cleanName(name: string): string {
  const trimmed = name.trim().replace(/\s+/g, ' ');
  if (!trimmed || trimmed.length > MAX_CATEGORY_NAME) throw new DomainError('INVALID_NAME');
  return trimmed;
}

async function assertNameFree(db: SqlDb, name: string, exceptId?: number): Promise<void> {
  const row = await db.getFirstAsync<{ id: number }>(
    'SELECT id FROM categories WHERE name = ? COLLATE NOCASE AND id IS NOT ?',
    [name, exceptId ?? null],
  );
  if (row) throw new DomainError('CATEGORY_EXISTS');
}

/** Built-in categories first (in seed order), then user categories alphabetically. */
export async function listCategories(db: SqlDb): Promise<Category[]> {
  const rows = await db.getAllAsync<CategoryRow>(
    'SELECT id, code, name FROM categories ORDER BY code IS NULL, CASE WHEN code IS NULL THEN name END COLLATE NOCASE, id',
    [],
  );
  return rows.map(toCategory);
}

export async function addCategory(db: SqlDb, name: string): Promise<Category> {
  const clean = cleanName(name);
  await assertNameFree(db, clean);
  const res = await db.runAsync('INSERT INTO categories (code, name) VALUES (NULL, ?)', [clean]);
  return { id: res.lastInsertRowId, code: null, name: clean };
}

/** Renaming a built-in category turns it into a plain user-named one (code cleared). */
export async function renameCategory(db: SqlDb, id: number, name: string): Promise<void> {
  const clean = cleanName(name);
  await assertNameFree(db, clean, id);
  const res = await db.runAsync('UPDATE categories SET name = ?, code = NULL WHERE id = ?', [clean, id]);
  if (res.changes === 0) throw new DomainError('NOT_FOUND');
}

export async function categoryUsageCount(db: SqlDb, id: number): Promise<number> {
  const row = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM expenses WHERE category_id = ?', [id]);
  return row?.n ?? 0;
}

/** A category that has any entries (in any month) cannot be deleted. */
export async function deleteCategory(db: SqlDb, id: number): Promise<void> {
  if ((await categoryUsageCount(db, id)) > 0) throw new DomainError('CATEGORY_IN_USE');
  const res = await db.runAsync('DELETE FROM categories WHERE id = ?', [id]);
  if (res.changes === 0) throw new DomainError('NOT_FOUND');
}
