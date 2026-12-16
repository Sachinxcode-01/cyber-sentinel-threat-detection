import { SITE_CONFIG } from '@/config/site';
import type { ContactFormValues } from '@/lib/contact-schema';

export const CYBERSENTINEL_LOGO_CID = 'cybersentinel-logo';

export type EmailKind =
  | 'welcome'
  | 'contact-confirmation'
  | 'contact-desk-alert'
  | 'signup-confirm'
  | 'password-reset'
  | 'password-updated'
  | 'email-change';

export interface EmailMetaRow {
  label: string;
  value: string;
}

export interface RenderedEmailContent {
  subject: string;
  html: string;
  text: string;
  usesCidLogo: boolean;
}

interface CyberSentinelEmailLayoutInput {
  preheader: string;
  badge: string;
  badgeTone?: 'teal' | 'amber' | 'red';
  heading: string;
  intro: string;
  appUrl: string;
  logoSrc?: string;
  metadata?: EmailMetaRow[];
  instructionsTitle: string;
  instructions: string[];
  ctaLabel?: string;
  ctaUrl?: string;
  secondaryNote?: string;
  securityNotice: string;
  extraBlockHtml?: string;
}

const BADGE_STYLES: Record<'teal' | 'amber' | 'red', { bg: string; border: string; text: string }> = {
  teal: { bg: '#0E2426', border: '#1E4E52', text: '#37E5DB' },
  amber: { bg: '#261D0D', border: '#543D14', text: '#FBBF24' },
  red: { bg: '#271012', border: '#5C1E24', text: '#FCA5A5' },
};

const CATEGORY_METADATA: Record<
  ContactFormValues['category'],
  {
    label: string;
    badge: string;
    badgeTone: 'teal' | 'amber' | 'red';
    instructions: string[];
    securityNotice: string;
  }
> = {
  'scam-report': {
    label: 'Scam / Suspicious Campaign Report',
    badge: 'TRUST & SAFETY INCIDENT RECEIPT',
    badgeTone: 'red',
    instructions: [
      'Preserve evidence safely: keep screenshots of SMS, WhatsApp messages, caller IDs, and transaction IDs without clicking suspicious links.',
      'If you transferred money or shared banking/UPI credentials, hang up immediately and call the India National Cyber Crime Helpline on 1930 or report at cybercrime.gov.in.',
      'Paste any suspicious URL or message text into the CyberSentinel Unified Scanner on our website for instant risk signals while our analysts review your submission.',
    ],
    securityNotice:
      'CyberSentinel will never ask you for your OTP, UPI PIN, card CVV, or bank password by email or phone.',
  },
  'false-positive': {
    label: 'Scanner False Positive / Feedback',
    badge: 'DETECTION REVIEW TICKET',
    badgeTone: 'amber',
    instructions: [
      'Our threat-intelligence reviewers will re-evaluate the reported domain, header, or heuristic rule against our benchmark suite within 1 business day.',
      'Avoid entering credentials or approving payments on the flagged destination until verification is complete.',
      'Reply to this email with your Reference ID if you have additional public domain context or official verification links to share.',
    ],
    securityNotice:
      'Please do not send sensitive credentials, session tokens, or private customer data in follow-up replies.',
  },
  'privacy-request': {
    label: 'Privacy & Data Rights Inquiry',
    badge: 'PRIVACY & COMPLIANCE DESK',
    badgeTone: 'teal',
    instructions: [
      'Your privacy inquiry has been queued with the CyberSentinel Trust & Privacy team with your Reference ID attached.',
      'Note that CyberSentinel operates with zero raw scan payload storage on the server; local session backups can also be cleared anytime in your browser Settings.',
      'Expect an official written response within 1 business day. Keep your Reference ID handy for verification.',
    ],
    securityNotice:
      'We only process the contact fields you explicitly submitted so we can respond to your request.',
  },
  'general-support': {
    label: 'General Support & Accessibility',
    badge: 'SUPPORT CONFIRMATION',
    badgeTone: 'teal',
    instructions: [
      'Our support engineering desk has logged your inquiry and will respond within 1 business day (Mon–Sat, 09:00–19:00 IST).',
      'Explore the CyberSentinel Dashboard, Unified Threat Scanner, and Awareness Hub anytime directly from our website.',
      'Reply directly to this email with your Reference ID if you want to add screenshots or browser details.',
    ],
    securityNotice:
      'Never share account passwords or recovery links with support staff—our team never needs your credentials.',
  },
};

export function escapeHtml(input: string): string {
  return input
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function sanitizeEmailHref(rawUrl: string, fallbackOrigin: string): string {
  try {
    const parsed = new URL(rawUrl, fallbackOrigin);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.pathname === '/' && !parsed.search && !parsed.hash
        ? parsed.origin
        : parsed.toString();
    }
  } catch {
    // Fall back to safe origin when URL is invalid.
  }
  return fallbackOrigin.replace(/\/+$/, '');
}

/**
 * Renders a top-company branded CyberSentinel HTML email with inline-compatible table layout,
 * logo, app website links, and tailored step-by-step instructions.
 */
export function renderCyberSentinelEmailLayout(input: CyberSentinelEmailLayoutInput): string {
  const safeAppUrl = sanitizeEmailHref(input.appUrl, SITE_CONFIG.url).replace(/\/+$/, '');
  const logoSrc = input.logoSrc ?? `cid:${CYBERSENTINEL_LOGO_CID}`;
  const badgeStyle = BADGE_STYLES[input.badgeTone ?? 'teal'];
  const safeCtaUrl = input.ctaUrl ? sanitizeEmailHref(input.ctaUrl, safeAppUrl) : undefined;

  const metadataRowsHtml =
    input.metadata && input.metadata.length > 0
      ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 22px 0;background-color:#071012;border:1px solid #182628;border-radius:10px;">
          ${input.metadata
            .map(
              (row, index) => `<tr>
                <td style="padding:10px 14px;font-size:12px;color:#8A9496;width:36%;${index > 0 ? 'border-top:1px solid #132022;' : ''}">${escapeHtml(row.label)}</td>
                <td style="padding:10px 14px;font-size:12.5px;color:#FBFBFB;font-weight:600;word-break:break-word;${index > 0 ? 'border-top:1px solid #132022;' : ''}">${escapeHtml(row.value)}</td>
              </tr>`,
            )
            .join('')}
        </table>`
      : '';

  const instructionsHtml = input.instructions
    .map(
      (step, index) => `<tr>
        <td valign="top" style="width:26px;padding:0 10px 10px 0;">
          <span style="display:inline-block;width:20px;height:20px;line-height:20px;text-align:center;border-radius:999px;background-color:#132E30;border:1px solid #19C0BA;color:#37E5DB;font-size:11px;font-weight:700;">${index + 1}</span>
        </td>
        <td valign="top" style="padding:1px 0 10px 0;font-size:13px;line-height:1.55;color:#C7D0D2;">
          ${escapeHtml(step)}
        </td>
      </tr>`,
    )
    .join('');

  const ctaHtml =
    input.ctaLabel && safeCtaUrl
      ? `<table role="presentation" cellspacing="0" cellpadding="0" style="margin:0 0 22px 0;">
          <tr>
            <td style="border-radius:8px;background-color:#19C0BA;">
              <a href="${escapeHtml(safeCtaUrl)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:12px 22px;font-size:13.5px;font-weight:700;color:#020607;text-decoration:none;border-radius:8px;">
                ${escapeHtml(input.ctaLabel)} &rarr;
              </a>
            </td>
          </tr>
        </table>`
      : '';

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(input.heading)} | ${escapeHtml(SITE_CONFIG.name)}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#020607;color:#FBFBFB;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">
      ${escapeHtml(input.preheader)}
    </div>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#020607;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px;background-color:#0B1113;border:1px solid #1C292B;border-radius:14px;overflow:hidden;">
            <!-- Top Brand Header with Logo & Website Link -->
            <tr>
              <td style="padding:20px 28px;background-color:#071012;border-bottom:1px solid #182628;">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                  <tr>
                    <td valign="middle">
                      <a href="${escapeHtml(safeAppUrl)}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;color:#FBFBFB;">
                        <table role="presentation" cellspacing="0" cellpadding="0">
                          <tr>
                            <td valign="middle" style="padding-right:12px;">
                              <img src="${escapeHtml(logoSrc)}" alt="${escapeHtml(SITE_CONFIG.name)} Logo" width="38" height="38" style="display:block;width:38px;height:38px;border-radius:9px;border:1px solid #1E3B3E;" />
                            </td>
                            <td valign="middle">
                              <div style="font-size:16px;font-weight:700;letter-spacing:-0.01em;color:#FBFBFB;">${escapeHtml(SITE_CONFIG.name)}</div>
                              <div style="font-size:11px;color:#37E5DB;letter-spacing:0.04em;">${escapeHtml(SITE_CONFIG.tagline)}</div>
                            </td>
                          </tr>
                        </table>
                      </a>
                    </td>
                    <td valign="middle" align="right">
                      <a href="${escapeHtml(safeAppUrl)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:6px 12px;border-radius:6px;border:1px solid #1E3B3E;background-color:#0D2123;color:#37E5DB;font-size:11.5px;font-weight:600;text-decoration:none;">
                        Open Web App
                      </a>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Main Content -->
            <tr>
              <td style="padding:28px;">
                <p style="margin:0 0 14px 0;">
                  <span style="display:inline-block;padding:4px 10px;border-radius:999px;background-color:${badgeStyle.bg};border:1px solid ${badgeStyle.border};color:${badgeStyle.text};font-size:10.5px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;">
                    ${escapeHtml(input.badge)}
                  </span>
                </p>

                <h1 style="margin:0 0 10px 0;font-size:21px;line-height:1.3;font-weight:700;color:#FBFBFB;">
                  ${escapeHtml(input.heading)}
                </h1>

                <p style="margin:0 0 20px 0;font-size:14px;line-height:1.65;color:#A7B1B3;">
                  ${escapeHtml(input.intro)}
                </p>

                ${metadataRowsHtml}
                ${input.extraBlockHtml ?? ''}
                ${ctaHtml}

                <!-- Tailored Instructions Box -->
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 20px 0;background-color:#071012;border:1px solid #182628;border-radius:10px;">
                  <tr>
                    <td style="padding:18px 18px 8px 18px;">
                      <div style="margin:0 0 12px 0;font-size:12px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:#37E5DB;">
                        ${escapeHtml(input.instructionsTitle)}
                      </div>
                      <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                        ${instructionsHtml}
                      </table>
                    </td>
                  </tr>
                </table>

                ${
                  input.secondaryNote
                    ? `<p style="margin:0 0 18px 0;font-size:12.5px;line-height:1.6;color:#8A9496;">${escapeHtml(input.secondaryNote)}</p>`
                    : ''
                }

                <!-- Security Notice -->
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-top:1px solid #182628;">
                  <tr>
                    <td style="padding-top:16px;font-size:12px;line-height:1.6;color:#8A9496;">
                      <strong style="color:#E6EBEB;">Security Notice:</strong> ${escapeHtml(input.securityNotice)}
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Footer with Website Links -->
            <tr>
              <td style="padding:18px 28px;background-color:#071012;border-top:1px solid #182628;">
                <p style="margin:0 0 8px 0;font-size:12px;color:#9A9E9F;">
                  <a href="${escapeHtml(safeAppUrl)}/dashboard" style="color:#37E5DB;text-decoration:none;font-weight:600;">Dashboard</a>
                  &nbsp;&middot;&nbsp;
                  <a href="${escapeHtml(safeAppUrl)}/scan" style="color:#37E5DB;text-decoration:none;font-weight:600;">Threat Scanner</a>
                  &nbsp;&middot;&nbsp;
                  <a href="${escapeHtml(safeAppUrl)}/emergency" style="color:#37E5DB;text-decoration:none;font-weight:600;">Emergency Help (1930)</a>
                  &nbsp;&middot;&nbsp;
                  <a href="${escapeHtml(safeAppUrl)}/contact" style="color:#37E5DB;text-decoration:none;font-weight:600;">Contact Desk</a>
                </p>
                <p style="margin:0 0 4px 0;font-size:11px;line-height:1.5;color:#7D8587;">
                  ${escapeHtml(SITE_CONFIG.contact.projectAffiliation)} &bull; ${escapeHtml(SITE_CONFIG.contact.hours)}
                </p>
                <p style="margin:0;font-size:11px;color:#626C6E;">
                  Sent securely by ${escapeHtml(SITE_CONFIG.name)} (${escapeHtml(safeAppUrl)}). Zero tracking pixels.
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

/**
 * Builds the confirmation email sent to a user after submitting the Contact & Incident Report form.
 */
export function buildContactConfirmationEmail(params: {
  referenceId: string;
  submission: ContactFormValues;
  appUrl: string;
  receivedAtIso: string;
}): RenderedEmailContent {
  const categoryInfo = CATEGORY_METADATA[params.submission.category];
  const safeAppUrl = sanitizeEmailHref(params.appUrl, SITE_CONFIG.url).replace(/\/+$/, '');
  const ctaUrl =
    params.submission.category === 'scam-report' ? `${safeAppUrl}/scan` : `${safeAppUrl}/dashboard`;
  const ctaLabel =
    params.submission.category === 'scam-report'
      ? 'Open Threat Scanner'
      : 'Open CyberSentinel Workspace';

  const subject = `[${params.referenceId}] CyberSentinel ${categoryInfo.label} Received`;

  const html = renderCyberSentinelEmailLayout({
    preheader: `Reference ${params.referenceId}: We received your ${categoryInfo.label.toLowerCase()}.`,
    badge: categoryInfo.badge,
    badgeTone: categoryInfo.badgeTone,
    heading: `Hello ${params.submission.name}, your submission is confirmed`,
    intro:
      'Thank you for contacting CyberSentinel Trust & Safety. Your report has been logged with the details below and routed to our review desk.',
    appUrl: safeAppUrl,
    metadata: [
      { label: 'Reference ID', value: params.referenceId },
      { label: 'Category', value: categoryInfo.label },
      { label: 'Subject', value: params.submission.subject },
      { label: 'Received (UTC)', value: params.receivedAtIso },
    ],
    instructionsTitle: 'Instructions for Your Inquiry Type',
    instructions: categoryInfo.instructions,
    ctaLabel,
    ctaUrl,
    secondaryNote: `Keep Reference ID ${params.referenceId} for follow-up inquiries at ${safeAppUrl}/contact.`,
    securityNotice: categoryInfo.securityNotice,
  });

  const text = [
    `${SITE_CONFIG.name} — ${SITE_CONFIG.tagline}`,
    `${categoryInfo.badge}`,
    '',
    `Hello ${params.submission.name},`,
    '',
    'Thank you for contacting CyberSentinel Trust & Safety. Your submission has been received.',
    `Reference ID: ${params.referenceId}`,
    `Category: ${categoryInfo.label}`,
    `Subject: ${params.submission.subject}`,
    `Received (UTC): ${params.receivedAtIso}`,
    '',
    'Instructions:',
    ...categoryInfo.instructions.map((step, i) => `${i + 1}. ${step}`),
    '',
    `Open CyberSentinel: ${ctaUrl}`,
    `Emergency Helpline (India): 1930 | ${SITE_CONFIG.contact.emergencyPortalUrl}`,
    '',
    `Security Notice: ${categoryInfo.securityNotice}`,
  ].join('\n');

  return { subject, html, text, usesCidLogo: true };
}

/**
 * Builds the internal Trust & Safety desk alert email sent to the configured support inbox.
 */
export function buildContactDeskAlertEmail(params: {
  referenceId: string;
  submission: ContactFormValues;
  appUrl: string;
  receivedAtIso: string;
}): RenderedEmailContent {
  const categoryInfo = CATEGORY_METADATA[params.submission.category];
  const safeAppUrl = sanitizeEmailHref(params.appUrl, SITE_CONFIG.url).replace(/\/+$/, '');
  const subject = `[Desk Alert ${params.referenceId}] ${categoryInfo.label}: ${params.submission.subject}`;

  const extraBlockHtml = `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 20px 0;background-color:#071012;border:1px solid #182628;border-radius:10px;">
    <tr>
      <td style="padding:16px;">
        <div style="margin:0 0 8px 0;font-size:11.5px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:#37E5DB;">
          Submitted Message Details
        </div>
        <p style="margin:0;font-size:13px;line-height:1.65;color:#E6EBEB;white-space:pre-wrap;word-break:break-word;">${escapeHtml(params.submission.message)}</p>
      </td>
    </tr>
  </table>`;

  const instructions = [
    `Reply directly to ${params.submission.email} (pre-filled in Reply-To) and cite Reference ID ${params.referenceId}.`,
    params.submission.category === 'scam-report'
      ? 'Check submitted indicators in the Unified Scanner and verify whether emergency escalation guidance (1930) applies.'
      : 'Review the ticket against CyberSentinel Trust & Safety SLA (1 business day).',
    'Never request OTPs, bank PINs, or private passwords when following up with the reporter.',
  ];

  const html = renderCyberSentinelEmailLayout({
    preheader: `New ${categoryInfo.label} (${params.referenceId}) from ${params.submission.name}.`,
    badge: `INBOUND ${categoryInfo.label.toUpperCase()}`,
    badgeTone: categoryInfo.badgeTone,
    heading: `New Support Submission (${params.referenceId})`,
    intro: `A new ${categoryInfo.label.toLowerCase()} was submitted through the CyberSentinel Contact Desk.`,
    appUrl: safeAppUrl,
    metadata: [
      { label: 'Reference ID', value: params.referenceId },
      { label: 'Reporter Name', value: params.submission.name },
      { label: 'Reply-To Email', value: params.submission.email },
      { label: 'Category', value: categoryInfo.label },
      { label: 'Subject', value: params.submission.subject },
      { label: 'Received (UTC)', value: params.receivedAtIso },
    ],
    extraBlockHtml,
    instructionsTitle: 'Triage & Response Instructions',
    instructions,
    ctaLabel: 'Open CyberSentinel Contact Desk',
    ctaUrl: `${safeAppUrl}/contact`,
    securityNotice:
      'Treat reporter-supplied URLs and text as untrusted; inspect suspicious links inside the CyberSentinel sandboxed scanner rather than opening them directly.',
  });

  const text = [
    `NEW CYBERSENTINEL SUBMISSION (${params.referenceId})`,
    `Category: ${categoryInfo.label}`,
    `From: ${params.submission.name} <${params.submission.email}>`,
    `Subject: ${params.submission.subject}`,
    `Received (UTC): ${params.receivedAtIso}`,
    '',
    'Message:',
    params.submission.message,
    '',
    'Triage Instructions:',
    ...instructions.map((step, i) => `${i + 1}. ${step}`),
    '',
    `Website: ${safeAppUrl}/contact`,
  ].join('\n');

  return { subject, html, text, usesCidLogo: true };
}

/**
 * Builds a branded transactional email (verification, password recovery, or email change)
 * with tailored step-by-step instructions and app website link.
 */
export function buildTransactionalEmail(params: {
  type: 'signup-confirm' | 'password-reset' | 'email-change';
  actionUrl: string;
  appUrl: string;
  currentEmail?: string;
  newEmail?: string;
}): RenderedEmailContent {
  const safeAppUrl = sanitizeEmailHref(params.appUrl, SITE_CONFIG.url).replace(/\/+$/, '');

  if (params.type === 'signup-confirm') {
    const instructions = [
      'Click "Confirm Email Address" above to verify ownership of your email.',
      `Sign in at ${safeAppUrl}/login with your registered email and 12+ character passphrase.`,
      'Access saved scan history, threat analytics, and security preferences from your workspace.',
    ];
    return {
      subject: 'Confirm your CyberSentinel account',
      usesCidLogo: true,
      html: renderCyberSentinelEmailLayout({
        preheader: 'Confirm your email address to activate your CyberSentinel security workspace.',
        badge: 'ACCOUNT VERIFICATION',
        badgeTone: 'teal',
        heading: 'Confirm your CyberSentinel email address',
        intro:
          'Welcome to CyberSentinel. Complete your account registration by verifying this email address using the button below.',
        appUrl: safeAppUrl,
        ctaLabel: 'Confirm Email Address',
        ctaUrl: params.actionUrl,
        instructionsTitle: 'Activation Instructions',
        instructions,
        securityNotice:
          'If you did not create a CyberSentinel account, ignore this email. This verification link expires automatically and grants no access without your confirmation.',
      }),
      text: [
        'CyberSentinel — Account Verification',
        `Confirm your email address: ${params.actionUrl}`,
        '',
        'Activation Instructions:',
        ...instructions.map((s, i) => `${i + 1}. ${s}`),
      ].join('\n'),
    };
  }

  if (params.type === 'password-reset') {
    const instructions = [
      'Click "Set New Password" above to open the secure CyberSentinel recovery page.',
      'Choose a strong passphrase of at least 12 characters. All active sessions will be signed out globally after reset.',
      `Return to ${safeAppUrl}/login and sign in with your new passphrase.`,
    ];
    return {
      subject: 'Reset your CyberSentinel password',
      usesCidLogo: true,
      html: renderCyberSentinelEmailLayout({
        preheader: 'Instructions to reset your CyberSentinel workspace password.',
        badge: 'ACCOUNT RECOVERY',
        badgeTone: 'amber',
        heading: 'Reset your CyberSentinel password',
        intro:
          'We received a request to reset the password for your CyberSentinel account. Use the button below to choose a new passphrase.',
        appUrl: safeAppUrl,
        ctaLabel: 'Set New Password',
        ctaUrl: params.actionUrl,
        instructionsTitle: 'Password Recovery Instructions',
        instructions,
        securityNotice:
          'If you did not request a password reset, no changes have been made to your account. Never forward or share recovery links with anyone.',
      }),
      text: [
        'CyberSentinel — Password Recovery',
        `Set a new password: ${params.actionUrl}`,
        '',
        'Password Recovery Instructions:',
        ...instructions.map((s, i) => `${i + 1}. ${s}`),
      ].join('\n'),
    };
  }

  const instructions = [
    `Verify that you requested changing your sign-in email${params.currentEmail && params.newEmail ? ` from ${params.currentEmail} to ${params.newEmail}` : ''}.`,
    'Click "Confirm Email Update" above to apply the new authentication email to your account.',
    `Review your account security settings at ${safeAppUrl}/settings/security after signing back in.`,
  ];

  return {
    subject: 'Confirm your CyberSentinel email address update',
    usesCidLogo: true,
    html: renderCyberSentinelEmailLayout({
      preheader: 'Confirm updating your CyberSentinel authentication email address.',
      badge: 'ACCOUNT SECURITY UPDATE',
      badgeTone: 'teal',
      heading: 'Confirm your new email address',
      intro:
        params.currentEmail && params.newEmail
          ? `Confirm updating your CyberSentinel authentication email from ${params.currentEmail} to ${params.newEmail}.`
          : 'Confirm updating your CyberSentinel authentication email address using the button below.',
      appUrl: safeAppUrl,
      ctaLabel: 'Confirm Email Update',
      ctaUrl: params.actionUrl,
      instructionsTitle: 'Verification Instructions',
      instructions,
      securityNotice:
        'If you did not initiate this email change, ignore this link and review your account security settings immediately.',
    }),
    text: [
      'CyberSentinel — Email Address Update',
      `Confirm update: ${params.actionUrl}`,
      '',
      'Verification Instructions:',
      ...instructions.map((s, i) => `${i + 1}. ${s}`),
    ].join('\n'),
  };
}

/**
 * Builds the branded CyberSentinel Welcome Email sent to newly onboarded users
 * with logo, website links, and getting-started security instructions.
 */
export function buildWelcomeEmail(params: {
  fullName?: string;
  email: string;
  appUrl: string;
}): RenderedEmailContent {
  const safeAppUrl = sanitizeEmailHref(params.appUrl, SITE_CONFIG.url).replace(/\/+$/, '');
  const trimmedName = params.fullName?.trim();
  const greeting = trimmedName ? `Welcome to CyberSentinel, ${trimmedName}` : 'Welcome to CyberSentinel';

  const instructions = [
    `Run your first security check at ${safeAppUrl}/scan to inspect suspicious links, emails, SMS/WhatsApp texts, or APK files.`,
    `Verify suspected authority impersonation or digital arrest calls at ${safeAppUrl}/scan/digital-arrest and keep India Helpline 1930 (${safeAppUrl}/emergency) bookmarked.`,
    `Review your workspace privacy, local backup export, and account security controls anytime at ${safeAppUrl}/settings.`,
  ];

  const html = renderCyberSentinelEmailLayout({
    preheader: 'Your CyberSentinel workspace is ready. Start scanning suspicious links, emails, and scams.',
    badge: 'WELCOME TO CYBERSENTINEL',
    badgeTone: 'teal',
    heading: greeting,
    intro:
      'Your CyberSentinel account is active. You now have access to real-time phishing analysis, URL reputation checks, digital arrest verification, and privacy-first threat analytics.',
    appUrl: safeAppUrl,
    metadata: [
      { label: 'Workspace Account', value: params.email },
      { label: 'Platform URL', value: safeAppUrl },
      { label: 'Data Retention', value: 'Zero raw scan payload storage' },
    ],
    ctaLabel: 'Launch Security Workspace',
    ctaUrl: `${safeAppUrl}/dashboard`,
    instructionsTitle: 'Getting Started Instructions',
    instructions,
    secondaryNote: `Need help or want to report a scam campaign? Visit our Trust & Safety Desk at ${safeAppUrl}/contact.`,
    securityNotice:
      'CyberSentinel never asks for your password, OTP, Aadhaar, or bank PIN by email. Always verify links open on our official domain before signing in.',
  });

  const text = [
    `${SITE_CONFIG.name} — ${SITE_CONFIG.tagline}`,
    'WELCOME TO CYBERSENTINEL',
    '',
    `${greeting}!`,
    '',
    'Your CyberSentinel security workspace is active.',
    `Account: ${params.email}`,
    `Launch Workspace: ${safeAppUrl}/dashboard`,
    '',
    'Getting Started Instructions:',
    ...instructions.map((step, i) => `${i + 1}. ${step}`),
    '',
    `Support & Scam Reporting: ${safeAppUrl}/contact`,
    'Security Notice: CyberSentinel never asks for your password, OTP, or bank PIN by email.',
  ].join('\n');

  return {
    subject: 'Welcome to CyberSentinel — Your Security Workspace Is Ready',
    html,
    text,
    usesCidLogo: true,
  };
}

/**
 * Builds the security confirmation email sent after a user sets or updates their account password.
 */
export function buildPasswordUpdatedEmail(params: {
  fullName?: string;
  email: string;
  appUrl: string;
  updatedAtIso: string;
  isInitialSetup?: boolean;
}): RenderedEmailContent {
  const safeAppUrl = sanitizeEmailHref(params.appUrl, SITE_CONFIG.url).replace(/\/+$/, '');
  const trimmedName = params.fullName?.trim();
  const greeting = trimmedName ? `Hello ${trimmedName},` : 'Hello,';
  const actionLabel = params.isInitialSetup
    ? 'Account Password Configured'
    : 'Account Password Updated';

  const instructions = [
    'If you made this change, no further action is needed—you can sign in using your email and password or any linked provider.',
    `If you did NOT authorize this update, immediately reset your password at ${safeAppUrl}/forgot-password and revoke active sessions in Security Settings.`,
    `Review your connected sign-in providers and session controls anytime at ${safeAppUrl}/settings/security.`,
  ];

  const html = renderCyberSentinelEmailLayout({
    preheader: 'Security confirmation: Your CyberSentinel account password was updated.',
    badge: 'ACCOUNT SECURITY UPDATE',
    badgeTone: 'teal',
    heading: 'Your CyberSentinel password has been updated',
    intro: params.isInitialSetup
      ? 'This is a confirmation that an account password was configured for your CyberSentinel profile. You can now sign in with your email and password as well as your linked provider.'
      : 'This is a confirmation that the password for your CyberSentinel account was recently updated.',
    appUrl: safeAppUrl,
    metadata: [
      { label: 'Account Email', value: params.email },
      { label: 'Security Action', value: actionLabel },
      { label: 'Updated (UTC)', value: params.updatedAtIso },
    ],
    ctaLabel: 'Review Security Settings',
    ctaUrl: `${safeAppUrl}/settings/security`,
    instructionsTitle: 'Security Recommendations',
    instructions,
    secondaryNote: `If you notice any suspicious activity, contact our Trust & Safety Desk at ${safeAppUrl}/contact.`,
    securityNotice:
      'CyberSentinel will never ask for your password, OTP, or recovery codes by email or phone.',
  });

  const text = [
    `${SITE_CONFIG.name} — ${SITE_CONFIG.tagline}`,
    'ACCOUNT SECURITY UPDATE',
    '',
    greeting,
    '',
    params.isInitialSetup
      ? 'Your CyberSentinel account password has been configured.'
      : 'Your CyberSentinel account password has been updated.',
    `Account Email: ${params.email}`,
    `Security Action: ${actionLabel}`,
    `Updated (UTC): ${params.updatedAtIso}`,
    '',
    'Security Recommendations:',
    ...instructions.map((step, i) => `${i + 1}. ${step}`),
    '',
    `Security Settings: ${safeAppUrl}/settings/security`,
    'Security Notice: CyberSentinel will never ask for your password, OTP, or recovery codes by email or phone.',
  ].join('\n');

  return {
    subject: 'Your CyberSentinel password has been updated',
    html,
    text,
    usesCidLogo: true,
  };
}
