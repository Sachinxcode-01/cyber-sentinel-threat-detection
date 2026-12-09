import { isConfiguredEnvValue, normalizeEnvValue } from '@/config/env-utils';
import { SITE_CONFIG } from '@/config/site';

export interface SmtpConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  from: string;
  supportInbox: string;
  appUrl: string;
}

/**
 * Resolves the canonical CyberSentinel website URL from server environment or SITE_CONFIG.
 */
export function resolveAppWebsiteUrl(
  envSource: Record<string, string | undefined> = process.env,
): string {
  const vercelProd = isConfiguredEnvValue(envSource.VERCEL_PROJECT_PRODUCTION_URL)
    ? `https://${normalizeEnvValue(envSource.VERCEL_PROJECT_PRODUCTION_URL)}`
    : '';
  const vercelPreview = isConfiguredEnvValue(envSource.VERCEL_URL)
    ? `https://${normalizeEnvValue(envSource.VERCEL_URL)}`
    : '';

  const candidate =
    (isConfiguredEnvValue(envSource.NEXT_PUBLIC_APP_URL) &&
      normalizeEnvValue(envSource.NEXT_PUBLIC_APP_URL)) ||
    (isConfiguredEnvValue(envSource.NEXT_PUBLIC_SITE_URL) &&
      normalizeEnvValue(envSource.NEXT_PUBLIC_SITE_URL)) ||
    vercelProd ||
    vercelPreview ||
    SITE_CONFIG.url;

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.origin;
    }
  } catch {
    // Fall back to SITE_CONFIG.url when env URL is malformed.
  }

  return SITE_CONFIG.url;
}

/**
 * Loads server-only SMTP credentials from environment variables.
 * Returns null if SMTP_USER or SMTP_PASS is not configured.
 */
export function loadSmtpConfig(
  envSource: Record<string, string | undefined> = process.env,
): SmtpConfig | null {
  if (typeof window !== 'undefined') {
    throw new Error('smtp.config.ts must never be imported in browser bundles.');
  }

  const user = isConfiguredEnvValue(envSource.SMTP_USER)
    ? normalizeEnvValue(envSource.SMTP_USER)
    : '';
  const rawPass = isConfiguredEnvValue(envSource.SMTP_PASS)
    ? normalizeEnvValue(envSource.SMTP_PASS)
    : '';

  if (!user || !rawPass) {
    return null;
  }

  // Gmail App Passwords are often copied as four space-separated groups; strip internal spaces.
  const pass = rawPass.replace(/\s+/g, '');
  const host = isConfiguredEnvValue(envSource.SMTP_HOST)
    ? normalizeEnvValue(envSource.SMTP_HOST)
    : 'smtp.gmail.com';

  const parsedPort = Number.parseInt(normalizeEnvValue(envSource.SMTP_PORT), 10);
  const port = Number.isFinite(parsedPort) && parsedPort > 0 && parsedPort <= 65535 ? parsedPort : 465;

  const secureRaw = normalizeEnvValue(envSource.SMTP_SECURE).toLowerCase();
  const secure = secureRaw ? secureRaw === 'true' : port === 465;

  const from = isConfiguredEnvValue(envSource.SMTP_FROM)
    ? normalizeEnvValue(envSource.SMTP_FROM)
    : `${SITE_CONFIG.name} <${user}>`;

  const supportInbox = isConfiguredEnvValue(envSource.SMTP_SUPPORT_INBOX)
    ? normalizeEnvValue(envSource.SMTP_SUPPORT_INBOX)
    : user;

  return {
    host,
    port,
    secure,
    user,
    pass,
    from,
    supportInbox,
    appUrl: resolveAppWebsiteUrl(envSource),
  };
}
