'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { GeographicArc } from '@/types/dashboard';
import { createGeodesicArcCurve, latLonToVector3 } from './geo-math';
import {
  GLOBE_ATMOSPHERE_VERTEX,
  GLOBE_HALO_FRAGMENT,
  GLOBE_RIM_FRAGMENT,
  LAND_DOTS_FRAGMENT,
  LAND_DOTS_VERTEX,
} from './shaders';

const GLOBE_RADIUS = 1.15;

interface CyberGlobeSceneProps {
  landDots: [number, number][];
  arcs: GeographicArc[];
  reducedMotion: boolean;
  isPageVisible: boolean;
  minZoomDistance?: number;
  maxZoomDistance?: number;
}

export function CyberGlobeScene({
  landDots,
  arcs,
  reducedMotion,
  isPageVisible,
  minZoomDistance = 2.35,
  maxZoomDistance = 3.6,
}: CyberGlobeSceneProps) {
  const groupRef = useRef<THREE.Group>(null);
  const pointsRef = useRef<THREE.Points>(null);
  const particleRefs = useRef<(THREE.Mesh | null)[]>([]);
  const pulseRingRefs = useRef<(THREE.Mesh | null)[]>([]);

  // Center North & South America + Atlantic arcs cleanly in front hemisphere
  useEffect(() => {
    if (groupRef.current) {
      groupRef.current.rotation.y = -0.15;
      groupRef.current.rotation.x = 0.16;
    }
  }, []);

  // Build land particle geometry from geographically accurate coordinates
  const landGeometry = useMemo(() => {
    const geom = new THREE.BufferGeometry();
    const count = landDots.length;
    const positions = new Float32Array(count * 3);
    const phases = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const point = landDots[i];
      if (!point) continue;
      const vec = latLonToVector3(point[0], point[1], GLOBE_RADIUS + 0.008);
      positions[i * 3] = vec.x;
      positions[i * 3 + 1] = vec.y;
      positions[i * 3 + 2] = vec.z;
      phases[i] = (i * 0.6180339887) % 1;
    }

    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geom.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    return geom;
  }, [landDots]);

  const landMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: LAND_DOTS_VERTEX,
        fragmentShader: LAND_DOTS_FRAGMENT,
        transparent: true,
        depthWrite: false,
        uniforms: {
          uPixelRatio: { value: typeof window !== 'undefined' ? Math.min(window.devicePixelRatio, 1.75) : 1 },
          uPointSize: { value: 1.95 },
          uColorPrimary: { value: new THREE.Color('#19C0BA') },
          uColorHighlight: { value: new THREE.Color('#84FFF8') },
          uTime: { value: 0 },
        },
      }),
    [],
  );

  // Dual geometric polygonal lattice around globe matching reference screenshot
  const latticeGeometry = useMemo(() => {
    const ico = new THREE.IcosahedronGeometry(GLOBE_RADIUS * 1.15, 1);
    const edges = new THREE.EdgesGeometry(ico);
    ico.dispose();
    return edges;
  }, []);

  const outerLatticeGeometry = useMemo(() => {
    const ico = new THREE.IcosahedronGeometry(GLOBE_RADIUS * 1.18, 0);
    ico.rotateY(0.55);
    ico.rotateZ(0.35);
    const edges = new THREE.EdgesGeometry(ico);
    ico.dispose();
    return edges;
  }, []);

  const latticeVertices = useMemo(() => {
    const ico = new THREE.IcosahedronGeometry(GLOBE_RADIUS * 1.13, 1);
    const pos = ico.attributes.position;
    const seen = new Set<string>();
    const pts: THREE.Vector3[] = [];
    if (pos) {
      for (let i = 0; i < pos.count; i++) {
        const x = Number(pos.getX(i).toFixed(3));
        const y = Number(pos.getY(i).toFixed(3));
        const z = Number(pos.getZ(i).toFixed(3));
        const key = `${x},${y},${z}`;
        if (!seen.has(key)) {
          seen.add(key);
          pts.push(new THREE.Vector3(x, y, z));
        }
      }
    }
    ico.dispose();
    return pts;
  }, []);

  const rimMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: GLOBE_ATMOSPHERE_VERTEX,
        fragmentShader: GLOBE_RIM_FRAGMENT,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uColorInner: { value: new THREE.Color('#092933') },
          uColorRim: { value: new THREE.Color('#47FCF3') },
          uIntensity: { value: 1.08 },
        },
      }),
    [],
  );

  const haloMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: GLOBE_ATMOSPHERE_VERTEX,
        fragmentShader: GLOBE_HALO_FRAGMENT,
        transparent: true,
        depthWrite: false,
        side: THREE.BackSide,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uColor: { value: new THREE.Color('#19C0BA') },
        },
      }),
    [],
  );

  // Shared materials and geometries for disposal
  const arcLineMaterial = useMemo(
    () =>
      new THREE.LineBasicMaterial({
        color: '#25DAD3',
        transparent: true,
        opacity: 0.42,
      }),
    [],
  );

  // Build geodesic arcs and endpoint markers
  const arcData = useMemo(() => {
    return arcs.map((arc, index) => {
      const curve = createGeodesicArcCurve(arc.from, arc.to, GLOBE_RADIUS + 0.01);
      const pts = curve.getPoints(48);
      const lineGeom = new THREE.BufferGeometry().setFromPoints(pts);
      const lineObj = new THREE.Line(lineGeom, arcLineMaterial);
      const endPos = latLonToVector3(arc.to[0], arc.to[1], GLOBE_RADIUS + 0.014);
      const startPos = latLonToVector3(arc.from[0], arc.from[1], GLOBE_RADIUS + 0.014);
      return {
        id: arc.id,
        curve,
        lineGeom,
        lineObj,
        startPos,
        endPos,
        speed: 0.16 + (index % 3) * 0.04,
        offset: index * 0.19,
      };
    });
  }, [arcs, arcLineMaterial]);

  const nodeGeom = useMemo(() => new THREE.SphereGeometry(0.0095, 10, 10), []);
  const nodeMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#6BFBF3' }), []);
  const latticeNodeGeom = useMemo(() => new THREE.SphereGeometry(0.0085, 8, 8), []);
  const pulseGeom = useMemo(() => new THREE.RingGeometry(0.018, 0.028, 20), []);
  const pulseMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#37E5DB',
        transparent: true,
        opacity: 0.65,
        side: THREE.DoubleSide,
      }),
    [],
  );

  // Cleanup GPU resources on unmount or dataset update
  useEffect(() => {
    return () => {
      landGeometry.dispose();
      landMaterial.dispose();
    };
  }, [landGeometry, landMaterial]);

  useEffect(() => {
    return () => {
      latticeGeometry.dispose();
      outerLatticeGeometry.dispose();
      rimMaterial.dispose();
      haloMaterial.dispose();
      arcLineMaterial.dispose();
      nodeGeom.dispose();
      nodeMat.dispose();
      latticeNodeGeom.dispose();
      pulseGeom.dispose();
      pulseMat.dispose();
    };
  }, [
    latticeGeometry,
    outerLatticeGeometry,
    rimMaterial,
    haloMaterial,
    arcLineMaterial,
    nodeGeom,
    nodeMat,
    latticeNodeGeom,
    pulseGeom,
    pulseMat,
  ]);

  useEffect(() => {
    return () => {
      arcData.forEach((a) => a.lineGeom.dispose());
    };
  }, [arcData]);

  useFrame((state, delta) => {
    if (!isPageVisible) return;

    const elapsed = state.clock.elapsedTime;
    const mat = pointsRef.current?.material as THREE.ShaderMaterial | undefined;
    const uTimeUniform = mat?.uniforms.uTime;
    if (uTimeUniform) {
      uTimeUniform.value = reducedMotion ? 0 : elapsed;
    }

    if (!reducedMotion && groupRef.current) {
      groupRef.current.rotation.y += delta * 0.145;
      groupRef.current.rotation.x = 0.16 + Math.sin(elapsed * 0.38) * 0.035;
    }

    if (!reducedMotion) {
      arcData.forEach((arc, i) => {
        const mesh = particleRefs.current[i];
        if (mesh) {
          const t = (elapsed * arc.speed * 1.45 + arc.offset) % 1;
          const pos = arc.curve.getPoint(t);
          mesh.position.copy(pos);
        }
        const ring = pulseRingRefs.current[i];
        if (ring) {
          const scale = 0.85 + 0.65 * ((elapsed * 0.8 + arc.offset) % 1);
          ring.scale.setScalar(scale);
          ring.lookAt(ring.position.clone().multiplyScalar(2));
        }
      });
    }
  });

  return (
    <>
      <ambientLight intensity={0.35} color="#123946" />
      <directionalLight position={[3, 2, 4]} intensity={0.75} color="#2EE5DC" />

      <group ref={groupRef}>
        {/* Near-black ocean sphere core */}
        <mesh>
          <sphereGeometry args={[GLOBE_RADIUS, 64, 64]} />
          <meshStandardMaterial
            color="#040D10"
            roughness={0.82}
            metalness={0.2}
            emissive="#062027"
            emissiveIntensity={0.6}
          />
        </mesh>

        {/* Fresnel atmosphere rim */}
        <mesh material={rimMaterial}>
          <sphereGeometry args={[GLOBE_RADIUS * 1.008, 64, 64]} />
        </mesh>

        {/* Soft outer petroleum-blue halo */}
        <mesh material={haloMaterial}>
          <sphereGeometry args={[GLOBE_RADIUS * 1.17, 48, 48]} />
        </mesh>

        {/* Geographically accurate dotted continents */}
        {landDots.length > 0 && (
          <points ref={pointsRef} geometry={landGeometry} material={landMaterial} />
        )}

        {/* Dual geometric telemetry lattice & vertices */}
        <lineSegments geometry={latticeGeometry}>
          <lineBasicMaterial color="#25DAD3" transparent opacity={0.18} />
        </lineSegments>
        <lineSegments geometry={outerLatticeGeometry}>
          <lineBasicMaterial color="#3BF7EE" transparent opacity={0.22} />
        </lineSegments>
        {latticeVertices.map((pt, idx) => (
          <mesh key={idx} position={pt} geometry={latticeNodeGeom} material={nodeMat} />
        ))}

        {/* Geodesic connection arcs & moving data particles */}
        {arcData.map((arc, i) => (
          <group key={arc.id}>
            <primitive object={arc.lineObj} />
            <mesh position={arc.startPos} geometry={nodeGeom} material={nodeMat} />
            <mesh position={arc.endPos} geometry={nodeGeom} material={nodeMat} />
            <mesh
              ref={(el) => {
                pulseRingRefs.current[i] = el;
              }}
              position={arc.endPos}
              geometry={pulseGeom}
              material={pulseMat}
            />
            <mesh
              ref={(el) => {
                particleRefs.current[i] = el;
              }}
              position={arc.curve.getPoint(0.5)}
              geometry={nodeGeom}
              material={nodeMat}
            />
          </group>
        ))}
      </group>

      <OrbitControls
        enablePan={false}
        enableZoom={true}
        minDistance={minZoomDistance}
        maxDistance={maxZoomDistance}
        rotateSpeed={0.55}
        zoomSpeed={0.5}
        enableDamping
        dampingFactor={0.055}
      />
    </>
  );
}
