import type { SupabaseClient, User } from '@supabase/supabase-js';
import { buildWelcomeEmail } from '@/services/email/email-templates';
import { sendCyberSentinelEmail } from '@/services/email/mailer.service';
import { loadSmtpConfig, resolveAppWebsiteUrl } from '@/services/email/smtp.config';

const NEW_USER_WINDOW_MS = 10 * 60 * 1000;

function extractName(user: User): string | undefined {
  const fullName = user.user_metadata?.full_name;
  if (typeof fullName === 'string' && fullName.trim()) {
    return fullName.trim().slice(0, 120);
  }
  const name = user.user_metadata?.name;
  if (typeof name === 'string' && name.trim()) {
    return name.trim().slice(0, 120);
  }
  return undefined;
}

/**
 * Determines whether a verified user is completing initial onboarding and has not
 * yet been sent a welcome email.
 */
export function isFirstTimeOnboardingUser(
  user: Pick<User, 'email' | 'created_at' | 'last_sign_in_at' | 'user_metadata'>,
  isExplicitSignup = false,
  nowMs: number = Date.now(),
): boolean {
  if (!user.email) return false;
  if (user.user_metadata?.welcome_email_sent === true) return false;
  if (isExplicitSignup) return true;

  if (!user.created_at) return false;
  const createdMs = Date.parse(user.created_at);
  if (!Number.isFinite(createdMs)) return false;

  if (user.last_sign_in_at) {
    const lastSignInMs = Date.parse(user.last_sign_in_at);
    if (Number.isFinite(lastSignInMs) && Math.abs(lastSignInMs - createdMs) <= 2 * 60 * 1000) {
      return nowMs - createdMs <= NEW_USER_WINDOW_MS;
    }
    return false;
  }

  return nowMs - createdMs <= NEW_USER_WINDOW_MS;
}

/**
 * Sends a branded CyberSentinel Welcome Email once for newly registered/confirmed users.
 * Non-blocking: never fails authentication if SMTP is unconfigured or unreachable.
 */
export async function sendWelcomeEmailIfEligible(
  supabase: SupabaseClient,
  user: User,
  options?: { isExplicitSignup?: boolean; appUrl?: string },
): Promise<boolean> {
  if (!isFirstTimeOnboardingUser(user, options?.isExplicitSignup ?? false) || !user.email) {
    return false;
  }

  const smtpConfig = loadSmtpConfig();
  if (!smtpConfig) {
    return false;
  }

  try {
    const appUrl = options?.appUrl ?? resolveAppWebsiteUrl();
    const content = buildWelcomeEmail({
      fullName: extractName(user),
      email: user.email,
      appUrl,
    });

    const result = await sendCyberSentinelEmail({
      to: user.email,
      replyTo: smtpConfig.supportInbox,
      content,
    });

    if (result.sent && typeof supabase.auth?.updateUser === 'function') {
      await supabase.auth.updateUser({
        data: { welcome_email_sent: true },
      });
    }

    return result.sent;
  } catch {
    return false;
  }
}
