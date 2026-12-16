import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import type { Transporter } from 'nodemailer';
import {
  buildContactConfirmationEmail,
  buildContactDeskAlertEmail,
  buildPasswordUpdatedEmail,
  buildTransactionalEmail,
  buildWelcomeEmail,
  CYBERSENTINEL_LOGO_CID,
} from '@/services/email/email-templates';
import { isFirstTimeOnboardingUser } from '@/features/auth/services/welcome-email.server';
import {
  buildInlineLogoAttachments,
  sendCyberSentinelEmail,
} from '@/services/email/mailer.service';
import { loadSmtpConfig } from '@/services/email/smtp.config';

describe('SMTP configuration & CyberSentinel branded emails', () => {
  it('loads SMTP config, normalizes space-separated app passwords, and resolves app website URL', () => {
    const config = loadSmtpConfig({
      SMTP_USER: 'sender@example.com',
      SMTP_PASS: 'abcd efgh ijkl mnop',
      NEXT_PUBLIC_APP_URL: 'https://app.cybersentinel.example/dashboard',
    });

    expect(config).toEqual({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      user: 'sender@example.com',
      pass: 'abcdefghijklmnop',
      from: 'CyberSentinel <sender@example.com>',
      supportInbox: 'sender@example.com',
      appUrl: 'https://app.cybersentinel.example',
    });

    expect(
      loadSmtpConfig({
        SMTP_USER: 'sender@example.com',
        SMTP_PASS: 'abcd efgh ijkl mnop',
        VERCEL_PROJECT_PRODUCTION_URL: 'cyber-sentinel-threat-detection.vercel.app',
      })?.appUrl,
    ).toBe('https://cyber-sentinel-threat-detection.vercel.app');

    expect(
      loadSmtpConfig({
        SMTP_USER: 'sender@example.com',
        SMTP_PASS: 'YOUR_APP_PASSWORD',
      }),
    ).toBeNull();
  });

  it('renders category-specific instructions, logo, website links, and escapes HTML in contact confirmation emails', () => {
    const scamEmail = buildContactConfirmationEmail({
      referenceId: 'CS-1A2B3C',
      submission: {
        name: 'Aarav <script>alert(1)</script>',
        email: 'aarav@example.com',
        category: 'scam-report',
        subject: 'Fake KYC SMS <b>alert</b>',
        message: 'Received a suspicious bank SMS demanding OTP verification.',
        consent: true,
      },
      appUrl: 'https://cybersentinel.in',
      receivedAtIso: '2026-12-09T13:45:00.000Z',
    });

    expect(scamEmail.subject).toContain('CS-1A2B3C');
    expect(scamEmail.html).toContain(`cid:${CYBERSENTINEL_LOGO_CID}`);
    expect(scamEmail.html).toContain('https://cybersentinel.in/scan');
    expect(scamEmail.html).toContain('https://cybersentinel.in/emergency');
    expect(scamEmail.html).toContain('1930');
    expect(scamEmail.html).not.toContain('<script>alert(1)</script>');
    expect(scamEmail.html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');

    const falsePositiveEmail = buildContactConfirmationEmail({
      referenceId: 'CS-9F8E7D',
      submission: {
        name: 'Meera',
        email: 'meera@example.com',
        category: 'false-positive',
        subject: 'Domain review request',
        message: 'Our official university portal was flagged as suspicious.',
        consent: true,
      },
      appUrl: 'https://cybersentinel.in',
      receivedAtIso: '2026-12-09T13:45:00.000Z',
    });

    expect(falsePositiveEmail.html).toContain('DETECTION REVIEW TICKET');
    expect(falsePositiveEmail.html).toContain('threat-intelligence reviewers');
  });

  it('escapes user message payloads in internal desk alert emails', () => {
    const alertEmail = buildContactDeskAlertEmail({
      referenceId: 'CS-445566',
      submission: {
        name: 'Reporter',
        email: 'reporter@example.com',
        category: 'privacy-request',
        subject: 'Data inquiry',
        message: '<img src=x onerror=alert(1)> Please confirm retention policy.',
        consent: true,
      },
      appUrl: 'http://localhost:3000',
      receivedAtIso: '2026-12-09T13:45:00.000Z',
    });

    expect(alertEmail.html).not.toContain('<img src=x');
    expect(alertEmail.html).toContain('&lt;img src=x onerror=alert(1)&gt;');
    expect(alertEmail.html).toContain('http://localhost:3000/contact');
    expect(alertEmail.text).toContain('CS-445566');
  });

  it('sanitizes dangerous CTA schemes and tailors instructions for auth transactional emails', () => {
    const resetEmail = buildTransactionalEmail({
      type: 'password-reset',
      actionUrl: 'javascript:alert(1)',
      appUrl: 'https://cybersentinel.in',
    });

    expect(resetEmail.html).not.toContain('javascript:alert(1)');
    expect(resetEmail.html).toContain('Password Recovery Instructions');
    expect(resetEmail.html).toContain('at least 12 characters');

    const changeEmail = buildTransactionalEmail({
      type: 'email-change',
      actionUrl: 'https://cybersentinel.in/auth/confirm?token_hash=abc&type=email_change',
      appUrl: 'https://cybersentinel.in',
      currentEmail: 'old@example.com',
      newEmail: 'new@example.com',
    });

    expect(changeEmail.html).toContain('old@example.com');
    expect(changeEmail.html).toContain('new@example.com');
    expect(changeEmail.html).toContain('Verification Instructions');
  });

  it('attaches the CyberSentinel PNG logo inline and sends via mocked transporter', async () => {
    const attachments = buildInlineLogoAttachments(true);
    expect(attachments).toHaveLength(1);
    expect(attachments[0]?.cid).toBe(CYBERSENTINEL_LOGO_CID);

    const sendMail = vi.fn().mockResolvedValue({ messageId: '<msg-123@cybersentinel>' });
    const mockTransporter = { sendMail } as unknown as Transporter;

    const content = buildTransactionalEmail({
      type: 'signup-confirm',
      actionUrl: 'https://cybersentinel.in/auth/confirm?token_hash=xyz&type=signup',
      appUrl: 'https://cybersentinel.in',
    });

    const result = await sendCyberSentinelEmail(
      {
        to: 'user@example.com',
        replyTo: 'support@cybersentinel.in',
        content,
      },
      {
        envSource: {
          SMTP_USER: 'sender@example.com',
          SMTP_PASS: 'abcd efgh ijkl mnop',
          NEXT_PUBLIC_APP_URL: 'https://cybersentinel.in',
        },
        transporter: mockTransporter,
      },
    );

    expect(result).toEqual({ sent: true, messageId: '<msg-123@cybersentinel>' });
    expect(sendMail).toHaveBeenCalledTimes(1);
    const callArg = sendMail.mock.calls[0]?.[0];
    expect(callArg.to).toBe('user@example.com');
    expect(callArg.attachments).toHaveLength(1);
  });

  it('skips live SMTP network delivery in automated test runtime when no transporter is injected', async () => {
    const content = buildTransactionalEmail({
      type: 'signup-confirm',
      actionUrl: 'https://cybersentinel.in/auth/confirm?token_hash=xyz&type=signup',
      appUrl: 'https://cybersentinel.in',
    });

    const result = await sendCyberSentinelEmail(
      { to: 'user@example.com', content },
      {
        envSource: {
          VITEST: 'true',
          SMTP_USER: 'sender@example.com',
          SMTP_PASS: 'abcd efgh ijkl mnop',
        },
      },
    );

    expect(result).toEqual({
      sent: false,
      skipped: true,
      reason: 'skipped_in_test_runtime',
    });
  });

  it('builds a branded welcome email with logo, website links, getting-started instructions, and first-time eligibility checks', () => {
    const welcome = buildWelcomeEmail({
      fullName: 'Sachin <script>alert(1)</script>',
      email: 'sachin@example.com',
      appUrl: 'https://cybersentinel.in',
    });

    expect(welcome.subject).toContain('Welcome to CyberSentinel');
    expect(welcome.html).toContain(`cid:${CYBERSENTINEL_LOGO_CID}`);
    expect(welcome.html).toContain('https://cybersentinel.in/dashboard');
    expect(welcome.html).toContain('https://cybersentinel.in/scan');
    expect(welcome.html).toContain('Getting Started Instructions');
    expect(welcome.html).not.toContain('<script>alert(1)</script>');
    expect(welcome.html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');

    const nowMs = Date.parse('2026-12-09T14:00:00.000Z');
    expect(
      isFirstTimeOnboardingUser(
        {
          email: 'new@example.com',
          created_at: '2026-12-09T13:58:00.000Z',
          last_sign_in_at: '2026-12-09T13:58:05.000Z',
          user_metadata: {},
        },
        false,
        nowMs,
      ),
    ).toBe(true);

    expect(
      isFirstTimeOnboardingUser(
        {
          email: 'returning@example.com',
          created_at: '2026-11-01T10:00:00.000Z',
          last_sign_in_at: '2026-12-09T13:59:00.000Z',
          user_metadata: {},
        },
        false,
        nowMs,
      ),
    ).toBe(false);

    expect(
      isFirstTimeOnboardingUser(
        {
          email: 'already-welcomed@example.com',
          created_at: '2026-12-09T13:59:00.000Z',
          last_sign_in_at: '2026-12-09T13:59:00.000Z',
          user_metadata: { welcome_email_sent: true },
        },
        true,
        nowMs,
      ),
    ).toBe(false);
  });

  it('provides branded CyberSentinel HTML templates for all Supabase auth and security notification emails', () => {
    const expectedTemplates: Array<{ file: string; markers: string[] }> = [
      {
        file: 'confirm-signup.html',
        markers: [
          '{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/dashboard',
          '{{ .SiteURL }}/login',
        ],
      },
      {
        file: 'reset-password.html',
        markers: [
          '{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/reset-password',
          '{{ .SiteURL }}/login',
          '{{ .SiteURL }}/forgot-password',
        ],
      },
      {
        file: 'change-email.html',
        markers: [
          '{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email_change&next=/settings/account',
          '{{ .NewEmail }}',
          '{{ .SiteURL }}/settings/security',
        ],
      },
      {
        file: 'invite.html',
        markers: [
          '{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=invite&next=/dashboard',
          '{{ .SiteURL }}/settings/security',
        ],
      },
      {
        file: 'magic-link.html',
        markers: [
          '{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=magiclink&next=/dashboard',
          '{{ .Token }}',
        ],
      },
      {
        file: 'reauthentication.html',
        markers: ['{{ .Token }}', '{{ .SiteURL }}/settings/security'],
      },
      { file: 'password-changed-notification.html', markers: ['{{ .SiteURL }}/forgot-password'] },
      { file: 'email-changed-notification.html', markers: ['{{ .OldEmail }}'] },
      { file: 'phone-changed-notification.html', markers: ['{{ .Phone }}'] },
      { file: 'identity-linked-notification.html', markers: ['{{ .Provider }}'] },
      { file: 'identity-unlinked-notification.html', markers: ['{{ .Provider }}'] },
      { file: 'mfa-factor-enrolled-notification.html', markers: ['{{ .FactorType }}'] },
      { file: 'mfa-factor-unenrolled-notification.html', markers: ['{{ .FactorType }}'] },
    ];

    for (const { file, markers } of expectedTemplates) {
      const html = readFileSync(join(process.cwd(), 'supabase', 'templates', file), 'utf8');
      expect(html).toContain('{{ .SiteURL }}/icons/icon-192x192.png');
      expect(html).toContain('{{ .SiteURL }}/dashboard');
      expect(html).toContain('Security Notice:');
      for (const marker of markers) {
        expect(html).toContain(marker);
      }
    }

    const toml = readFileSync(join(process.cwd(), 'supabase', 'config.toml'), 'utf8');
    const sectionPaths = [...toml.matchAll(/^\[(auth\.email\.(?:template|notification)\.[a-z_]+)\][\s\S]*?^content_path\s*=\s*"([^"]+)"/gm)]
      .map((m) => ({ section: m[1] ?? '', relPath: m[2] ?? '' }));
    expect(sectionPaths).toHaveLength(13);
    for (const { section, relPath } of sectionPaths) {
      const isNotification = section.startsWith('auth.email.notification.');
      expect(relPath.startsWith(isNotification ? './templates/' : './supabase/templates/')).toBe(true);
      const baseDir = isNotification ? join(process.cwd(), 'supabase') : process.cwd();
      expect(existsSync(join(baseDir, relPath))).toBe(true);
    }
  });

  it('builds branded password-updated confirmation emails with escaped user names and security links', () => {
    const updated = buildPasswordUpdatedEmail({
      fullName: 'Aarav <img src=x onerror=alert(1)>',
      email: 'aarav@example.com',
      appUrl: 'https://cybersentinel.in',
      updatedAtIso: '2026-12-16T16:50:00.000Z',
      isInitialSetup: false,
    });

    expect(updated.subject).toBe('Your CyberSentinel password has been updated');
    expect(updated.usesCidLogo).toBe(true);
    expect(updated.html).toContain(`cid:${CYBERSENTINEL_LOGO_CID}`);
    expect(updated.html).toContain('Account Password Updated');
    expect(updated.html).toContain('https://cybersentinel.in/settings/security');
    expect(updated.html).toContain('https://cybersentinel.in/forgot-password');
    expect(updated.html).toContain('aarav@example.com');
    expect(updated.text).toContain('Aarav');

    const initialSetup = buildPasswordUpdatedEmail({
      email: 'oauth@example.com',
      appUrl: 'https://cybersentinel.in',
      updatedAtIso: '2026-12-16T16:55:00.000Z',
      isInitialSetup: true,
    });
    expect(initialSetup.html).toContain('Account Password Configured');
    expect(initialSetup.text).toContain('Account Password Configured');
  });
});
