'use client';

interface CyberGlobeFallbackProps {
  message?: string;
}

/**
 * Accessible static SVG fallback when WebGL is unavailable or disabled.
 */
export function CyberGlobeFallback({ message }: CyberGlobeFallbackProps) {
  return (
    <div
      role="img"
      aria-label="Cyber Threat Visualization static globe fallback"
      className="relative flex h-full w-full items-center justify-center"
    >
      <svg
        viewBox="0 0 360 360"
        className="h-[88%] w-[88%] max-h-105 max-w-105"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="cs-globe-fallback-grad" cx="50%" cy="45%" r="52%">
            <stop offset="0%" stopColor="#0D3238" stopOpacity="0.65" />
            <stop offset="72%" stopColor="#041013" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#19C0BA" stopOpacity="0.28" />
          </radialGradient>
        </defs>
        <circle
          cx="180"
          cy="180"
          r="138"
          fill="url(#cs-globe-fallback-grad)"
          stroke="#19C0BA"
          strokeOpacity="0.45"
          strokeWidth="1.2"
        />
        <ellipse
          cx="180"
          cy="180"
          rx="138"
          ry="52"
          stroke="#19C0BA"
          strokeOpacity="0.24"
          strokeDasharray="4 5"
          className="cs-globe-orbit-cw"
        />
        <ellipse
          cx="180"
          cy="180"
          rx="62"
          ry="138"
          stroke="#37E5DB"
          strokeOpacity="0.22"
          strokeDasharray="4 5"
          className="cs-globe-orbit-ccw"
        />
        <path
          d="M95 148 Q180 86 266 155"
          stroke="#37E5DB"
          strokeOpacity="0.5"
          strokeWidth="1.2"
        />
        <path
          d="M118 220 Q186 128 248 205"
          stroke="#19C0BA"
          strokeOpacity="0.4"
          strokeWidth="1.1"
        />
        <circle cx="95" cy="148" r="3" fill="#37E5DB" />
        <circle cx="266" cy="155" r="3" fill="#37E5DB" />
        <circle cx="186" cy="134" r="3" fill="#37E5DB" />
      </svg>
      {message && (
        <span className="absolute bottom-3 rounded-md border border-[#1C292B] bg-[#0B1113]/90 px-2.5 py-1 text-[10.5px] text-[#9A9E9F]">
          {message}
        </span>
      )}
    </div>
  );
}
