export type RouteAccessClass = 'public' | 'guest_auth' | 'auth_processing' | 'protected';

export const PUBLIC_ROUTES = [
  '/',
  '/dashboard',
  '/scan',
  '/scan/phishing',
  '/scan/url',
  '/scan/digital-arrest',
  '/scan/application',
  '/scan/email',
  '/scan/sms',
  '/scan/whatsapp',
  '/intelligence',
  '/analytics',
  '/awareness',
  '/emergency',
  '/assistant',
  '/legal',
  '/privacy',
  '/terms',
  '/contact',
  '/about',
  '/thank-you',
] as const;

export const GUEST_AUTH_ROUTES = [
  '/login',
  '/register',
  '/forgot-password',
  '/verify-email',
  '/auth/login',
] as const;

export const AUTH_PROCESSING_ROUTES = [
  '/auth/callback',
  '/auth/confirm',
  '/reset-password',
  '/auth-error',
  '/auth/error',
] as const;

export const PROTECTED_ROUTES = [
  '/profile',
  '/history',
  '/settings',
  '/settings/account',
  '/settings/security',
  '/settings/privacy',
  '/settings/preferences',
] as const;

export const AUTH_LOOP_DISALLOWED_TARGETS = [
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/verify-email',
  '/auth-error',
  '/auth/login',
  '/auth/error',
  '/auth/callback',
  '/auth/confirm',
] as const;
