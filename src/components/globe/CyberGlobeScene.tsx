'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import type { GeographicArc } from '@/types/dashboard';
import { createGeodesicArcCurve, latLonToVector3 } from './geo-math';
import { GLOBAL_NETWORK_LOCATIONS, type GlobalNetworkLocation } from './global-network';
import {
  GLOBE_ATMOSPHERE_VERTEX,
  GLOBE_HALO_FRAGMENT,
  GLOBE_RIM_FRAGMENT,
  LAND_DOTS_FRAGMENT,
  LAND_DOTS_VERTEX,
} from './shaders';

const GLOBE_RADIUS = 1.15;
// Orient initial globe view toward India & its Eurasia / APAC / Europe / Middle East links
const INITIAL_ROTATION_Y = -2.95;
const INITIAL_ROTATION_X = 0.22;

function createCountryLabelTexture(loc: GlobalNetworkLocation): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  const width = 256;
  const height = 64;
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const isPrimary = Boolean(loc.primary);
  const labelText = isPrimary ? `${loc.code} · ${loc.name} (Hub)` : `${loc.code} · ${loc.name}`;
  ctx.font = isPrimary
    ? '600 22px Inter, system-ui, -apple-system, sans-serif'
    : '500 20px Inter, system-ui, -apple-system, sans-serif';

  const textWidth = ctx.measureText(labelText).width;
  const pillW = Math.min(width - 8, Math.max(108, textWidth + 40));
  const pillH = 38;
  const x = (width - pillW) / 2;
  const y = (height - pillH) / 2;
  const r = pillH / 2;

  ctx.clearRect(0, 0, width, height);

  // Pill background
  ctx.beginPath();
  ctx.roundRect(x, y, pillW, pillH, r);
  ctx.fillStyle = isPrimary ? 'rgba(6, 26, 30, 0.92)' : 'rgba(4, 14, 17, 0.84)';
  ctx.fill();
  ctx.lineWidth = isPrimary ? 2.2 : 1.5;
  ctx.strokeStyle = isPrimary ? 'rgba(132, 255, 248, 0.95)' : 'rgba(55, 229, 219, 0.65)';
  ctx.stroke();

  // Status dot
  ctx.beginPath();
  ctx.arc(x + 17, height / 2, isPrimary ? 5 : 4, 0, Math.PI * 2);
  ctx.fillStyle = isPrimary ? '#84FFF8' : '#37E5DB';
  ctx.fill();

  // Country text
  ctx.fillStyle = isPrimary ? '#F0FFFE' : '#D9F5F3';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(labelText, x + 28, height / 2 + 1);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

interface CyberGlobeSceneProps {
  landDots: [number, number][];
  arcs: GeographicArc[];
  locations?: readonly GlobalNetworkLocation[];
  reducedMotion: boolean;
  paused?: boolean;
  showArcs?: boolean;
  resetSignal?: number;
  zoomSignal?: { seq: number; delta: number };
  isPageVisible: boolean;
  cameraZ?: number;
  minZoomDistance?: number;
  maxZoomDistance?: number;
}

export function CyberGlobeScene({
  landDots,
  arcs,
  locations = GLOBAL_NETWORK_LOCATIONS,
  reducedMotion,
  paused = false,
  showArcs = true,
  resetSignal = 0,
  zoomSignal,
  isPageVisible,
  cameraZ = 3.28,
  minZoomDistance = 2.35,
  maxZoomDistance = 3.6,
}: CyberGlobeSceneProps) {
  const { camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const groupRef = useRef<THREE.Group>(null);
  const pointsRef = useRef<THREE.Points>(null);
  const leadPacketRefs = useRef<(THREE.Mesh | null)[]>([]);
  const trailPacketRefs = useRef<(THREE.Mesh | null)[]>([]);
  const hubRingRefs = useRef<(THREE.Mesh | null)[]>([]);
  const labelSpriteRefs = useRef<(THREE.Sprite | null)[]>([]);
  const animTimeRef = useRef(0);

  const scratchWorldPos = useMemo(() => new THREE.Vector3(), []);
  const scratchCamDir = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    if (groupRef.current) {
      groupRef.current.rotation.y = INITIAL_ROTATION_Y;
      groupRef.current.rotation.x = INITIAL_ROTATION_X;
    }
  }, []);

  useEffect(() => {
    if (resetSignal <= 0) return;
    animTimeRef.current = 0;
    camera.position.set(0, 0.02, cameraZ);
    if (controlsRef.current) {
      controlsRef.current.target.set(0, 0, 0);
      controlsRef.current.update();
    }
    if (groupRef.current) {
      groupRef.current.rotation.y = INITIAL_ROTATION_Y;
      groupRef.current.rotation.x = INITIAL_ROTATION_X;
    }
  }, [resetSignal, camera, cameraZ]);

  useEffect(() => {
    if (!zoomSignal || zoomSignal.seq <= 0) return;
    const currentDist = camera.position.length();
    const nextDist = Math.max(
      minZoomDistance,
      Math.min(maxZoomDistance, currentDist + zoomSignal.delta),
    );
    if (currentDist > 0) {
      camera.position.multiplyScalar(nextDist / currentDist);
    }
    controlsRef.current?.update();
  }, [zoomSignal, camera, minZoomDistance, maxZoomDistance]);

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
          uPixelRatio: {
            value: typeof window !== 'undefined' ? Math.min(window.devicePixelRatio, 1.75) : 1,
          },
          uPointSize: { value: 1.95 },
          uColorPrimary: { value: new THREE.Color('#19C0BA') },
          uColorHighlight: { value: new THREE.Color('#84FFF8') },
          uTime: { value: 0 },
        },
      }),
    [],
  );

  // Dual geometric polygonal lattice around globe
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

  const arcLineMaterial = useMemo(
    () =>
      new THREE.LineBasicMaterial({
        color: '#2EE5DC',
        transparent: true,
        opacity: 0.48,
      }),
    [],
  );

  // Build geodesic arcs and animated network packet descriptors
  const arcData = useMemo(() => {
    return arcs.map((arc, index) => {
      const curve = createGeodesicArcCurve(arc.from, arc.to, GLOBE_RADIUS + 0.012, 0.26);
      const pts = curve.getPoints(56);
      const lineGeom = new THREE.BufferGeometry().setFromPoints(pts);
      const lineObj = new THREE.Line(lineGeom, arcLineMaterial);
      const endPos = latLonToVector3(arc.to[0], arc.to[1], GLOBE_RADIUS + 0.015);
      const startPos = latLonToVector3(arc.from[0], arc.from[1], GLOBE_RADIUS + 0.015);
      return {
        id: arc.id,
        curve,
        lineGeom,
        lineObj,
        startPos,
        endPos,
        speed: 0.22 + (index % 4) * 0.045,
        offset: (index * 0.17) % 1,
      };
    });
  }, [arcs, arcLineMaterial]);

  // Build country hub beacons, stems, and camera-facing label sprites
  const locationNodes = useMemo(() => {
    return locations.map((loc, idx) => {
      const surfacePos = latLonToVector3(loc.coords[0], loc.coords[1], GLOBE_RADIUS + 0.014);
      const pinTopHeight = loc.primary ? 0.075 : 0.045;
      const tipPos = latLonToVector3(
        loc.coords[0],
        loc.coords[1],
        GLOBE_RADIUS + 0.014 + pinTopHeight,
      );
      const labelPos = latLonToVector3(
        loc.coords[0],
        loc.coords[1],
        GLOBE_RADIUS + 0.014 + pinTopHeight + 0.055,
      );
      const stemGeom = new THREE.BufferGeometry().setFromPoints([surfacePos, tipPos]);
      const stemObj = new THREE.Line(stemGeom, arcLineMaterial);
      const texture = createCountryLabelTexture(loc);
      const spriteMat = new THREE.SpriteMaterial({
        map: texture ?? undefined,
        transparent: true,
        depthWrite: false,
        opacity: 0.95,
      });

      return {
        loc,
        index: idx,
        surfacePos,
        tipPos,
        labelPos,
        stemGeom,
        stemObj,
        texture,
        spriteMat,
        phaseOffset: idx * 0.21,
      };
    });
  }, [locations, arcLineMaterial]);

  const nodeGeom = useMemo(() => new THREE.SphereGeometry(0.011, 10, 10), []);
  const primaryHubGeom = useMemo(() => new THREE.SphereGeometry(0.018, 14, 14), []);
  const packetHeadGeom = useMemo(() => new THREE.SphereGeometry(0.014, 10, 10), []);
  const packetTailGeom = useMemo(() => new THREE.SphereGeometry(0.009, 8, 8), []);
  const nodeMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#6BFBF3' }), []);
  const primaryHubMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#B4FFFB' }), []);
  const packetTrailMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#37E5DB',
        transparent: true,
        opacity: 0.65,
      }),
    [],
  );
  const latticeNodeGeom = useMemo(() => new THREE.SphereGeometry(0.0085, 8, 8), []);
  const pulseGeom = useMemo(() => new THREE.RingGeometry(0.018, 0.029, 24), []);
  const pulseMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#37E5DB',
        transparent: true,
        opacity: 0.68,
        side: THREE.DoubleSide,
      }),
    [],
  );
  const primaryPulseMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#9CFFF9',
        transparent: true,
        opacity: 0.85,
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
      primaryHubGeom.dispose();
      packetHeadGeom.dispose();
      packetTailGeom.dispose();
      nodeMat.dispose();
      primaryHubMat.dispose();
      packetTrailMat.dispose();
      latticeNodeGeom.dispose();
      pulseGeom.dispose();
      pulseMat.dispose();
      primaryPulseMat.dispose();
    };
  }, [
    latticeGeometry,
    outerLatticeGeometry,
    rimMaterial,
    haloMaterial,
    arcLineMaterial,
    nodeGeom,
    primaryHubGeom,
    packetHeadGeom,
    packetTailGeom,
    nodeMat,
    primaryHubMat,
    packetTrailMat,
    latticeNodeGeom,
    pulseGeom,
    pulseMat,
    primaryPulseMat,
  ]);

  useEffect(() => {
    return () => {
      arcData.forEach((a) => a.lineGeom.dispose());
    };
  }, [arcData]);

  useEffect(() => {
    return () => {
      locationNodes.forEach((n) => {
        n.stemGeom.dispose();
        n.spriteMat.dispose();
        n.texture?.dispose();
      });
    };
  }, [locationNodes]);

  useFrame((_, delta) => {
    if (!isPageVisible) return;

    const motionPaused = reducedMotion || paused;
    const dt = Math.min(delta, 0.1);
    if (!motionPaused) {
      animTimeRef.current += dt;
    }
    const elapsed = animTimeRef.current;

    const mat = pointsRef.current?.material as THREE.ShaderMaterial | undefined;
    const uTimeUniform = mat?.uniforms.uTime;
    if (uTimeUniform) {
      uTimeUniform.value = elapsed;
    }

    if (!motionPaused && groupRef.current) {
      groupRef.current.rotation.y += dt * 0.135;
      groupRef.current.rotation.x = INITIAL_ROTATION_X + Math.sin(elapsed * 0.35) * 0.032;
    }

    if (showArcs) {
      if (!motionPaused) {
        arcData.forEach((arc, i) => {
          const headMesh = leadPacketRefs.current[i];
          const tHead = (elapsed * arc.speed + arc.offset) % 1;
          if (headMesh) {
            headMesh.position.copy(arc.curve.getPoint(tHead));
          }
          const tailMesh = trailPacketRefs.current[i];
          if (tailMesh) {
            const tTail = (tHead - 0.045 + 1) % 1;
            tailMesh.position.copy(arc.curve.getPoint(tTail));
          }
        });
      }

      // Update country hub beacon pulses and front-hemisphere label visibility
      groupRef.current?.updateMatrixWorld();
      scratchCamDir.copy(camera.position).normalize();
      locationNodes.forEach((node, idx) => {
        const ring = hubRingRefs.current[idx];
        if (ring) {
          if (!motionPaused) {
            const baseScale = node.loc.primary ? 1.1 : 0.82;
            const pulseSpan = node.loc.primary ? 1.05 : 0.72;
            const scale = baseScale + pulseSpan * ((elapsed * 0.85 + node.phaseOffset) % 1);
            ring.scale.setScalar(scale);
          }
          ring.lookAt(ring.position.clone().multiplyScalar(2));
        }

        const sprite = labelSpriteRefs.current[idx];
        if (sprite && groupRef.current) {
          scratchWorldPos.copy(node.labelPos).applyMatrix4(groupRef.current.matrixWorld).normalize();
          const facing = scratchWorldPos.dot(scratchCamDir);
          // Fade out back-hemisphere labels cleanly so only visible countries appear
          const alpha = THREE.MathUtils.clamp((facing - 0.08) / 0.32, 0, 1);
          const spriteMat = sprite.material as THREE.SpriteMaterial;
          spriteMat.opacity = alpha * (node.loc.primary ? 0.98 : 0.9);
          sprite.visible = alpha > 0.02;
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

        {/* Geodesic network connections, animated packet trails & top country locations */}
        {showArcs && (
          <>
            {arcData.map((arc, i) => (
              <group key={arc.id}>
                <primitive object={arc.lineObj} />
                <mesh position={arc.startPos} geometry={nodeGeom} material={nodeMat} />
                <mesh position={arc.endPos} geometry={nodeGeom} material={nodeMat} />
                <mesh
                  ref={(el) => {
                    leadPacketRefs.current[i] = el;
                  }}
                  position={arc.curve.getPoint(arc.offset)}
                  geometry={packetHeadGeom}
                  material={primaryHubMat}
                />
                <mesh
                  ref={(el) => {
                    trailPacketRefs.current[i] = el;
                  }}
                  position={arc.curve.getPoint((arc.offset - 0.045 + 1) % 1)}
                  geometry={packetTailGeom}
                  material={packetTrailMat}
                />
              </group>
            ))}

            {locationNodes.map((node, idx) => (
              <group key={node.loc.id}>
                <primitive object={node.stemObj} />
                <mesh
                  position={node.tipPos}
                  geometry={node.loc.primary ? primaryHubGeom : nodeGeom}
                  material={node.loc.primary ? primaryHubMat : nodeMat}
                />
                <mesh
                  ref={(el) => {
                    hubRingRefs.current[idx] = el;
                  }}
                  position={node.surfacePos}
                  geometry={pulseGeom}
                  material={node.loc.primary ? primaryPulseMat : pulseMat}
                />
                <sprite
                  ref={(el) => {
                    labelSpriteRefs.current[idx] = el;
                  }}
                  position={node.labelPos}
                  scale={node.loc.primary ? [0.46, 0.115, 1] : [0.38, 0.095, 1]}
                  material={node.spriteMat}
                />
              </group>
            ))}
          </>
        )}
      </group>

      <OrbitControls
        ref={controlsRef}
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
