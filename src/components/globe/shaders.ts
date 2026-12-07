export const GLOBE_ATMOSPHERE_VERTEX = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewDir;

  void main() {
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPosition.xyz);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

export const GLOBE_RIM_FRAGMENT = /* glsl */ `
  uniform vec3 uColorInner;
  uniform vec3 uColorRim;
  uniform float uIntensity;
  varying vec3 vNormal;
  varying vec3 vViewDir;

  void main() {
    float ndotv = max(dot(normalize(vNormal), normalize(vViewDir)), 0.0);
    float fresnel = pow(1.0 - ndotv, 2.8);
    float coreSheen = pow(1.0 - ndotv, 1.4) * 0.28;
    vec3 color = mix(uColorInner, uColorRim, fresnel);
    float alpha = clamp(fresnel * uIntensity + coreSheen, 0.0, 0.92);
    gl_FragColor = vec4(color, alpha);
  }
`;

export const GLOBE_HALO_FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  varying vec3 vNormal;
  varying vec3 vViewDir;

  void main() {
    float ndotv = dot(normalize(vNormal), normalize(vViewDir));
    float intensity = pow(clamp(0.66 - ndotv, 0.0, 1.0), 3.4);
    gl_FragColor = vec4(uColor, intensity * 0.56);
  }
`;

export const LAND_DOTS_VERTEX = /* glsl */ `
  uniform float uPixelRatio;
  uniform float uPointSize;
  attribute float aPhase;
  varying float vFacing;
  varying float vPhase;

  void main() {
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vec3 normalView = normalize(normalMatrix * normalize(position));
    vec3 viewDir = normalize(-mvPosition.xyz);
    vFacing = dot(normalView, viewDir);
    vPhase = aPhase;
    gl_PointSize = uPointSize * uPixelRatio * (2.8 / max(-mvPosition.z, 0.5));
    gl_Position = projectionMatrix * mvPosition;
  }
`;

export const LAND_DOTS_FRAGMENT = /* glsl */ `
  uniform vec3 uColorPrimary;
  uniform vec3 uColorHighlight;
  uniform float uTime;
  varying float vFacing;
  varying float vPhase;

  void main() {
    if (vFacing < -0.02) discard;
    vec2 uv = gl_PointCoord - vec2(0.5);
    float dist = length(uv);
    if (dist > 0.5) discard;

    float softEdge = smoothstep(0.5, 0.08, dist);
    float depthShade = smoothstep(-0.02, 0.72, vFacing);
    float shimmer = 0.78 + 0.22 * sin(uTime * 1.5 + vPhase * 6.2831);
    vec3 color = mix(uColorPrimary * 0.65, uColorHighlight, depthShade * shimmer);
    float alpha = softEdge * (0.34 + 0.66 * depthShade);
    gl_FragColor = vec4(color, alpha);
  }
`;
