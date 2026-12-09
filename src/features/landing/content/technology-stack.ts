import type { TechStackCategory } from '@/features/landing/types';

export const TECHNOLOGY_STACK: readonly TechStackCategory[] = [
  {
    id: 'frontend',
    responsibility: 'Frontend Architecture',
    items: [
      { name: 'Next.js 16', role: 'App Router, SSR/CSR hybrid rendering, API routes & metadata', version: '16.5.1' },
      { name: 'React 19', role: 'Component architecture & accessible interactive controls', version: '19.3.1' },
      { name: 'TypeScript', role: 'Strict static typing across detection, scoring, and UI', version: '5.9.3' },
      { name: 'Tailwind CSS v4', role: 'Design-token styling & responsive layout grid', version: '4.3.5' },
      { name: 'Radix UI', role: 'Accessible dropdown menus, slots, and tooltips' },
    ],
  },
  {
    id: 'authentication',
    responsibility: 'Authentication',
    items: [
      { name: 'Supabase Auth (@supabase/ssr)', role: 'Cookie-based SSR session management & PKCE flows', version: '0.12.7' },
      { name: 'Google & GitHub OAuth', role: 'Optional federated sign-in alongside email/password' },
    ],
  },
  {
    id: 'database',
    responsibility: 'Database & State',
    items: [
      { name: 'PostgreSQL + RLS', role: 'User-isolated synced scan summaries for signed-in accounts' },
      { name: 'Zustand', role: 'Volatile in-memory session scans & consent preference state', version: '5.0.11' },
    ],
  },
  {
    id: 'detection',
    responsibility: 'Detection Engine',
    items: [
      { name: 'Pure-TS Heuristic Engine', role: 'Deterministic phishing, coercion, smishing & app rules' },
      { name: 'tldts + WHATWG URL', role: 'Public-suffix domain extraction & structural link inspection', version: '7.6.6' },
      { name: 'Optional Threat Feeds', role: 'Consent-gated Google Safe Browsing v5 & URLhaus adapters' },
    ],
  },
  {
    id: 'visualization',
    responsibility: 'Visualization',
    items: [
      { name: 'Three.js & React Three Fiber', role: 'Interactive dotted-continent 3D globe with GLSL shaders', version: '0.187.0' },
      { name: 'Recharts & Custom SVG', role: '6-axis radar, trend histograms, risk gauges & diagrams', version: '3.11.3' },
    ],
  },
  {
    id: 'animation',
    responsibility: 'Animation',
    items: [
      { name: 'GSAP & @gsap/react', role: 'ScrollTrigger choreography, SVG path pulses & reduced-motion guards', version: '3.15.1' },
      { name: 'Motion', role: 'Lightweight UI transitions where appropriate', version: '12.36.0' },
    ],
  },
  {
    id: 'security',
    responsibility: 'Security',
    items: [
      { name: 'Zod', role: 'Strict input, API payload, and analytics schema validation', version: '4.3.6' },
      { name: 'CSP & Request Guards', role: 'Content-Security-Policy, SSRF filters, HMAC cache & rate limiting' },
    ],
  },
  {
    id: 'testing',
    responsibility: 'Testing',
    items: [
      { name: 'Vitest & Testing Library', role: 'Unit, integration, security & synthetic evaluation suites', version: '4.1.0' },
      { name: 'Playwright', role: 'Cross-viewport E2E, accessibility & layout overflow checks', version: '1.58.2' },
    ],
  },
];
