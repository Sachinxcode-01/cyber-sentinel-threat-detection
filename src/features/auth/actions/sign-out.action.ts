'use server';

import { headers } from 'next/headers';
import { validateServerActionOrigin } from '@/core/security/csrf';
import type { AuthActionResult } from '@/features/auth/types/auth.types';
import { createClient } from '@/lib/supabase/server';

export async function signOutAction(
  scope: 'local' | 'global' = 'local',
): Promise<AuthActionResult> {
  const reqHeaders = await headers();
  if (!validateServerActionOrigin(reqHeaders)) {
    return {
      ok: false,
      code: 'csrf_rejected',
      message: 'Cross-site request was rejected.',
    };
  }

  const supabase = await createClient();
  if (!supabase) {
    return { ok: true };
  }

  try {
    await supabase.auth.signOut({ scope });
    return { ok: true };
  } catch {
    return {
      ok: false,
      code: 'network_error',
      message: 'Unable to sign out right now. Please try again.',
    };
  }
}
