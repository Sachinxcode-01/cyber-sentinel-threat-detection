import { create } from 'zustand';

export const CONSENT_STORAGE_KEY = 'cybersentinel_consent_v1';

export interface CookiePreferences {
  /** Strictly necessary runtime functionality (always enabled). */
  essential: true;
  /** Remember non-sensitive UI preferences such as workspace filters. */
  preferences: boolean;
  /** Aggregated, non-identifying reliability diagnostics. */
  diagnostics: boolean;
}

export interface MarketingConsentState {
  optedIn: boolean;
  securityAdvisories: boolean;
  productUpdates: boolean;
  researchBulletins: boolean;
}

export interface PersistedComplianceState {
  bannerDismissed: boolean;
  cookiePreferences: CookiePreferences;
  marketingConsent: MarketingConsentState;
  cloudHistorySyncConsent: boolean;
  updatedAt: string | null;
}

interface ComplianceStore extends PersistedComplianceState {
  hydrated: boolean;
  hydrate: () => void;
  acceptAllCookies: () => void;
  rejectNonEssentialCookies: () => void;
  saveCookiePreferences: (prefs: Omit<CookiePreferences, 'essential'>) => void;
  updateMarketingConsent: (next: MarketingConsentState) => void;
  withdrawMarketingConsent: () => void;
  setCloudHistorySyncConsent: (enabled: boolean) => void;
  reopenBanner: () => void;
  resetConsentPreferences: () => void;
}

const DEFAULT_COOKIE_PREFERENCES: CookiePreferences = {
  essential: true,
  preferences: false,
  diagnostics: false,
};

const DEFAULT_MARKETING_CONSENT: MarketingConsentState = {
  optedIn: false,
  securityAdvisories: false,
  productUpdates: false,
  researchBulletins: false,
};

const DEFAULT_PERSISTED_STATE: PersistedComplianceState = {
  bannerDismissed: false,
  cookiePreferences: DEFAULT_COOKIE_PREFERENCES,
  marketingConsent: DEFAULT_MARKETING_CONSENT,
  cloudHistorySyncConsent: false,
  updatedAt: null,
};

export const CONSENT_COOKIE_NAME = 'cs_cookie_consent';

function syncConsentCookie(state: PersistedComplianceState): void {
  if (typeof document === 'undefined') return;
  const secure =
    typeof window !== 'undefined' && window.location.protocol === 'https:' ? '; Secure' : '';
  const value = state.cookiePreferences.diagnostics ? 'all' : 'essential';
  document.cookie = `${CONSENT_COOKIE_NAME}=${value}; Path=/; Max-Age=15552000; SameSite=Lax${secure}`;
}

function clearConsentCookie(): void {
  if (typeof document === 'undefined') return;
  document.cookie = `${CONSENT_COOKIE_NAME}=; Path=/; Max-Age=0; SameSite=Lax`;
}

function persistState(state: PersistedComplianceState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage may be unavailable in strict private browsing modes; keep in-memory state.
  }
  syncConsentCookie(state);
}

function clearPersistedState(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(CONSENT_STORAGE_KEY);
  } catch {
    // Ignore storage removal errors.
  }
  clearConsentCookie();
}

function readPersistedState(): PersistedComplianceState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedComplianceState> | null;
    if (!parsed || typeof parsed !== 'object') return null;

    const cp = parsed.cookiePreferences;
    const mc = parsed.marketingConsent;

    return {
      bannerDismissed: Boolean(parsed.bannerDismissed),
      cookiePreferences: {
        essential: true,
        preferences: Boolean(cp?.preferences),
        diagnostics: Boolean(cp?.diagnostics),
      },
      marketingConsent: {
        optedIn: Boolean(mc?.optedIn),
        securityAdvisories: Boolean(mc?.securityAdvisories),
        productUpdates: Boolean(mc?.productUpdates),
        researchBulletins: Boolean(mc?.researchBulletins),
      },
      cloudHistorySyncConsent: Boolean(parsed.cloudHistorySyncConsent),
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : null,
    };
  } catch {
    return null;
  }
}

/**
 * Stores strictly non-PII user consent preferences (Cookie Consent & Marketing Consent).
 * Never stores scan payloads, URLs, or personal identifiers.
 */
export const useComplianceStore = create<ComplianceStore>((set, get) => ({
  ...DEFAULT_PERSISTED_STATE,
  hydrated: false,

  hydrate: () => {
    if (get().hydrated) return;
    const saved = readPersistedState();
    set({
      ...(saved ?? DEFAULT_PERSISTED_STATE),
      hydrated: true,
    });
  },

  acceptAllCookies: () => {
    const next: PersistedComplianceState = {
      bannerDismissed: true,
      cookiePreferences: {
        essential: true,
        preferences: true,
        diagnostics: true,
      },
      marketingConsent: get().marketingConsent,
      cloudHistorySyncConsent: get().cloudHistorySyncConsent,
      updatedAt: new Date().toISOString(),
    };
    persistState(next);
    set({ ...next, hydrated: true });
  },

  rejectNonEssentialCookies: () => {
    const next: PersistedComplianceState = {
      bannerDismissed: true,
      cookiePreferences: { ...DEFAULT_COOKIE_PREFERENCES },
      marketingConsent: get().marketingConsent,
      cloudHistorySyncConsent: get().cloudHistorySyncConsent,
      updatedAt: new Date().toISOString(),
    };
    persistState(next);
    set({ ...next, hydrated: true });
  },

  saveCookiePreferences: (prefs) => {
    const next: PersistedComplianceState = {
      bannerDismissed: true,
      cookiePreferences: {
        essential: true,
        preferences: Boolean(prefs.preferences),
        diagnostics: Boolean(prefs.diagnostics),
      },
      marketingConsent: get().marketingConsent,
      cloudHistorySyncConsent: get().cloudHistorySyncConsent,
      updatedAt: new Date().toISOString(),
    };
    persistState(next);
    set({ ...next, hydrated: true });
  },

  updateMarketingConsent: (marketing) => {
    const hasChannel =
      marketing.securityAdvisories || marketing.productUpdates || marketing.researchBulletins;
    const nextMarketing: MarketingConsentState = {
      optedIn: marketing.optedIn && hasChannel,
      securityAdvisories: marketing.optedIn && marketing.securityAdvisories,
      productUpdates: marketing.optedIn && marketing.productUpdates,
      researchBulletins: marketing.optedIn && marketing.researchBulletins,
    };

    const next: PersistedComplianceState = {
      bannerDismissed: get().bannerDismissed,
      cookiePreferences: get().cookiePreferences,
      marketingConsent: nextMarketing,
      cloudHistorySyncConsent: get().cloudHistorySyncConsent,
      updatedAt: new Date().toISOString(),
    };
    persistState(next);
    set({ ...next, hydrated: true });
  },

  withdrawMarketingConsent: () => {
    const next: PersistedComplianceState = {
      bannerDismissed: get().bannerDismissed,
      cookiePreferences: get().cookiePreferences,
      marketingConsent: { ...DEFAULT_MARKETING_CONSENT },
      cloudHistorySyncConsent: get().cloudHistorySyncConsent,
      updatedAt: new Date().toISOString(),
    };
    persistState(next);
    set({ ...next, hydrated: true });
  },

  setCloudHistorySyncConsent: (enabled) => {
    const next: PersistedComplianceState = {
      bannerDismissed: get().bannerDismissed,
      cookiePreferences: get().cookiePreferences,
      marketingConsent: get().marketingConsent,
      cloudHistorySyncConsent: Boolean(enabled),
      updatedAt: new Date().toISOString(),
    };
    persistState(next);
    set({ ...next, hydrated: true });
  },

  reopenBanner: () => {
    set({ bannerDismissed: false, hydrated: true });
  },

  resetConsentPreferences: () => {
    clearPersistedState();
    set({
      ...DEFAULT_PERSISTED_STATE,
      hydrated: true,
    });
  },
}));
