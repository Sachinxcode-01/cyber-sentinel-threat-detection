'use server';

import { startOAuthAction } from '@/features/auth/actions/oauth.action';
import type { AuthActionResult } from '@/features/auth/types/auth.types';

export async function startGoogleOAuthAction(input?: {
  next?: string;
}): Promise<AuthActionResult<{ url: string }>> {
  return startOAuthAction('google', input);
}
