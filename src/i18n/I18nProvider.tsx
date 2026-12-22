import { createContext, useContext, useMemo, type ReactNode } from 'react';
import type { Language } from '../domain/types';
import { makeT, type TFunction } from './translate';

interface I18nValue {
  language: Language;
  t: TFunction;
}

const I18nContext = createContext<I18nValue>({ language: 'ur', t: makeT('ur') });

/** Language comes from saved settings; changing it is wired up in Phase 5. */
export function I18nProvider({ language, children }: { language: Language; children: ReactNode }) {
  const value = useMemo(() => ({ language, t: makeT(language) }), [language]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  return useContext(I18nContext);
}

export function useT(): TFunction {
  return useContext(I18nContext).t;
}
