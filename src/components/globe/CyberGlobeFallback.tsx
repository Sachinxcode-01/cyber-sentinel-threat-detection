'use client';

interface CyberGlobeFallbackProps {
  message?: string;
}

const FALLBACK_HUBS = [
  { id: 'us', label: 'US', x: 76, y: 146 },
  { id: 'uk', label: 'UK', x: 142, y: 112 },
  { id: 'de', label: 'DE', x: 168, y: 120 },
  { id: 'ae', label: 'UAE', x: 186, y: 162 },
  { id: 'sg', label: 'SG', x: 244, y: 204 },
  { id: 'jp', label: 'JP', x: 274, y: 142 },
  { id: 'au', label: 'AU', x: 278, y: 238 },
] as const;

const INDIA_HUB = { x: 212, y: 172 };

/**
 * Accessible static SVG fallback when WebGL is unavailable or disabled.
 */
export function CyberGlobeFallback({ message }: CyberGlobeFallbackProps) {
  return (
    <div
      role="img"
      aria-label="Cyber Threat Visualization global country network fallback"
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

        {/* India connecting to top global country hubs */}
        {FALLBACK_HUBS.map((hub) => {
          const midX = (INDIA_HUB.x + hub.x) / 2;
          const midY = Math.min(INDIA_HUB.y, hub.y) - 26;
          return (
            <g key={hub.id}>
              <path
                d={`M${INDIA_HUB.x} ${INDIA_HUB.y} Q${midX} ${midY} ${hub.x} ${hub.y}`}
                stroke="#37E5DB"
                strokeOpacity="0.55"
                strokeWidth="1.25"
                strokeDasharray="4 4"
              />
              <circle cx={hub.x} cy={hub.y} r="3.2" fill="#37E5DB" />
              <text
                x={hub.x}
                y={hub.y - 7}
                textAnchor="middle"
                fill="#CBE4E5"
                fontSize="8.5"
                fontFamily="monospace"
              >
                {hub.label}
              </text>
            </g>
          );
        })}

        {/* India Primary Hub */}
        <circle
          cx={INDIA_HUB.x}
          cy={INDIA_HUB.y}
          r="9"
          stroke="#84FFF8"
          strokeOpacity="0.55"
          strokeWidth="1.1"
          className="cs-pulse-node"
        />
        <circle cx={INDIA_HUB.x} cy={INDIA_HUB.y} r="4.5" fill="#84FFF8" />
        <text
          x={INDIA_HUB.x}
          y={INDIA_HUB.y + 16}
          textAnchor="middle"
          fill="#84FFF8"
          fontSize="9.5"
          fontWeight="600"
          fontFamily="monospace"
        >
          INDIA
        </text>
      </svg>
      {message && (
        <span className="absolute bottom-3 rounded-md border border-[#1C292B] bg-[#0B1113]/90 px-2.5 py-1 text-[10.5px] text-[#9A9E9F]">
          {message}
        </span>
      )}
    </div>
  );
}
