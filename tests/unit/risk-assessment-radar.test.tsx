// @vitest-environment jsdom
import { act } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { RiskAssessmentRadar } from '@/components/charts/RiskAssessmentRadar';
import type { RadarDimension } from '@/types/dashboard';

const DIMENSIONS: RadarDimension[] = [
  { key: 'phishing', label: 'Phishing', shortLabel: 'Phishing', score: 65, description: '' },
  { key: 'url', label: 'URL', shortLabel: 'URL', score: 42, description: '' },
  { key: 'authority', label: 'Authority', shortLabel: 'Authority', score: 80, description: '' },
  { key: 'financial', label: 'Financial', shortLabel: 'Coercion', score: 50, description: '' },
  { key: 'malware', label: 'Malware', shortLabel: 'Malicious App', score: 25, description: '' },
  { key: 'social', label: 'Social', shortLabel: 'Social Eng.', score: 70, description: '' },
];

describe('RiskAssessmentRadar', () => {
  it('hydrates SSR markup cleanly and rounds SVG coordinates to avoid float drift', () => {
    const element = (
      <RiskAssessmentRadar
        overallScore="--"
        subtitle="Awaiting first scan"
        dimensions={DIMENSIONS}
        isIllustrative={false}
      />
    );

    const html = renderToString(element);
    const container = document.createElement('div');
    container.innerHTML = html;
    document.body.appendChild(container);

    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    let root: ReturnType<typeof hydrateRoot> | undefined;
    try {
      act(() => {
        root = hydrateRoot(container, element);
      });
      expect(errorSpy).not.toHaveBeenCalled();

      const attrs = Array.from(container.querySelectorAll('line, circle, text')).flatMap((el) =>
        ['x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'r', 'x', 'y']
          .map((name) => el.getAttribute(name))
          .filter((v): v is string => v !== null),
      );
      expect(attrs.length).toBeGreaterThan(0);
      for (const value of attrs) {
        expect(value).toMatch(/^-?\d+(?:\.\d{1,2})?$/);
      }
    } finally {
      act(() => {
        root?.unmount();
      });
      errorSpy.mockRestore();
      container.remove();
    }
  });
});
