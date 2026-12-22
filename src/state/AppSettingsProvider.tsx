import { useSQLiteContext } from 'expo-sqlite';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { getCurrency, type Currency } from '../data/currencies';
import { getAppSettings, setSetting, type AppSettings } from '../db/settings';
import type { Language } from '../domain/types';
import { I18nProvider } from '../i18n/I18nProvider';

interface AppSettingsValue {
  settings: AppSettings;
  currency: Currency;
  setCurrencyCode(code: string): Promise<void>;
  setLanguage(language: Language): Promise<void>;
  setOnboarded(): Promise<void>;
  /** Re-reads settings from the database (after a backup restore). */
  reload(): Promise<void>;
}

const AppSettingsContext = createContext<AppSettingsValue | null>(null);

/** Loads saved settings once, provides currency + language to the whole app. */
export function AppSettingsProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const [settings, setSettings] = useState<AppSettings | null>(null);

  const reload = useCallback(async () => {
    setSettings(await getAppSettings(db));
  }, [db]);

  useEffect(() => {
    let cancelled = false;
    getAppSettings(db).then((loaded) => {
      if (!cancelled) setSettings(loaded);
    });
    return () => {
      cancelled = true;
    };
  }, [db]);

  const setCurrencyCode = useCallback(
    async (code: string) => {
      const currencyCode = getCurrency(code).code;
      await setSetting(db, 'currency_code', currencyCode);
      setSettings((s) => (s ? { ...s, currencyCode } : s));
    },
    [db],
  );

  const setLanguage = useCallback(
    async (language: Language) => {
      await setSetting(db, 'language', language);
      setSettings((s) => (s ? { ...s, language } : s));
    },
    [db],
  );

  const setOnboarded = useCallback(async () => {
    await setSetting(db, 'onboarded', '1');
    setSettings((s) => (s ? { ...s, onboarded: true } : s));
  }, [db]);

  const value = useMemo(
    () =>
      settings && {
        settings,
        currency: getCurrency(settings.currencyCode),
        setCurrencyCode,
        setLanguage,
        setOnboarded,
        reload,
      },
    [settings, setCurrencyCode, setLanguage, setOnboarded, reload],
  );

  if (!value) return null; // settings load in a few ms; the splash/loader covers it
  return (
    <AppSettingsContext.Provider value={value}>
      <I18nProvider language={value.settings.language}>{children}</I18nProvider>
    </AppSettingsContext.Provider>
  );
}

export function useAppSettings(): AppSettingsValue {
  const value = useContext(AppSettingsContext);
  if (!value) throw new Error('useAppSettings must be used inside AppSettingsProvider');
  return value;
}

export function useCurrency(): Currency {
  return useAppSettings().currency;
}
