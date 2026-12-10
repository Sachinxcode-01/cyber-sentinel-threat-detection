'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { FileReputationResult } from '@/core/application/types';
import { normalizeSha256 } from '@/core/crypto/file-hash';

export function useFileReputation() {
  const [isChecking, setIsChecking] = useState(false);
  const [reputation, setReputation] = useState<FileReputationResult | null>(null);
  const [declined, setDeclined] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const lookupHash = useCallback(
    async (rawSha256: string, consent: boolean): Promise<FileReputationResult | null> => {
      const sha256 = normalizeSha256(rawSha256);
      if (!sha256) {
        setErrorMessage('Enter a valid 64-character hexadecimal SHA-256 hash.');
        return null;
      }

      if (!consent) {
        setErrorMessage('Explicit consent is required before sending the SHA-256 hash.');
        return null;
      }

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setIsChecking(true);
      setDeclined(false);
      setErrorMessage(null);

      try {
        const res = await fetch('/api/reputation/file', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sha256,
            provider: 'virustotal',
            consent: true,
          }),
          signal: controller.signal,
        });

        const json = (await res.json()) as {
          success: boolean;
          data?: FileReputationResult;
          error?: { message?: string };
        };

        if (!res.ok || !json.success || !json.data) {
          const msg = json.error?.message ?? 'File reputation lookup failed.';
          setErrorMessage(msg);
          const fallback: FileReputationResult = {
            providerId: 'virustotal',
            providerName: 'VirusTotal File Hash Intelligence',
            status: res.status === 429 ? 'rate-limited' : 'error',
            sha256,
            statusDetail: msg,
            limitations: ['External file reputation lookup did not complete; local assessment remains valid.'],
          };
          setReputation(fallback);
          return fallback;
        }

        setReputation(json.data);
        return json.data;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return null;
        }
        const msg = 'Unable to reach file reputation service. Local assessment remains available.';
        setErrorMessage(msg);
        const fallback: FileReputationResult = {
          providerId: 'virustotal',
          providerName: 'VirusTotal File Hash Intelligence',
          status: 'unavailable',
          sha256,
          statusDetail: msg,
          limitations: [msg],
        };
        setReputation(fallback);
        return fallback;
      } finally {
        setIsChecking(false);
      }
    },
    [],
  );

  const skipReputation = useCallback((sha256?: string | null) => {
    abortRef.current?.abort();
    setIsChecking(false);
    setDeclined(true);
    setErrorMessage(null);
    if (sha256) {
      setReputation({
        providerId: 'virustotal',
        providerName: 'VirusTotal File Hash Intelligence',
        status: 'not-checked',
        sha256,
        statusDetail: 'External hash reputation check skipped by user.',
        limitations: [
          'External SHA-256 reputation check was skipped. Local static indicators remain available.',
        ],
      });
    }
  }, []);

  const resetReputation = useCallback(() => {
    abortRef.current?.abort();
    setIsChecking(false);
    setDeclined(false);
    setErrorMessage(null);
    setReputation(null);
  }, []);

  return {
    isChecking,
    reputation,
    declined,
    errorMessage,
    lookupHash,
    skipReputation,
    resetReputation,
  };
}
