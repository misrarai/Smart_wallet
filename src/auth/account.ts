import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

/**
 * The single local account: a name and a hashed PIN. It lives outside the
 * SQLite database (Keychain / Android Keystore via SecureStore; localStorage in
 * the web preview), so it is never part of a backup file and a restore never
 * changes the PIN. Nothing leaves the device.
 */

export const PIN_LENGTH = 4;
export const NAME_MAX_LENGTH = 40;
const STORAGE_KEY = 'kharcha.account';

export interface Account {
  name: string;
  salt: string;
  pinHash: string;
  createdAt: string;
}

const isWeb = Platform.OS === 'web';

async function readRaw(): Promise<string | null> {
  if (isWeb) return globalThis.localStorage?.getItem(STORAGE_KEY) ?? null;
  return SecureStore.getItemAsync(STORAGE_KEY);
}

async function writeRaw(value: string): Promise<void> {
  if (isWeb) {
    globalThis.localStorage?.setItem(STORAGE_KEY, value);
    return;
  }
  await SecureStore.setItemAsync(STORAGE_KEY, value);
}

export async function loadAccount(): Promise<Account | null> {
  const raw = await readRaw();
  if (!raw) return null;
  try {
    const a = JSON.parse(raw) as Partial<Account>;
    if (typeof a.name === 'string' && typeof a.salt === 'string' && typeof a.pinHash === 'string') {
      return { name: a.name, salt: a.salt, pinHash: a.pinHash, createdAt: a.createdAt ?? '' };
    }
  } catch {
    // unreadable: treated as no account
  }
  return null;
}

export async function deleteAccount(): Promise<void> {
  if (isWeb) {
    globalThis.localStorage?.removeItem(STORAGE_KEY);
    return;
  }
  await SecureStore.deleteItemAsync(STORAGE_KEY);
}

export const isValidPin = (pin: string) => new RegExp(`^\\d{${PIN_LENGTH}}$`).test(pin);
export const cleanName = (name: string) => name.trim().replace(/\s+/g, ' ').slice(0, NAME_MAX_LENGTH);

function hashPin(pin: string, salt: string): Promise<string> {
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `kharcha-pin:${salt}:${pin}`);
}

/** Creates (or replaces) the account with a fresh random salt. */
export async function saveAccount(name: string, pin: string, createdAt = new Date().toISOString()): Promise<Account> {
  if (!isValidPin(pin)) throw new Error('Invalid PIN');
  const salt = Crypto.randomUUID();
  const account: Account = { name: cleanName(name), salt, pinHash: await hashPin(pin, salt), createdAt };
  await writeRaw(JSON.stringify(account));
  return account;
}

export async function checkPin(account: Account, pin: string): Promise<boolean> {
  if (!isValidPin(pin)) return false;
  const hash = await hashPin(pin, account.salt);
  // Compare every character so timing does not depend on where they differ.
  let diff = hash.length ^ account.pinHash.length;
  for (let i = 0; i < Math.min(hash.length, account.pinHash.length); i++) diff |= hash.charCodeAt(i) ^ account.pinHash.charCodeAt(i);
  return diff === 0;
}

/** After this many wrong PINs in a row, login waits LOCKOUT_MS before the next try. */
export const MAX_ATTEMPTS = 5;
export const LOCKOUT_MS = 30_000;
