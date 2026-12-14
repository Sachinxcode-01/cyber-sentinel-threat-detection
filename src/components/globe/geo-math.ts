import * as THREE from 'three';

export function latLonToVector3(lat: number, lon: number, radius: number): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);

  const x = -(radius * Math.sin(phi) * Math.cos(theta));
  const z = radius * Math.sin(phi) * Math.sin(theta);
  const y = radius * Math.cos(phi);

  return new THREE.Vector3(x, y, z);
}

/**
 * Builds a great-circle geodesic arc above the sphere surface so even
 * trans-hemispheric connections (e.g., India <-> US / Brazil) never dip inside the globe.
 */
export function createGeodesicArcCurve(
  from: [number, number],
  to: [number, number],
  radius: number,
  altitudeBoost = 0.24,
): THREE.CatmullRomCurve3 {
  const startUnit = latLonToVector3(from[0], from[1], 1).normalize();
  const endUnit = latLonToVector3(to[0], to[1], 1).normalize();
  const dot = THREE.MathUtils.clamp(startUnit.dot(endUnit), -1, 1);
  const omega = Math.acos(dot);
  const peakAltitude = Math.min(0.45, Math.max(0.06, altitudeBoost * (omega / Math.PI) * 1.6));

  // Deterministic fallback axis if endpoints are nearly antipodal
  const fallbackAxis =
    Math.abs(startUnit.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
  const orthoAxis = new THREE.Vector3().crossVectors(startUnit, fallbackAxis).normalize();

  const segments = 24;
  const points: THREE.Vector3[] = [];
  const sinOmega = Math.sin(omega);

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    let dir: THREE.Vector3;

    if (omega < 1e-4) {
      dir = startUnit.clone();
    } else if (sinOmega < 1e-4) {
      dir = startUnit
        .clone()
        .multiplyScalar(Math.cos(Math.PI * t))
        .addScaledVector(orthoAxis, Math.sin(Math.PI * t))
        .normalize();
    } else {
      const w1 = Math.sin((1 - t) * omega) / sinOmega;
      const w2 = Math.sin(t * omega) / sinOmega;
      dir = startUnit.clone().multiplyScalar(w1).addScaledVector(endUnit, w2).normalize();
    }

    const elevation = radius + Math.sin(Math.PI * t) * peakAltitude;
    points.push(dir.multiplyScalar(elevation));
  }

  return new THREE.CatmullRomCurve3(points);
}
