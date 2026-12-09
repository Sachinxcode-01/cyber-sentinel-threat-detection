import {
  isSensitiveQueryKey,
  looksSecretQueryValue,
  redactUrlQueryParams,
} from '@/core/security/redaction';
import type { QueryInspectionResult } from '@/core/url/types';
import { REDIRECT_QUERY_KEYS } from '@/data/trusted-domains';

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
    const isSensitiveKey = isSensitiveQueryKey(key) || looksSecretQueryValue(value);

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
