import { getCurrency } from '../data/currencies';
import type { Language } from '../domain/types';
import type { SqlDb } from './types';

export type SettingKey = 'currency_code' | 'language' | 'onboarded';

export interface AppSettings {
  currencyCode: string;
  language: Language;
  onboarded: boolean;
}

export async function getSetting(db: SqlDb, key: SettingKey): Promise<string | null> {
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM settings WHERE key = ?', [key]);
  return row?.value ?? null;
}

export async function setSetting(db: SqlDb, key: SettingKey, value: string): Promise<void> {
  await db.runAsync(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value',
    [key, value],
  );
}

export async function getAppSettings(db: SqlDb): Promise<AppSettings> {
  const rows = await db.getAllAsync<{ key: string; value: string }>('SELECT key, value FROM settings', []);
  const map = new Map(rows.map((r) => [r.key, r.value]));
  return {
    currencyCode: getCurrency(map.get('currency_code')).code,
    language: map.get('language') === 'en' ? 'en' : 'ur',
    onboarded: map.get('onboarded') === '1',
  };
}
