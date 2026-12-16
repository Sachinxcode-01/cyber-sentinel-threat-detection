'use server';

import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { getCurrentUser } from '@/core/auth/get-current-user';
import { validateServerActionOrigin } from '@/core/security/csrf';
import { getRateLimitClientKey } from '@/core/security/origin-validation';
import { accountMutationRateLimiter } from '@/core/security/rate-limit';
import type { StyleId } from 'inkfolk';
import type { AuthActionResult } from '@/features/auth/types/auth.types';
import type { AvatarGenderPreference } from '@/features/profile/lib/avatar';
import { updateProfileSchema } from '@/features/profile/schemas/profile.schema';
import { createClient } from '@/lib/supabase/server';

export async function updateProfileAction(input: {
  fullName: string;
  avatarStyle?: StyleId;
  avatarGender?: AvatarGenderPreference;
}): Promise<
  AuthActionResult<{
    fullName: string;
    avatarStyle?: StyleId;
    avatarGender?: AvatarGenderPreference;
  }>
> {
  const reqHeaders = await headers();
  if (!validateServerActionOrigin(reqHeaders)) {
    return {
      ok: false,
      code: 'csrf_rejected',
      message: 'Cross-site request was rejected.',
    };
  }

  const rate = accountMutationRateLimiter.check(getRateLimitClientKey(reqHeaders));
  if (!rate.allowed) {
    return {
      ok: false,
      code: 'rate_limited',
      message: 'Too many profile updates. Please wait a moment and try again.',
    };
  }

  const parsed = updateProfileSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      code: 'validation_error',
      message: parsed.error.issues[0]?.message ?? 'Enter a valid display name.',
      fieldErrors: {
        fullName: parsed.error.issues[0]?.message ?? 'Enter a valid display name.',
      },
    };
  }

  const user = await getCurrentUser();
  const supabase = await createClient();
  if (!user || !supabase) {
    return {
      ok: false,
      code: 'unknown_auth_error',
      message: 'Your session is no longer active. Please sign in again.',
    };
  }

  try {
    const metadataUpdate: Record<string, string> = {
      full_name: parsed.data.fullName,
    };
    if (parsed.data.avatarStyle) {
      metadataUpdate.avatar_style = parsed.data.avatarStyle;
    }
    if (parsed.data.avatarGender) {
      metadataUpdate.avatar_gender = parsed.data.avatarGender;
    }

    // Update auth user metadata so header display name and avatar preference stay synchronized.
    const { error: authErr } = await supabase.auth.updateUser({
      data: metadataUpdate,
    });

    if (authErr) {
      return {
        ok: false,
        code: 'network_error',
        message: 'Unable to update your profile right now. Please try again.',
      };
    }

    // Best-effort upsert to public.profiles scoped strictly to verified user.id.
    const { error: dbErr } = await supabase
      .from('profiles')
      .upsert(
        {
          id: user.id,
          full_name: parsed.data.fullName,
        },
        { onConflict: 'id' },
      );

    const isMissingTableError =
      dbErr?.code === '42P01' || dbErr?.code === 'PGRST205';

    if (dbErr && !isMissingTableError) {
      return {
        ok: false,
        code: 'network_error',
        message: 'Unable to save profile changes to the database.',
      };
    }

    revalidatePath('/profile');
    revalidatePath('/settings/account');
    return {
      ok: true,
      data: {
        fullName: parsed.data.fullName,
        ...(parsed.data.avatarStyle ? { avatarStyle: parsed.data.avatarStyle } : {}),
        ...(parsed.data.avatarGender ? { avatarGender: parsed.data.avatarGender } : {}),
      },
    };
  } catch {
    return {
      ok: false,
      code: 'network_error',
      message: 'Unable to update your profile right now.',
    };
  }
}
