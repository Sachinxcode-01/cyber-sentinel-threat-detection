'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Script from 'next/script';
import type { TurnstileAction } from '@/core/security/turnstile';

type TurnstileWidgetId = string;

interface TurnstileRenderOptions {
  sitekey: string;
  action: TurnstileAction;
  theme?: 'auto' | 'light' | 'dark';
  size?: 'normal' | 'compact' | 'flexible';
  callback: (token: string) => void;
  'expired-callback'?: () => void;
  'error-callback'?: () => void;
}

interface TurnstileApi {
  render: (container: HTMLElement, options: TurnstileRenderOptions) => TurnstileWidgetId;
  reset: (widgetId: TurnstileWidgetId) => void;
  remove?: (widgetId: TurnstileWidgetId) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

interface TurnstileWidgetProps {
  siteKey: string;
  action: TurnstileAction;
  resetSignal?: number;
  onTokenChange: (token: string) => void;
}

const TURNSTILE_SCRIPT_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

export function TurnstileWidget({
  siteKey,
  action,
  resetSignal = 0,
  onTokenChange,
}: TurnstileWidgetProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<TurnstileWidgetId | null>(null);
  const onTokenChangeRef = useRef(onTokenChange);
  const [widgetError, setWidgetError] = useState<string | null>(null);

  useEffect(() => {
    onTokenChangeRef.current = onTokenChange;
  }, [onTokenChange]);

  const renderTurnstile = useCallback(() => {
    if (!containerRef.current || widgetIdRef.current !== null || !window.turnstile) {
      return;
    }

    setWidgetError(null);
    widgetIdRef.current = window.turnstile.render(containerRef.current, {
      sitekey: siteKey,
      action,
      theme: 'dark',
      size: 'flexible',
      callback: (token: string) => {
        setWidgetError(null);
        onTokenChangeRef.current(token);
      },
      'expired-callback': () => {
        onTokenChangeRef.current('');
      },
      'error-callback': () => {
        onTokenChangeRef.current('');
        setWidgetError('Security check failed to complete. Please retry the verification widget.');
      },
    });
  }, [action, siteKey]);

  useEffect(() => {
    renderTurnstile();

    return () => {
      if (widgetIdRef.current !== null) {
        window.turnstile?.remove?.(widgetIdRef.current);
        widgetIdRef.current = null;
      }
    };
  }, [renderTurnstile]);

  useEffect(() => {
    if (resetSignal > 0 && widgetIdRef.current !== null && window.turnstile) {
      setWidgetError(null);
      // Clear the consumed token before resetting so a synchronous callback from reset() is preserved.
      onTokenChangeRef.current('');
      window.turnstile.reset(widgetIdRef.current);
    }
  }, [resetSignal]);

  return (
    <div className="space-y-1.5">
      <Script
        src={TURNSTILE_SCRIPT_SRC}
        strategy="afterInteractive"
        onReady={renderTurnstile}
        onError={() => {
          onTokenChangeRef.current('');
          setWidgetError(
            'Unable to load Cloudflare Turnstile verification. Check your connection or content blockers.',
          );
        }}
      />
      <div
        ref={containerRef}
        data-testid={`turnstile-widget-${action}`}
        className="min-h-[65px] w-full max-w-full overflow-x-auto rounded-lg"
        aria-label="Cloudflare Turnstile human verification"
      />
      {widgetError && (
        <p role="alert" className="text-[11px] text-[#FCA5A5]">
          {widgetError}
        </p>
      )}
    </div>
  );
}
