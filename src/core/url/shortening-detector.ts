import { URL_SHORTENER_DOMAINS } from '@/data/trusted-domains';

export function detectUrlShortener(
  registrableDomain: string | null,
  hostname: string,
): { isShortener: boolean; matchedDomain: string | null } {
  const candidate = (registrableDomain ?? hostname).toLowerCase();
  if (URL_SHORTENER_DOMAINS.has(candidate)) {
    return { isShortener: true, matchedDomain: candidate };
  }
  return { isShortener: false, matchedDomain: null };
}
