import type { GeographicArc } from '@/types/dashboard';

export interface GlobalNetworkLocation {
  id: string;
  code: string;
  name: string;
  hub: string;
  coords: [number, number]; // [lat, lon]
  primary?: boolean;
}

/**
 * Top global internet & cybersecurity telemetry hub locations anchored by India.
 */
export const GLOBAL_NETWORK_LOCATIONS: readonly GlobalNetworkLocation[] = [
  {
    id: 'in',
    code: 'IN',
    name: 'India',
    hub: 'New Delhi / Mumbai',
    coords: [20.59, 78.96],
    primary: true,
  },
  {
    id: 'sg',
    code: 'SG',
    name: 'Singapore',
    hub: 'Singapore',
    coords: [1.35, 103.82],
  },
  {
    id: 'ae',
    code: 'AE',
    name: 'UAE',
    hub: 'Dubai',
    coords: [25.2, 55.27],
  },
  {
    id: 'gb',
    code: 'UK',
    name: 'United Kingdom',
    hub: 'London',
    coords: [51.51, -0.13],
  },
  {
    id: 'de',
    code: 'DE',
    name: 'Germany',
    hub: 'Frankfurt',
    coords: [50.11, 8.68],
  },
  {
    id: 'fr',
    code: 'FR',
    name: 'France',
    hub: 'Paris',
    coords: [48.86, 2.35],
  },
  {
    id: 'nl',
    code: 'NL',
    name: 'Netherlands',
    hub: 'Amsterdam',
    coords: [52.37, 4.9],
  },
  {
    id: 'us',
    code: 'US',
    name: 'United States',
    hub: 'Washington, D.C.',
    coords: [38.9, -77.04],
  },
  {
    id: 'ca',
    code: 'CA',
    name: 'Canada',
    hub: 'Toronto',
    coords: [43.65, -79.38],
  },
  {
    id: 'jp',
    code: 'JP',
    name: 'Japan',
    hub: 'Tokyo',
    coords: [35.68, 139.65],
  },
  {
    id: 'kr',
    code: 'KR',
    name: 'South Korea',
    hub: 'Seoul',
    coords: [37.57, 126.98],
  },
  {
    id: 'au',
    code: 'AU',
    name: 'Australia',
    hub: 'Sydney',
    coords: [-33.87, 151.21],
  },
  {
    id: 'br',
    code: 'BR',
    name: 'Brazil',
    hub: 'Sao Paulo',
    coords: [-23.55, -46.63],
  },
] as const;

const LOCATION_BY_ID = new Map(GLOBAL_NETWORK_LOCATIONS.map((loc) => [loc.id, loc]));

function link(
  id: string,
  fromId: string,
  toId: string,
  label: string,
  category: string,
): GeographicArc {
  const from = LOCATION_BY_ID.get(fromId);
  const to = LOCATION_BY_ID.get(toId);
  if (!from || !to) {
    throw new Error(`Unknown global network location id: ${fromId} -> ${toId}`);
  }
  return {
    id,
    from: from.coords,
    to: to.coords,
    label,
    category,
  };
}

/**
 * India-anchored global network connections to top countries, plus key cross-hub links.
 */
export const GLOBAL_NETWORK_ARCS: GeographicArc[] = [
  link('in-sg', 'in', 'sg', 'India <-> Singapore Telemetry Link', 'Phishing'),
  link('in-ae', 'in', 'ae', 'India <-> UAE Relay Corridor', 'Digital Arrest'),
  link('in-gb', 'in', 'gb', 'India <-> United Kingdom Corridor', 'Phishing'),
  link('in-de', 'in', 'de', 'India <-> Germany Threat Mesh', 'Deceptive URLs'),
  link('in-us', 'in', 'us', 'India <-> United States Backbone', 'Phishing'),
  link('in-jp', 'in', 'jp', 'India <-> Japan APAC Relay', 'Malicious Apps'),
  link('in-au', 'in', 'au', 'India <-> Australia APAC Link', 'Digital Arrest'),
  link('in-fr', 'in', 'fr', 'India <-> France EU Corridor', 'Deceptive URLs'),
  link('in-kr', 'in', 'kr', 'India <-> South Korea Relay', 'Malicious Apps'),
  link('in-ca', 'in', 'ca', 'India <-> Canada Trans-Polar Link', 'Phishing'),
  link('in-nl', 'in', 'nl', 'India <-> Netherlands EU Hub', 'Deceptive URLs'),
  link('in-br', 'in', 'br', 'India <-> Brazil South Atlantic Link', 'Phishing'),
  link('us-gb', 'us', 'gb', 'United States <-> United Kingdom Backbone', 'Phishing'),
  link('sg-jp', 'sg', 'jp', 'Singapore <-> Japan APAC Mesh', 'Malicious Apps'),
  link('de-ae', 'de', 'ae', 'Germany <-> UAE Transit Link', 'Deceptive URLs'),
  link('us-br', 'us', 'br', 'United States <-> Brazil Americas Link', 'Deceptive URLs'),
];
