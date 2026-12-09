'use client';

import { useEffect, useRef } from 'react';
import { buildPersistScanPayload } from '@/lib/supabase/history-schema';
import { useSupabaseAuth } from '@/providers/SupabaseAuthProvider';
import { useComplianceStore } from '@/stores/compliance-store';
import { useSessionScanStore } from '@/stores/session-scan.store';

/**
 * Syncs sanitized scan summaries to Supabase ONLY when a user is signed in
 * AND has explicitly opted in (`cloudHistorySyncConsent === true`).
 * Performs zero network activity in Public Guest Mode or without explicit consent.
 */
export function CloudHistorySync() {
  const { user, isLoading } = useSupabaseAuth();
  const scans = useSessionScanStore((s) => s.scans);
  const hydrated = useComplianceStore((s) => s.hydrated);
  const hydrate = useComplianceStore((s) => s.hydrate);
  const cloudHistorySyncConsent = useComplianceStore((s) => s.cloudHistorySyncConsent);
  const syncedFingerprintsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (!user) {
      syncedFingerprintsRef.current.clear();
      return;
    }
    if (isLoading || !hydrated || !cloudHistorySyncConsent || scans.length === 0) return;

    for (const entry of scans) {
      const r = entry.result;
      const fingerprint = `${user.id}:${r.scanId}:${r.riskScore}:${r.findings.length}`;
      if (syncedFingerprintsRef.current.has(fingerprint)) continue;
      syncedFingerprintsRef.current.add(fingerprint);

      const payload = buildPersistScanPayload(r);
      void fetch('/api/history', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }).catch(() => {
        syncedFingerprintsRef.current.delete(fingerprint);
      });
    }
  }, [user, isLoading, hydrated, cloudHistorySyncConsent, scans]);

  return null;
}
