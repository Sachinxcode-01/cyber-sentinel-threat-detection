import { redactUrlQueryParams } from '@/core/security/redaction';
import type { QueryInspectionResult } from '@/core/url/types';
import { REDIRECT_QUERY_KEYS } from '@/data/trusted-domains';

const SENSITIVE_KEY_EXACT = new Set([
  'token',
  'auth',
  'auth_token',
  'access_token',
  'id_token',
  'refresh_token',
  'reset_token',
  'session',
  'sessionid',
  'sid',
  'otp',
  'pin',
  'cvv',
  'password',
  'pass',
  'pwd',
  'secret',
  'key',
  'api_key',
  'apikey',
  'code',
  'ssn',
  'aadhaar',
  'pan',
  'account',
  'acct',
  'upi',
  'card',
  'email',
  'phone',
  'mobile',
]);

export function inspectQueryParameters(searchParams: URLSearchParams): QueryInspectionResult {
  const redactedParams = redactUrlQueryParams(searchParams);
  const parameterNames: string[] = [];
  const sensitiveParamKeys: string[] = [];
  const redirectParamKeys: string[] = [];
  let totalParams = 0;

  for (const [key, value] of searchParams.entries()) {
    totalParams += 1;
    if (parameterNames.length < 30) {
      parameterNames.push(key.slice(0, 64));
    }

    const lowerKey = key.toLowerCase();
    const isSensitiveKey =
      SENSITIVE_KEY_EXACT.has(lowerKey) ||
      Array.from(SENSITIVE_KEY_EXACT).some((k) => lowerKey.includes(k)) ||
      value.length >= 24 ||
      /^[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]+/.test(value);

    if (isSensitiveKey && !sensitiveParamKeys.includes(key)) {
      sensitiveParamKeys.push(key.slice(0, 48));
    }

    const isRedirectKey =
      REDIRECT_QUERY_KEYS.has(lowerKey) ||
      ((value.toLowerCase().startsWith('http://') ||
        value.toLowerCase().startsWith('https://') ||
        value.toLowerCase().startsWith('//')) &&
        !redirectParamKeys.includes(key));

    if (isRedirectKey && !redirectParamKeys.includes(key)) {
      redirectParamKeys.push(key.slice(0, 48));
    }
  }

  return {
    parameterNames,
    redactedParams,
    hasSensitiveParams: sensitiveParamKeys.length > 0,
    sensitiveParamKeys,
    hasRedirectParams: redirectParamKeys.length > 0,
    redirectParamKeys,
    totalParams,
  };
}
