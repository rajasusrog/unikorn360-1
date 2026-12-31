/**
 * Minimal, accessible consent preference store for UNIKORN360.
 * - Strictly necessary functionality is always enabled.
 * - Optional `analytics` and `marketing` categories default to FALSE and are never preselected.
 * - Consent is persisted only after an explicit visitor action.
 * - Provisional wording pending qualified legal review under India's DPDP Act, 2023.
 */

export const CONSENT_STORAGE_KEY = 'unikorn360:consent_preferences_v1';
export const CONSENT_VERSION = '2026-12-31.1';

export interface ConsentPreferences {
  version: string;
  necessary: true;
  analytics: boolean;
  marketing: boolean;
  decidedAt: string;
}

export type ConsentChangeListener = (prefs: ConsentPreferences | null) => void;
export type OpenPreferencesListener = () => void;

const changeListeners = new Set<ConsentChangeListener>();
const openListeners = new Set<OpenPreferencesListener>();
let memoryConsent: ConsentPreferences | null = null;

function getSafeLocalStorage(): Storage | null {
  try {
    if (typeof window === 'undefined') return null;
    const storage = window.localStorage;
    return storage || null;
  } catch {
    return null;
  }
}

function isValidConsent(raw: unknown): raw is ConsentPreferences {
  if (!raw || typeof raw !== 'object') return false;
  const obj = raw as Record<string, unknown>;
  return (
    obj.version === CONSENT_VERSION &&
    obj.necessary === true &&
    typeof obj.analytics === 'boolean' &&
    typeof obj.marketing === 'boolean' &&
    typeof obj.decidedAt === 'string' &&
    obj.decidedAt.trim().length > 0 &&
    Number.isFinite(Date.parse(obj.decidedAt))
  );
}

export function getConsentPreferences(): ConsentPreferences | null {
  if (memoryConsent && memoryConsent.version === CONSENT_VERSION) {
    return memoryConsent;
  }
  const storage = getSafeLocalStorage();
  if (!storage) {
    return memoryConsent;
  }
  try {
    const raw = storage.getItem(CONSENT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!isValidConsent(parsed)) {
      // Stale version or malformed record: treat as undecided so visitor is prompted again.
      return null;
    }
    memoryConsent = parsed;
    return parsed;
  } catch {
    return null;
  }
}

export function hasAnalyticsConsent(): boolean {
  return Boolean(getConsentPreferences()?.analytics);
}

export function hasMarketingConsent(): boolean {
  return Boolean(getConsentPreferences()?.marketing);
}

export function setConsentPreferences(input: {
  analytics: boolean;
  marketing: boolean;
}): ConsentPreferences {
  const prefs: ConsentPreferences = {
    version: CONSENT_VERSION,
    necessary: true,
    analytics: Boolean(input.analytics),
    marketing: Boolean(input.marketing),
    decidedAt: new Date().toISOString()
  };
  memoryConsent = prefs;

  const storage = getSafeLocalStorage();
  if (storage) {
    try {
      storage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage quota/security errors; in-memory fallback stays active.
    }
  }

  for (const listener of changeListeners) {
    listener(prefs);
  }
  return prefs;
}

export function resetConsentForTests(): void {
  memoryConsent = null;
  const storage = getSafeLocalStorage();
  if (storage) {
    try {
      storage.removeItem(CONSENT_STORAGE_KEY);
    } catch {
      // Ignore
    }
  }
}

export function subscribeConsentChanges(listener: ConsentChangeListener): () => void {
  changeListeners.add(listener);
  return () => {
    changeListeners.delete(listener);
  };
}

export function openConsentPreferences(): void {
  for (const listener of openListeners) {
    listener();
  }
}

export function subscribeOpenConsentPreferences(listener: OpenPreferencesListener): () => void {
  openListeners.add(listener);
  return () => {
    openListeners.delete(listener);
  };
}
