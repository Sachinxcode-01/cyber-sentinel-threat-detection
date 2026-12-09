'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Activity, Check, RefreshCw, Search, ShieldAlert } from 'lucide-react';
import { RiskBadge } from '@/components/risk/risk-badge';
import { redactSensitiveText } from '@/core/security/redaction';
import { defangPreviewText } from '@/core/security/safe-url';
import type {
  LiveTelemetryFeedResponse,
  TelemetryIocItem,
} from '@/services/telemetry/live-feed.service';
import { useSessionScanStore } from '@/stores/session-scan.store';
import { useWorkspaceStore } from '@/stores/workspace-store';

interface LiveTelemetryFeedProps {
  onTelemetryLoaded?: (status: 'live' | 'curated-fallback', count: number) => void;
}

export function LiveTelemetryFeed({ onTelemetryLoaded }: LiveTelemetryFeedProps) {
  const scans = useSessionScanStore((s) => s.scans);
  const setSearchQuery = useWorkspaceStore((s) => s.setSearchQuery);

  const [feed, setFeed] = useState<LiveTelemetryFeedResponse | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [loadedId, setLoadedId] = useState<string | null>(null);
  const loadFeedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (loadFeedbackTimerRef.current) {
        clearTimeout(loadFeedbackTimerRef.current);
      }
    };
  }, []);

  const handleLoadIndicator = (item: TelemetryIocItem) => {
    setSearchQuery(item.indicator);
    setLoadedId(item.id);
    if (loadFeedbackTimerRef.current) {
      clearTimeout(loadFeedbackTimerRef.current);
    }
    loadFeedbackTimerRef.current = setTimeout(() => setLoadedId(null), 2000);
  };

  const fetchTelemetry = useCallback(
    async (refresh: boolean) => {
      const res = await fetch(`/api/telemetry${refresh ? '?refresh=true' : ''}`, {
        cache: 'no-store',
      });
      if (!res.ok) return;
      const json = (await res.json()) as {
        success: boolean;
        data?: LiveTelemetryFeedResponse;
      };
      if (json.success && json.data) {
        setFeed(json.data);
        onTelemetryLoaded?.(json.data.feedStatus, json.data.items.length);
      }
    },
    [onTelemetryLoaded],
  );

  const handleManualRefresh = async () => {
    setIsRefreshing(true);
    try {
      await fetchTelemetry(true);
    } catch {
      // Keep existing feed on transient error
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      try {
        if (!cancelled) {
          await fetchTelemetry(false);
        }
      } catch {
        // Keep existing feed or session items on transient network error
      }
    };
    void run();
    const id = setInterval(() => void run(), 60_000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [fetchTelemetry]);

  const combinedItems = useMemo<TelemetryIocItem[]>(() => {
    const sessionItems: TelemetryIocItem[] = scans.slice(0, 4).map((entry) => {
      const r = entry.result;
      const firstUrl = r.extractedUrls[0];
      const indicator = firstUrl
        ? defangPreviewText(redactSensitiveText(firstUrl), 80)
        : defangPreviewText(redactSensitiveText(r.analyzedContentPreview), 72);
      return {
        id: `session-${r.scanId}`,
        indicator,
        iocType: r.inputType === 'apk' ? 'apk' : firstUrl ? 'url' : 'coercion',
        threatLabel: r.findings[0]?.title ?? 'Session Scan Assessment',
        severity: r.riskLevel,
        source: 'Local Session Scan',
        sourceType: 'live-feed',
        observedAt: r.analyzedAt,
        tags: r.categories.slice(0, 3),
      };
    });

    return [...sessionItems, ...(feed?.items ?? [])].slice(0, 8);
  }, [scans, feed]);

  return (
    <section aria-label="Live Attack Telemetry Feed" className="cs-card mt-3 p-3.5">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Activity className="h-3.5 w-3.5 text-[#2CE0D6]" aria-hidden="true" />
          <h2 className="cs-card-title">Live Attack Telemetry Feed</h2>
          <span className="inline-flex items-center gap-1 rounded border border-[#193335] bg-[#0D1E20] px-1.5 py-0.5 text-[9.5px] text-[#37E5DB]">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#2CE0D6]" />
            <span>
              {feed?.feedStatus === 'live'
                ? `Live · ${feed.connectedFeeds.join(' + ')}`
                : 'Curated Offline IoCs + Local Session'}
            </span>
          </span>
        </div>

        <button
          type="button"
          onClick={() => void handleManualRefresh()}
          disabled={isRefreshing}
          className="inline-flex items-center gap-1 rounded-[5px] border border-[#1A2D30] bg-[#0A1517] px-2 py-1 text-[10.5px] text-[#B8C1C2] transition-colors hover:border-[#19C0BA] hover:text-[#37E5DB] disabled:opacity-50"
        >
          <RefreshCw
            className={`h-3 w-3 ${isRefreshing ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>Refresh IoCs</span>
        </button>
      </div>

      {combinedItems.length === 0 ? (
        <div className="flex items-center gap-2 rounded-lg border border-[#182628] bg-[#081012] p-3 text-[11.5px] text-[#7D8587]">
          <ShieldAlert className="h-4 w-4 text-[#19C0BA]" aria-hidden="true" />
          <span>Connecting to threat intelligence stream…</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-2 md:grid-cols-2 lg:grid-cols-4">
          {combinedItems.map((item) => (
            <div
              key={item.id}
              className="flex flex-col justify-between rounded-lg border border-[#182628] bg-[#081012] p-2.5 text-[11px] transition-colors hover:border-[#244447]"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <RiskBadge level={item.severity} />
                  <span className="cs-mono-meta rounded bg-[#0E1B1D] px-1.5 py-0.5 text-[9px] text-[#7D8587] uppercase">
                    {item.iocType}
                  </span>
                </div>
                <p className="mt-1.5 line-clamp-1 font-medium text-[#E6EBEB]">{item.threatLabel}</p>
                <p
                  className="cs-mono-meta mt-1 truncate text-[10px] text-[#37E5DB]"
                  title={item.indicator}
                >
                  {item.indicator}
                </p>
              </div>

              <div className="mt-2 flex items-center justify-between gap-2 border-t border-[#121F21] pt-1.5 text-[9.5px] text-[#7D8587]">
                <span className="truncate">{item.source}</span>
                <button
                  type="button"
                  onClick={() => handleLoadIndicator(item)}
                  className="inline-flex shrink-0 items-center gap-1 text-[#19C0BA] hover:text-[#37E5DB]"
                >
                  {loadedId === item.id ? (
                    <>
                      <Check className="h-2.5 w-2.5" aria-hidden="true" />
                      <span>Loaded</span>
                    </>
                  ) : (
                    <>
                      <Search className="h-2.5 w-2.5" aria-hidden="true" />
                      <span>Load</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
