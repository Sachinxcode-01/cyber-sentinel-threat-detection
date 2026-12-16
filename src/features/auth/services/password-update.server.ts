import type { SupabaseClient, User } from '@supabase/supabase-js';
import { createAdminClient } from '@/lib/supabase/admin.server';
import { buildPasswordUpdatedEmail } from '@/services/email/email-templates';
import { sendCyberSentinelEmail } from '@/services/email/mailer.service';
import { loadSmtpConfig, resolveAppWebsiteUrl } from '@/services/email/smtp.config';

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
 * Persists `has_password: true` and `password_updated_at` in Supabase Auth metadata so
 * OAuth-first accounts reliably reflect password configuration across server and client checks.
 */
export async function markPasswordConfiguredOnUser(
  supabase: SupabaseClient,
  user: User,
  updatedAtIso: string,
): Promise<void> {
  const adminClient = createAdminClient();
  if (adminClient) {
    try {
      const { error } = await adminClient.auth.admin.updateUserById(user.id, {
        app_metadata: {
          ...(user.app_metadata ?? {}),
          has_password: true,
          password_updated_at: updatedAtIso,
        },
      });
      if (!error) return;
    } catch {
      // Fall back to user_metadata update below if admin update fails.
    }
  }

  try {
    if (typeof supabase.auth?.updateUser === 'function') {
      await supabase.auth.updateUser({
        data: {
          has_password: true,
          password_updated_at: updatedAtIso,
        },
      });
    }
  } catch {
    // Non-blocking fallback: encrypted_password is already saved in auth.users.
  }
}

/**
 * Sends a CyberSentinel security confirmation email after a password is set or updated.
 * Non-blocking: never fails the password mutation if SMTP is unconfigured or unreachable.
 */
export async function sendPasswordUpdatedNotification(params: {
  user: User;
  appUrl?: string;
  updatedAtIso: string;
  isInitialSetup?: boolean;
}): Promise<boolean> {
  const email = params.user.email?.trim();
  if (!email) return false;

  const smtpConfig = loadSmtpConfig();
  if (!smtpConfig) return false;

  try {
    const appUrl = params.appUrl ?? resolveAppWebsiteUrl();
    const content = buildPasswordUpdatedEmail({
      fullName: extractName(params.user),
      email,
      appUrl,
      updatedAtIso: params.updatedAtIso,
      isInitialSetup: params.isInitialSetup,
    });

    const result = await sendCyberSentinelEmail({
      to: email,
      replyTo: smtpConfig.supportInbox,
      content,
    });

    return result.sent;
  } catch {
    return false;
  }
}
