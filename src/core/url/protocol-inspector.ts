import { isDangerousUrlScheme } from '@/core/security/safe-url';
import type { ProtocolInspectionResult } from '@/core/url/types';

const STANDARD_WEB_PORTS = new Set(['80', '443', '']);

export function inspectProtocolAndAuth(
  rawUrl: string,
  parsed: URL | null,
): ProtocolInspectionResult {
  const warnings: string[] = [];

  if (isDangerousUrlScheme(rawUrl)) {
    const scheme = rawUrl.trim().split(':')[0]?.toLowerCase() ?? 'unknown';
    warnings.push(`Executable or inline data scheme (${scheme}:)`);
    return {
      protocol: `${scheme}:`,
      isSupportedWebScheme: false,
      isDangerousScheme: true,
      isUnencryptedHttp: false,
      port: null,
      isUnusualPort: false,
      hasEmbeddedCredentials: false,
      warnings,
    };
  }

  if (!parsed) {
    return {
      protocol: 'unknown',
      isSupportedWebScheme: false,
      isDangerousScheme: false,
      isUnencryptedHttp: false,
      port: null,
      isUnusualPort: false,
      hasEmbeddedCredentials: false,
      warnings: ['Unparseable protocol or URL structure'],
    };
  }

  const protocol = parsed.protocol.toLowerCase();
  const isSupportedWebScheme = protocol === 'https:' || protocol === 'http:';
  const isUnencryptedHttp = protocol === 'http:';
  const port = parsed.port || null;
  const isUnusualPort = Boolean(port && !STANDARD_WEB_PORTS.has(port));
  const hasEmbeddedCredentials = Boolean(parsed.username || parsed.password);

  if (!isSupportedWebScheme) {
    warnings.push(`Unsupported non-HTTP(S) scheme (${protocol})`);
  }
  if (hasEmbeddedCredentials) {
    warnings.push('Embedded username/password authority (@) in URL');
  }
  if (isUnusualPort && port) {
    warnings.push(`Non-standard network port (:${port})`);
  }

  return {
    protocol,
    isSupportedWebScheme,
    isDangerousScheme: false,
    isUnencryptedHttp,
    port,
    isUnusualPort,
    hasEmbeddedCredentials,
    warnings,
  };
}
