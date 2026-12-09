import { existsSync } from 'node:fs';
import { join } from 'node:path';
import nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';
import type { Attachment } from 'nodemailer/lib/mailer';
import {
  CYBERSENTINEL_LOGO_CID,
  type RenderedEmailContent,
} from '@/services/email/email-templates';
import { loadSmtpConfig, type SmtpConfig } from '@/services/email/smtp.config';

export interface SendEmailInput {
  to: string;
  replyTo?: string;
  content: RenderedEmailContent;
}

export interface SendEmailResult {
  sent: boolean;
  skipped?: boolean;
  reason?: string;
  messageId?: string;
}

const LOGO_ASSET_RELATIVE_PATH = join('public', 'icons', 'icon-192x192.png');

export function resolveLogoAttachmentPath(cwd: string = process.cwd()): string | null {
  const fullPath = join(cwd, LOGO_ASSET_RELATIVE_PATH);
  return existsSync(fullPath) ? fullPath : null;
}

export function createSmtpTransporter(config: SmtpConfig): Transporter {
  return nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    auth: {
      user: config.user,
      pass: config.pass,
    },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });
}

function isAutomatedTestRuntime(envSource: Record<string, string | undefined> = process.env): boolean {
  return Boolean(envSource.VITEST) || envSource.NODE_ENV === 'test';
}

export function buildInlineLogoAttachments(
  usesCidLogo: boolean,
  cwd: string = process.cwd(),
): Attachment[] {
  if (!usesCidLogo) return [];
  const logoPath = resolveLogoAttachmentPath(cwd);
  if (!logoPath) return [];
  return [
    {
      filename: 'cybersentinel-logo.png',
      path: logoPath,
      cid: CYBERSENTINEL_LOGO_CID,
      contentDisposition: 'inline',
    },
  ];
}

/**
 * Verifies SMTP connectivity and credentials without sending a message.
 */
export async function verifySmtpConnection(
  envSource: Record<string, string | undefined> = process.env,
): Promise<{ ok: boolean; reason?: string }> {
  const config = loadSmtpConfig(envSource);
  if (!config) {
    return { ok: false, reason: 'smtp_not_configured' };
  }

  const transporter = createSmtpTransporter(config);
  try {
    await transporter.verify();
    return { ok: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'SMTP verification failed';
    return { ok: false, reason: message };
  } finally {
    transporter.close();
  }
}

/**
 * Sends a CyberSentinel transactional or support email via configured SMTP.
 * Skips live network delivery during automated test runs unless a custom transporter is provided.
 */
export async function sendCyberSentinelEmail(
  input: SendEmailInput,
  options?: {
    envSource?: Record<string, string | undefined>;
    transporter?: Transporter;
    allowInTest?: boolean;
  },
): Promise<SendEmailResult> {
  const envSource = options?.envSource ?? process.env;
  const config = loadSmtpConfig(envSource);

  if (!config) {
    return { sent: false, skipped: true, reason: 'smtp_not_configured' };
  }

  if (!options?.transporter && !options?.allowInTest && isAutomatedTestRuntime(envSource)) {
    return { sent: false, skipped: true, reason: 'skipped_in_test_runtime' };
  }

  const transporter = options?.transporter ?? createSmtpTransporter(config);
  const ownsTransporter = !options?.transporter;

  try {
    const info = await transporter.sendMail({
      from: config.from,
      to: input.to,
      replyTo: input.replyTo,
      subject: input.content.subject,
      text: input.content.text,
      html: input.content.html,
      attachments: buildInlineLogoAttachments(input.content.usesCidLogo),
    });

    return {
      sent: true,
      messageId: info.messageId,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'SMTP send failed';
    return {
      sent: false,
      reason: message,
    };
  } finally {
    if (ownsTransporter) {
      transporter.close();
    }
  }
}
