#!/usr/bin/env node
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const ROOT = process.cwd();
const CONFIG_PATH = join(ROOT, 'supabase', 'config.toml');

const KNOWN_WEBSITE_PATHS = new Set([
  '/',
  '/dashboard',
  '/scan',
  '/scan/application',
  '/scan/url',
  '/scan/phishing',
  '/scan/digital-arrest',
  '/emergency',
  '/contact',
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/verify-email',
  '/settings/account',
  '/settings/security',
  '/settings/privacy',
  '/settings/preferences',
  '/auth/confirm',
  '/auth/callback',
  '/privacy',
  '/terms',
  '/icons/icon-192x192.png',
]);

const TEMPLATE_MANAGEMENT_KEYS = {
  'auth.email.template.confirmation': {
    subjectKey: 'mailer_subjects_confirmation',
    contentKey: 'mailer_templates_confirmation_content',
  },
  'auth.email.template.recovery': {
    subjectKey: 'mailer_subjects_recovery',
    contentKey: 'mailer_templates_recovery_content',
  },
  'auth.email.template.email_change': {
    subjectKey: 'mailer_subjects_email_change',
    contentKey: 'mailer_templates_email_change_content',
  },
  'auth.email.template.invite': {
    subjectKey: 'mailer_subjects_invite',
    contentKey: 'mailer_templates_invite_content',
  },
  'auth.email.template.magic_link': {
    subjectKey: 'mailer_subjects_magic_link',
    contentKey: 'mailer_templates_magic_link_content',
  },
  'auth.email.template.reauthentication': {
    subjectKey: 'mailer_subjects_reauthentication',
    contentKey: 'mailer_templates_reauthentication_content',
  },
  'auth.email.notification.password_changed': {
    subjectKey: 'mailer_subjects_password_changed_notification',
    contentKey: 'mailer_templates_password_changed_notification_content',
    enabledKey: 'mailer_notifications_password_changed_enabled',
  },
  'auth.email.notification.email_changed': {
    subjectKey: 'mailer_subjects_email_changed_notification',
    contentKey: 'mailer_templates_email_changed_notification_content',
    enabledKey: 'mailer_notifications_email_changed_enabled',
  },
  'auth.email.notification.phone_changed': {
    subjectKey: 'mailer_subjects_phone_changed_notification',
    contentKey: 'mailer_templates_phone_changed_notification_content',
    enabledKey: 'mailer_notifications_phone_changed_enabled',
  },
  'auth.email.notification.identity_linked': {
    subjectKey: 'mailer_subjects_identity_linked_notification',
    contentKey: 'mailer_templates_identity_linked_notification_content',
    enabledKey: 'mailer_notifications_identity_linked_enabled',
  },
  'auth.email.notification.identity_unlinked': {
    subjectKey: 'mailer_subjects_identity_unlinked_notification',
    contentKey: 'mailer_templates_identity_unlinked_notification_content',
    enabledKey: 'mailer_notifications_identity_unlinked_enabled',
  },
  'auth.email.notification.mfa_factor_enrolled': {
    subjectKey: 'mailer_subjects_mfa_factor_enrolled_notification',
    contentKey: 'mailer_templates_mfa_factor_enrolled_notification_content',
    enabledKey: 'mailer_notifications_mfa_factor_enrolled_enabled',
  },
  'auth.email.notification.mfa_factor_unenrolled': {
    subjectKey: 'mailer_subjects_mfa_factor_unenrolled_notification',
    contentKey: 'mailer_templates_mfa_factor_unenrolled_notification_content',
    enabledKey: 'mailer_notifications_mfa_factor_unenrolled_enabled',
  },
};

function parseSupabaseEmailSections(tomlContent) {
  const sections = {};
  let current = null;
  for (const rawLine of tomlContent.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const headerMatch = line.match(/^\[([^\]]+)\]$/);
    if (headerMatch) {
      current = headerMatch[1];
      if (!sections[current]) sections[current] = {};
      continue;
    }
    if (!current) continue;
    const kvMatch = line.match(/^([A-Za-z0-9_]+)\s*=\s*"([^"]*)"$/);
    if (kvMatch) {
      sections[current][kvMatch[1]] = kvMatch[2];
    }
    const boolMatch = line.match(/^([A-Za-z0-9_]+)\s*=\s*(true|false)$/);
    if (boolMatch) {
      sections[current][boolMatch[1]] = boolMatch[2] === 'true';
    }
  }
  return sections;
}

function validateAllTemplates() {
  const errors = [];
  if (!existsSync(CONFIG_PATH)) {
    errors.push('Missing supabase/config.toml');
    return { errors, sections: {} };
  }

  const toml = readFileSync(CONFIG_PATH, 'utf8');
  if (!toml.includes('https://cyber-sentinel-threat-detection.vercel.app/auth/confirm')) {
    errors.push('supabase/config.toml must allowlist https://cyber-sentinel-threat-detection.vercel.app/auth/confirm');
  }
  if (!toml.includes('https://cyber-sentinel-threat-detection.vercel.app/reset-password')) {
    errors.push('supabase/config.toml must allowlist https://cyber-sentinel-threat-detection.vercel.app/reset-password');
  }

  const sections = parseSupabaseEmailSections(toml);
  for (const [sectionName, keyMap] of Object.entries(TEMPLATE_MANAGEMENT_KEYS)) {
    const entry = sections[sectionName];
    if (!entry) {
      errors.push(`Missing [${sectionName}] in supabase/config.toml`);
      continue;
    }
    if (!entry.subject) {
      errors.push(`Missing subject in [${sectionName}]`);
    }
    if (!entry.content_path) {
      errors.push(`Missing content_path in [${sectionName}]`);
      continue;
    }
    // Supabase CLI resolves auth.email.notification.* relative to supabase/, and auth.email.template.* relative to repo root.
    const baseDir = sectionName.startsWith('auth.email.notification.') ? join(ROOT, 'supabase') : ROOT;
    const absTemplate = resolve(baseDir, entry.content_path);
    if (!existsSync(absTemplate)) {
      errors.push(`Template file not found for [${sectionName}]: ${entry.content_path}`);
      continue;
    }
    const html = readFileSync(absTemplate, 'utf8');
    if (!html.includes('{{ .SiteURL }}/icons/icon-192x192.png')) {
      errors.push(`${entry.content_path}: missing CyberSentinel icon URL`);
    }
    if (!html.includes('Security Notice:')) {
      errors.push(`${entry.content_path}: missing Security Notice section`);
    }
    if (/tracking|1x1|<script/i.test(html.replace('Zero tracking pixels.', ''))) {
      errors.push(`${entry.content_path}: disallowed script or tracking markup detected`);
    }

    const siteUrls = [...html.matchAll(/\{\{\s*\.SiteURL\s*\}\}(\/[^"'<\s?]*)/g)].map((m) => m[1]);
    for (const pathPart of siteUrls) {
      if (!KNOWN_WEBSITE_PATHS.has(pathPart)) {
        errors.push(`${entry.content_path}: unknown website path {{ .SiteURL }}${pathPart}`);
      }
    }

    if (sectionName.startsWith('auth.email.template.') && sectionName !== 'auth.email.template.reauthentication') {
      if (!html.includes('{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}')) {
        errors.push(`${entry.content_path}: must link directly to {{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}`);
      }
    }
    if (sectionName === 'auth.email.template.reauthentication' && !html.includes('{{ .Token }}')) {
      errors.push(`${entry.content_path}: must include {{ .Token }} verification code`);
    }

    // Store resolved HTML for optional Management API sync.
    entry._html = html;
    entry._mgmtKeys = keyMap;
  }

  const iconFile = join(ROOT, 'public', 'icons', 'icon-192x192.png');
  if (!existsSync(iconFile)) {
    errors.push('Missing public/icons/icon-192x192.png asset');
  }

  return { errors, sections };
}

async function syncToSupabaseManagementApi(sections) {
  const token = process.env.SUPABASE_ACCESS_TOKEN?.trim();
  const projectRef =
    process.env.SUPABASE_PROJECT_REF?.trim() ||
    (() => {
      const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
      if (!url) return '';
      const match = url.match(/^https:\/\/([a-z0-9-]+)\.supabase\.co/i);
      return match ? match[1] : '';
    })();

  if (!token || !projectRef) {
    console.error(
      'Sync requires SUPABASE_ACCESS_TOKEN and SUPABASE_PROJECT_REF (or NEXT_PUBLIC_SUPABASE_URL).',
    );
    process.exitCode = 1;
    return;
  }

  const payload = {};
  for (const entry of Object.values(sections)) {
    if (!entry?._mgmtKeys || !entry._html) continue;
    payload[entry._mgmtKeys.subjectKey] = entry.subject;
    payload[entry._mgmtKeys.contentKey] = entry._html;
    if (entry._mgmtKeys.enabledKey && typeof entry.enabled === 'boolean') {
      payload[entry._mgmtKeys.enabledKey] = entry.enabled;
    }
  }

  if (process.env.SUPABASE_SITE_URL?.trim()) {
    payload.site_url = process.env.SUPABASE_SITE_URL.trim().replace(/\/+$/, '');
  }

  const response = await fetch(`https://api.supabase.com/v1/projects/${projectRef}/config/auth`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    console.error(`Supabase Management API sync failed with HTTP ${response.status}`);
    process.exitCode = 1;
    return;
  }

  console.log(`Synced ${Object.keys(TEMPLATE_MANAGEMENT_KEYS).length} CyberSentinel email templates to Supabase project ${projectRef}.`);
}

const { errors, sections } = validateAllTemplates();
if (errors.length > 0) {
  console.error('Email template verification failed:');
  for (const err of errors) {
    console.error(` - ${err}`);
  }
  process.exit(1);
}

console.log(`Verified ${Object.keys(TEMPLATE_MANAGEMENT_KEYS).length} Supabase email templates and routes cleanly.`);

if (process.argv.includes('--sync')) {
  await syncToSupabaseManagementApi(sections);
}
