import {
  AUTH_PROCESSING_ROUTES,
  GUEST_AUTH_ROUTES,
  PROTECTED_ROUTES,
  PUBLIC_ROUTES,
  type RouteAccessClass,
} from '@/config/routes.config';

function normalizePathname(pathname: string): string {
  if (!pathname || pathname === '/') return '/';
  return pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
}

function matchesRoutePrefix(pathname: string, route: string): boolean {
  if (route === '/') return pathname === '/';
  return pathname === route || pathname.startsWith(`${route}/`);
}

export function isProtectedRoute(pathname: string): boolean {
  const normalized = normalizePathname(pathname);
  return PROTECTED_ROUTES.some((route) => matchesRoutePrefix(normalized, route));
}

export function isGuestAuthRoute(pathname: string): boolean {
  const normalized = normalizePathname(pathname);
  return GUEST_AUTH_ROUTES.some((route) => matchesRoutePrefix(normalized, route));
}

export function isAuthProcessingRoute(pathname: string): boolean {
  const normalized = normalizePathname(pathname);
  return AUTH_PROCESSING_ROUTES.some((route) => matchesRoutePrefix(normalized, route));
}

export function isPublicRoute(pathname: string): boolean {
  const normalized = normalizePathname(pathname);
  return PUBLIC_ROUTES.some((route) => matchesRoutePrefix(normalized, route));
}

export function classifyRoute(pathname: string): RouteAccessClass {
  if (isProtectedRoute(pathname)) return 'protected';
  if (isAuthProcessingRoute(pathname)) return 'auth_processing';
  if (isGuestAuthRoute(pathname)) return 'guest_auth';
  return 'public';
}

/**
 * Determines whether authenticated visitors should be redirected away from a guest auth page.
 * Recovery and email verification pages retain exceptions so users can complete verification or resets.
 */
export function shouldRedirectAuthenticatedFromAuthRoute(pathname: string): boolean {
  const normalized = normalizePathname(pathname);
  return (
    normalized === '/login' ||
    normalized === '/register' ||
    normalized === '/auth/login'
  );
}
