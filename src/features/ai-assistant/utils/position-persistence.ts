import { ASSISTANT_LAYOUT_STORAGE_KEY } from '@/features/ai-assistant/config/assistant-layout.config';
import type { AssistantLayoutPreferences } from '@/features/ai-assistant/types/assistant-window.types';
import { validateAssistantLayoutPreferences } from '@/features/ai-assistant/utils/layout-validation';

/**
 * Persists strictly non-sensitive floating assistant UI layout preferences.
 * Never writes conversations, tokens, or assessment contents.
 */
export function saveAssistantLayoutPreferences(prefs: AssistantLayoutPreferences): void {
  if (typeof window === 'undefined') return;
  try {
    const safePrefs = validateAssistantLayoutPreferences(prefs);
    window.localStorage.setItem(ASSISTANT_LAYOUT_STORAGE_KEY, JSON.stringify(safePrefs));
  } catch {
    // Ignore storage quota or private-mode restrictions safely.
  }
}

export function loadAssistantLayoutPreferences(): AssistantLayoutPreferences | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(ASSISTANT_LAYOUT_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return validateAssistantLayoutPreferences(parsed);
  } catch {
    return null;
  }
}

export function clearAssistantLayoutPreferences(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(ASSISTANT_LAYOUT_STORAGE_KEY);
  } catch {
    // Ignore storage removal errors safely.
  }
}
