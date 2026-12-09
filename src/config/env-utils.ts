const PLACEHOLDER_MARKERS = ['REPLACE_WITH_', 'YOUR_', '•'] as const;

/**
 * Trims an environment variable value and strips matching outer quotes.
 */
export function normalizeEnvValue(value: string | undefined): string {
  if (!value) return '';
  return value.trim().replace(/^(['"])(.*)\1$/, '$2').trim();
}

/**
 * Returns true if an environment variable contains a non-empty, non-placeholder value.
 */
export function isConfiguredEnvValue(value: string | undefined): value is string {
  const normalized = normalizeEnvValue(value);
  if (!normalized) return false;
  return !PLACEHOLDER_MARKERS.some((marker) => normalized.includes(marker));
}

/**
 * Reads an optional environment variable, returning null when missing or a placeholder.
 */
export function readOptionalEnvValue(
  envSource: Record<string, string | undefined>,
  key: string,
): string | null {
  const raw = envSource[key];
  return isConfiguredEnvValue(raw) ? normalizeEnvValue(raw) : null;
}
