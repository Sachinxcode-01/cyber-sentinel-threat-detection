import type { SVGProps } from 'react';

interface CyberSentinelLogoProps extends SVGProps<SVGSVGElement> {
  size?: number;
}

/**
 * Original CyberSentinel geometric shield-node brand mark.
 * Designed in turquoise (#19C0BA / #37E5DB) for crisp legibility at 16px-36px.
 */
export function CyberSentinelLogo({ size = 28, className, ...props }: CyberSentinelLogoProps) {
  const isDecorative = Boolean(props['aria-hidden']);
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role={isDecorative ? undefined : 'img'}
      aria-label={isDecorative ? undefined : 'CyberSentinel'}
      className={className}
      {...props}
    >
      <path
        d="M16 3.5L26.5 8.2V15.4C26.5 21.7 22.05 27.05 16 28.75C9.95 27.05 5.5 21.7 5.5 15.4V8.2L16 3.5Z"
        fill="#071315"
        stroke="#19C0BA"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path
        d="M18.9 12.1C18.1 11.3 17.05 10.85 15.85 10.85C13.3 10.85 11.4 12.8 11.4 15.45C11.4 18.1 13.3 20.05 15.85 20.05C17.1 20.05 18.15 19.55 18.95 18.7"
        stroke="#37E5DB"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <circle cx="20.1" cy="15.45" r="1.5" fill="#37E5DB" />
    </svg>
  );
}
