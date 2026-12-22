import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState, Platform } from 'react-native';
import {
  checkPin,
  deleteAccount,
  loadAccount,
  LOCKOUT_MS,
  MAX_ATTEMPTS,
  saveAccount,
  type Account,
} from './account';

export type AuthStatus = 'loading' | 'noAccount' | 'locked' | 'unlocked';

export type LoginResult = { ok: true } | { ok: false; attemptsLeft: number; lockedUntil: number | null };

interface AuthValue {
  status: AuthStatus;
  name: string;
  /** Wrong PINs block login until this time (ms since epoch), or null. */
  lockedUntil: number | null;
  register(name: string, pin: string): Promise<void>;
  login(pin: string): Promise<LoginResult>;
  lock(): void;
  changePin(currentPin: string, newPin: string): Promise<boolean>;
  /** Removes the account (data is reset separately by the caller). */
  removeAccount(): Promise<void>;
}

const AuthContext = createContext<AuthValue | null>(null);

/** The app locks again after being in the background this long. */
const AUTO_LOCK_MS = 60_000;

export function AuthProvider({ children }: { children: ReactNode }) {
  const [account, setAccount] = useState<Account | null>(null);
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [lockedUntil, setLockedUntil] = useState<number | null>(null);
  const failures = useRef(0);

  useEffect(() => {
    let cancelled = false;
    loadAccount().then((a) => {
      if (cancelled) return;
      setAccount(a);
      setStatus(a ? 'locked' : 'noAccount');
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Phones: lock again when the app comes back after a while in the background.
  useEffect(() => {
    if (Platform.OS === 'web') return;
    let leftAt: number | null = null;
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'background') leftAt = Date.now();
      else if (state === 'active' && leftAt !== null) {
        if (Date.now() - leftAt >= AUTO_LOCK_MS) setStatus((s) => (s === 'unlocked' ? 'locked' : s));
        leftAt = null;
      }
    });
    return () => sub.remove();
  }, []);

  const register = useCallback(async (name: string, pin: string) => {
    const a = await saveAccount(name, pin);
    failures.current = 0;
    setAccount(a);
    setStatus('unlocked');
  }, []);

  const login = useCallback(
    async (pin: string): Promise<LoginResult> => {
      if (!account) return { ok: false, attemptsLeft: 0, lockedUntil: null };
      if (lockedUntil !== null && Date.now() < lockedUntil) return { ok: false, attemptsLeft: 0, lockedUntil };
      if (await checkPin(account, pin)) {
        failures.current = 0;
        setLockedUntil(null);
        setStatus('unlocked');
        return { ok: true };
      }
      failures.current += 1;
      if (failures.current >= MAX_ATTEMPTS) {
        failures.current = 0;
        const until = Date.now() + LOCKOUT_MS;
        setLockedUntil(until);
        return { ok: false, attemptsLeft: 0, lockedUntil: until };
      }
      return { ok: false, attemptsLeft: MAX_ATTEMPTS - failures.current, lockedUntil: null };
    },
    [account, lockedUntil],
  );

  const lock = useCallback(() => setStatus((s) => (s === 'unlocked' ? 'locked' : s)), []);

  const changePin = useCallback(
    async (currentPin: string, newPin: string) => {
      if (!account || !(await checkPin(account, currentPin))) return false;
      setAccount(await saveAccount(account.name, newPin, account.createdAt));
      return true;
    },
    [account],
  );

  const removeAccount = useCallback(async () => {
    await deleteAccount();
    failures.current = 0;
    setLockedUntil(null);
    setAccount(null);
    setStatus('noAccount');
  }, []);

  const value = useMemo<AuthValue>(
    () => ({ status, name: account?.name ?? '', lockedUntil, register, login, lock, changePin, removeAccount }),
    [status, account, lockedUntil, register, login, lock, changePin, removeAccount],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}
