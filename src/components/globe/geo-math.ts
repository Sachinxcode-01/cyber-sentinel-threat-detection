import * as THREE from 'three';

export function latLonToVector3(lat: number, lon: number, radius: number): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);

  const x = -(radius * Math.sin(phi) * Math.cos(theta));
  const z = radius * Math.sin(phi) * Math.sin(theta);
  const y = radius * Math.cos(phi);

  return new THREE.Vector3(x, y, z);
}

export function createGeodesicArcCurve(
  from: [number, number],
  to: [number, number],
  radius: number,
  altitudeBoost = 0.24,
): THREE.QuadraticBezierCurve3 {
  const start = latLonToVector3(from[0], from[1], radius);
  const end = latLonToVector3(to[0], to[1], radius);
  const distance = start.distanceTo(end);
  const mid = start.clone().add(end).multiplyScalar(0.5);
  const midAltitude = radius + Math.min(0.45, altitudeBoost * (distance / radius));
  mid.normalize().multiplyScalar(midAltitude);
  return new THREE.QuadraticBezierCurve3(start, mid, end);
}
