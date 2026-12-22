const mockStore = new Map<string, string>();

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(async (k: string) => mockStore.get(k) ?? null),
  setItemAsync: jest.fn(async (k: string, v: string) => void mockStore.set(k, v)),
  deleteItemAsync: jest.fn(async (k: string) => void mockStore.delete(k)),
}));

// Stand-in digest: reversible on purpose, so the test can prove the stored value is derived from salt + PIN.
let mockUuid = 0;
jest.mock('expo-crypto', () => ({
  CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
  digestStringAsync: jest.fn(async (_alg: string, data: string) =>
    [...data].map((c) => (c.charCodeAt(0) + 7).toString(16)).join(''),
  ),
  randomUUID: jest.fn(() => `salt-${++mockUuid}`),
}));

import { checkPin, cleanName, deleteAccount, isValidPin, loadAccount, saveAccount } from '../src/auth/account';

beforeEach(() => mockStore.clear());

describe('account', () => {
  it('accepts only 4-digit PINs', () => {
    expect(isValidPin('1234')).toBe(true);
    expect(isValidPin('123')).toBe(false);
    expect(isValidPin('12345')).toBe(false);
    expect(isValidPin('12a4')).toBe(false);
  });

  it('cleans the name', () => {
    expect(cleanName('  Umar   Israr ')).toBe('Umar Israr');
    expect(cleanName('x'.repeat(60))).toHaveLength(40);
  });

  it('stores a salted hash, never the PIN, and checks it', async () => {
    const a = await saveAccount('Umar', '4821');
    const raw = [...mockStore.values()][0];
    expect(raw).not.toContain('4821');
    expect(await checkPin(a, '4821')).toBe(true);
    expect(await checkPin(a, '4822')).toBe(false);
    expect(await checkPin(a, 'abcd')).toBe(false);

    const loaded = await loadAccount();
    expect(loaded).toEqual(a);
  });

  it('uses a new salt each time, so the same PIN gives a different hash', async () => {
    const a = await saveAccount('Umar', '1111');
    const b = await saveAccount('Umar', '1111');
    expect(a.salt).not.toBe(b.salt);
    expect(a.pinHash).not.toBe(b.pinHash);
  });

  it('rejects an invalid PIN and can delete the account', async () => {
    await expect(saveAccount('Umar', '12')).rejects.toThrow();
    await saveAccount('Umar', '1234');
    await deleteAccount();
    expect(await loadAccount()).toBeNull();
  });
});
