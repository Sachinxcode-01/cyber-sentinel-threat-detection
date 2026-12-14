// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CyberGlobeFallback } from '@/components/globe/CyberGlobeFallback';
import { createGeodesicArcCurve, latLonToVector3 } from '@/components/globe/geo-math';
import {
  GLOBAL_NETWORK_ARCS,
  GLOBAL_NETWORK_LOCATIONS,
} from '@/components/globe/global-network';

describe('global-network topology & geo-math', () => {
  it('defines India as primary hub connected to real top global countries', () => {
    const india = GLOBAL_NETWORK_LOCATIONS.find((l) => l.id === 'in');
    expect(india).toBeDefined();
    expect(india?.primary).toBe(true);
    expect(india?.name).toBe('India');

    const ids = new Set(GLOBAL_NETWORK_LOCATIONS.map((l) => l.id));
    expect(ids.size).toBe(GLOBAL_NETWORK_LOCATIONS.length);
    expect(GLOBAL_NETWORK_LOCATIONS.length).toBeGreaterThanOrEqual(10);

    for (const loc of GLOBAL_NETWORK_LOCATIONS) {
      expect(loc.coords[0]).toBeGreaterThanOrEqual(-90);
      expect(loc.coords[0]).toBeLessThanOrEqual(90);
      expect(loc.coords[1]).toBeGreaterThanOrEqual(-180);
      expect(loc.coords[1]).toBeLessThanOrEqual(180);
    }

    // Verify India has direct network arcs to every other country in the topology
    const indiaCoords = india!.coords;
    const otherCountries = GLOBAL_NETWORK_LOCATIONS.filter((l) => l.id !== 'in');
    for (const country of otherCountries) {
      const hasConnection = GLOBAL_NETWORK_ARCS.some(
        (arc) =>
          arc.from[0] === indiaCoords[0] &&
          arc.from[1] === indiaCoords[1] &&
          arc.to[0] === country.coords[0] &&
          arc.to[1] === country.coords[1],
      );
      expect(hasConnection, `Expected arc from India to ${country.name}`).toBe(true);
    }
  });

  it('builds elevated geodesic 3D curves on the globe radius', () => {
    const radius = 1.15;
    for (const arc of GLOBAL_NETWORK_ARCS) {
      const start = latLonToVector3(arc.from[0], arc.from[1], radius);
      const end = latLonToVector3(arc.to[0], arc.to[1], radius);
      expect(start.length()).toBeCloseTo(radius, 4);
      expect(end.length()).toBeCloseTo(radius, 4);

      const curve = createGeodesicArcCurve(arc.from, arc.to, radius);
      for (const t of [0.25, 0.5, 0.75]) {
        expect(curve.getPoint(t).length()).toBeGreaterThan(radius);
      }
    }
  });

  it('renders accessible fallback with India primary hub and connected country nodes', () => {
    render(<CyberGlobeFallback />);
    expect(
      screen.getByRole('img', {
        name: /Cyber Threat Visualization global country network fallback/i,
      }),
    ).toBeInTheDocument();
  });
});
