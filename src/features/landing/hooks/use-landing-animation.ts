'use client';

import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

let pluginsRegistered = false;

export function ensureGsapPlugins(): void {
  if (!pluginsRegistered && typeof window !== 'undefined') {
    gsap.registerPlugin(useGSAP, ScrollTrigger);
    pluginsRegistered = true;
  }
}

export { gsap, ScrollTrigger, useGSAP };
