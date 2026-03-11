type StorageKeyConfig = {
  current: string;
  legacy?: string;
};

export const STORAGE_KEYS = {
  token: {
    current: '@CondoTDS:token',
    legacy: '@CondoApp:token',
  },
  user: {
    current: '@CondoTDS:user',
    legacy: '@CondoApp:user',
  },
  theme: {
    current: '@CondoTDS:theme',
    legacy: '@CondoApp:theme',
  },
  selectedTenantId: {
    current: '@CondoTDS:selectedTenantId',
    legacy: '@CondoApp:selectedTenantId',
  },
} as const satisfies Record<string, StorageKeyConfig>;

function getLocalStorage(): Storage | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage;
}

export function readStorage(key: StorageKeyConfig): string | null {
  const storage = getLocalStorage();
  if (!storage) return null;

  const currentValue = storage.getItem(key.current);
  if (currentValue !== null) return currentValue;

  if (!key.legacy) return null;

  const legacyValue = storage.getItem(key.legacy);
  if (legacyValue !== null) {
    storage.setItem(key.current, legacyValue);
  }

  return legacyValue;
}

export function writeStorage(key: StorageKeyConfig, value: string) {
  const storage = getLocalStorage();
  if (!storage) return;

  storage.setItem(key.current, value);
  if (key.legacy) {
    storage.removeItem(key.legacy);
  }
}

export function removeStorage(key: StorageKeyConfig) {
  const storage = getLocalStorage();
  if (!storage) return;

  storage.removeItem(key.current);
  if (key.legacy) {
    storage.removeItem(key.legacy);
  }
}
