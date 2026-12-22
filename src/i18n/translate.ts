import type { Category, Language } from '../domain/types';
import { en, type Dictionary, type TranslationKey } from './en';
import { ur } from './ur';

const DICTIONARIES: Record<Language, Dictionary> = { en, ur };

export type TranslateParams = Record<string, string | number>;
export type TFunction = (key: TranslationKey, params?: TranslateParams) => string;

/** Pure translator: looks up the key and fills `{name}` placeholders. */
export function translate(language: Language, key: TranslationKey, params?: TranslateParams): string {
  const template = DICTIONARIES[language][key] ?? en[key] ?? key;
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in params ? String(params[name]) : match,
  );
}

export function makeT(language: Language): TFunction {
  return (key, params) => translate(language, key, params);
}

/** Built-in categories follow the UI language; user-made ones show their own name. */
export function categoryLabel(t: TFunction, category: Pick<Category, 'code' | 'name'>): string {
  if (category.code) {
    const key = `category.${category.code}` as TranslationKey;
    if (key in en) return t(key);
  }
  return category.name;
}

/** "1 entry" / "5 entries". */
export function entriesLabel(t: TFunction, count: number): string {
  return count === 1 ? t('categories.entry') : t('categories.entries', { count });
}
