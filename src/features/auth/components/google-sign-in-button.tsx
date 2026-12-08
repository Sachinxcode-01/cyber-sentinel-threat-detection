'use client';

import {
  OAuthSignInButton,
  type OAuthSignInButtonProps,
} from '@/features/auth/components/oauth-sign-in-button';

export function GoogleSignInButton(props: Omit<OAuthSignInButtonProps, 'provider'>) {
  return <OAuthSignInButton provider="google" {...props} />;
}
