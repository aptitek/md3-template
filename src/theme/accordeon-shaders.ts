export type MeshGlContext = WebGLRenderingContext;

export type MeshCanvasHost = {
  readonly clientWidth?: number;
  readonly clientHeight?: number;
  readonly parentElement?: Element | null;
  readonly getAttribute?: (name: string) => string | null;
  readonly setAttribute?: (name: string, value: string) => void;
  readonly closest?: (selector: string) => Element | null;
  readonly getContext?: (
    id: 'webgl',
    opts?: WebGLContextAttributes
  ) => MeshGlContext | null;
};

type RgbVec3 = readonly [number, number, number];

export type MeshThemePalette = {
  readonly land: RgbVec3;
  readonly accent: RgbVec3;
  readonly card: RgbVec3;
  readonly border: RgbVec3;
};

export const DEFAULT_MESH_PALETTE: MeshThemePalette = {
  land: [0.933, 0.91, 0.835],
  accent: [0.165, 0.631, 0.596],
  card: [0.992, 0.965, 0.89],
  border: [0.576, 0.631, 0.631],
} as const;

export function isMeshWebGLSupported(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean(window.WebGLRenderingContext);
}

function resolveDpr(): number {
  if (typeof window === 'undefined') return 1;
  return Math.min(window.devicePixelRatio || 1, 2);
}

const pickDim = (
  override: readonly [number, number] | undefined,
  idx: 0 | 1,
  client?: number
): number => (override ? override[idx] : client || 400);

export function measureMeshCanvas(
  canvas: MeshCanvasHost,
  overrideSize?: readonly [number, number]
) {
  const width = pickDim(overrideSize, 0, canvas.clientWidth);
  const height = pickDim(overrideSize, 1, canvas.clientHeight);
  const dpr = resolveDpr();
  const aspect = width / height;
  const unfoldedAspect = width < height ? aspect * 2.5 : aspect;
  return {
    pw: Math.round(width * dpr),
    ph: Math.round(height * dpr),
    aspect,
    unfoldedAspect,
  };
}

const round3 = (n: number): number => Math.round(n * 1000) / 1000;

const hexChannel = (hex: string, offset: number): number =>
  round3(Number.parseInt(hex.slice(offset, offset + 2), 16) / 255);

function parseHexToRgbVec3(raw: string): RgbVec3 | null {
  const cleaned = raw.trim();
  if (!/^#[0-9a-fA-F]{6}$/.test(cleaned)) return null;
  return [
    hexChannel(cleaned, 1),
    hexChannel(cleaned, 3),
    hexChannel(cleaned, 5),
  ];
}

function resolvePaletteColor(
  readVar: ((name: string) => string) | undefined,
  varName: string,
  fallback: RgbVec3
): RgbVec3 {
  if (!readVar) return fallback;
  return parseHexToRgbVec3(readVar(varName)) ?? fallback;
}

export function resolveMeshThemePalette(
  readVar?: (name: string) => string
): MeshThemePalette {
  return {
    land: resolvePaletteColor(
      readVar,
      '--theme-surface-container-high',
      DEFAULT_MESH_PALETTE.land
    ),
    accent: resolvePaletteColor(
      readVar,
      '--theme-info',
      DEFAULT_MESH_PALETTE.accent
    ),
    card: resolvePaletteColor(
      readVar,
      '--theme-surface-container-lowest',
      DEFAULT_MESH_PALETTE.card
    ),
    border: resolvePaletteColor(
      readVar,
      '--theme-outline-variant',
      DEFAULT_MESH_PALETTE.border
    ),
  };
}

const quadIndices = (stride: number, ix: number, iy: number): number[] => {
  const a = iy * stride + ix;
  const b = (iy + 1) * stride + ix;
  return [a, b, a + 1, b, b + 1, a + 1];
};

export function createAccordeonPlaneGeometry(segments?: number) {
  const nx = Math.max(2, Math.floor(segments ?? 64));
  const cols = Array.from({ length: nx + 1 }, (_, ix) => ix);
  const positions = new Float32Array(
    [0, 1, 2].flatMap((iy) =>
      cols.flatMap((ix) => [(ix / nx) * 2 - 1, 1 - iy, 0])
    )
  );
  const uvs = new Float32Array(
    [0, 1, 2].flatMap((iy) => cols.flatMap((ix) => [ix / nx, 1 - iy / 2]))
  );
  const indices = new Uint16Array(
    [0, 1].flatMap((iy) =>
      Array.from({ length: nx }, (_, ix) => quadIndices(nx + 1, ix, iy)).flat()
    )
  );
  return { positions, uvs, indices, indexCount: indices.length };
}

function buildProj(aspect: number): Float32Array {
  const f = 1 / Math.tan((40 * Math.PI) / 360);
  const nf = 1 / (0.1 - 100);
  const m = new Float32Array(16);
  m.set([f / aspect], 0);
  m.set([f], 5);
  m.set([100.1 * nf, -1], 10);
  m.set([20 * nf], 14);
  return m;
}

function buildMv(aspect: number): Float32Array {
  const m = new Float32Array(16);
  m.set([aspect], 0);
  m.set([1], 5);
  m.set([1], 10);
  m.set([-3, 1], 14);
  return m;
}

export const computeMeshMatrices = (aspect: number) => ({
  projection: buildProj(aspect),
  modelView: buildMv(aspect),
});

export const ACCORDEON_SHADERS = {
  vertex: /* glsl */ `
precision highp float;
attribute vec3 position; attribute vec2 uv;
uniform mat4 modelViewMatrix; uniform mat4 projectionMatrix;
uniform float uFoldProgress; uniform float uFolds; uniform float uDepth;
varying vec2 vUv; varying vec3 vNormal; varying vec3 vPosition;
varying float vDepth; varying float vBezel;
void main() {
  vUv = uv; vec3 pos = position;
  // Beveled W-fold: flat facets with a tight rounded bezel at creases
  float panelCount = uFolds * 2.0;
  float t2 = mod(uv.x * panelCount, 2.0);
  float signVal = t2 > 1.0 ? -1.0 : 1.0;
  float s = t2 > 1.0 ? 2.0 - t2 : t2;
  float r = 0.08;
  float z = -r * 0.5 - (s - r); float ds = -1.0; float bezelFactor = 0.0;
  if (s < r) {
    float u = s / r; z = -0.5 * r * (u * u); ds = -u; bezelFactor = 1.0 - u;
  } else if (s > 1.0 - r) {
    float u = (1.0 - s) / r; z = -1.0 + 0.5 * r * (u * u); ds = -(1.0 - u); bezelFactor = 1.0 - u;
  }
  float xScale = mix(1.0, 0.46, uFoldProgress);
  pos.x *= xScale;
  float zOffset = (z + 0.5) * uDepth * uFoldProgress;
  pos.z += zOffset; vDepth = z * uDepth * uFoldProgress; vBezel = bezelFactor * uFoldProgress;
  float dzdx = (ds * signVal * panelCount * uDepth * uFoldProgress) / (2.0 * xScale);
  vec3 computedNormal = normalize(vec3(-dzdx, 0.0, 1.0));
  vNormal = computedNormal; vPosition = pos;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
}
`,
  fragment: /* glsl */ `
precision highp float;
uniform sampler2D uTexture; uniform float uHasTexture;
uniform float uFoldProgress; uniform float uRadius;
uniform float uAspect; uniform float uUnfoldedAspect;
uniform vec3 uLightDir; uniform vec3 uLandColor;
uniform vec3 uAccentColor; uniform vec3 uCardColor; uniform vec3 uBorderColor;
varying vec2 vUv; varying vec3 vNormal; varying vec3 vPosition;
varying float vDepth; varying float vBezel;
float roundedBoxSdf(vec2 p, vec2 b, float r) {
  vec2 d = abs(p) - b + vec2(r);
  return min(max(d.x, d.y), 0.0) + length(max(d, 0.0)) - r;
}
vec4 getProceduralMapColor(vec2 uv, float unfoldedAspect) {
  vec2 p = vec2((uv.x - 0.5) * unfoldedAspect, uv.y - 0.5);
  vec3 color = uLandColor;
  float dotDist = length(abs(fract(p * 14.0) - 0.5));
  color = mix(color, uAccentColor, (1.0 - smoothstep(0.04, 0.08, dotDist)) * 0.38);
  color = mix(color, uCardColor, (1.0 - smoothstep(0.042, 0.052, abs(p.y + 0.325 * p.x))) * 0.88);
  float cardDist = roundedBoxSdf(p, vec2(0.16, 0.10), 0.035);
  vec3 insideCard = mix(uCardColor, uAccentColor, 1.0 - smoothstep(0.022, 0.026, length(p - vec2(0.0, 0.032))));
  insideCard = mix(insideCard, uBorderColor, 1.0 - smoothstep(0.0, 0.004, roundedBoxSdf(p - vec2(0.0, -0.038), vec2(0.088, 0.011), 0.011)));
  insideCard = mix(insideCard, uBorderColor, 1.0 - smoothstep(0.004, 0.011, abs(cardDist)));
  return vec4(mix(color, insideCard, 1.0 - smoothstep(0.0, 0.005, cardDist)), 1.0);
}
void main() {
  float xSpan = uAspect * mix(1.0, 0.46, uFoldProgress);
  vec2 pBox = vec2((vUv.x - 0.5) * xSpan, vUv.y - 0.5);
  float dist = roundedBoxSdf(pBox, vec2(0.5 * xSpan, 0.5), uRadius);
  float alpha = 1.0 - smoothstep(-0.004, 0.005, dist);
  if (alpha <= 0.0) { discard; }
  vec4 color = uHasTexture > 0.5 ? texture2D(uTexture, vUv) : getProceduralMapColor(vUv, uUnfoldedAspect);
  float rim = (1.0 - smoothstep(0.0, 0.008, abs(dist + 0.004))) * 0.42;
  vec3 baseRgb = mix(color.rgb, uBorderColor, rim);
  vec3 norm = normalize(vNormal);
  vec3 lightDir = normalize(uLightDir);
  float diffuse = max(0.0, dot(norm, lightDir));
  float ao = 1.0 - smoothstep(-0.04, -0.35, vDepth) * 0.32 * uFoldProgress;
  float shade = mix(1.0, (0.76 + 0.28 * diffuse) * ao, uFoldProgress);
  float spec = pow(max(0.0, dot(norm, normalize(lightDir + vec3(0.0, 0.0, 1.0)))), 18.0);
  float bezelHighlight = spec * vBezel * 0.22;
  vec3 sunLift = vec3(0.992, 0.965, 0.890) * (bezelHighlight + diffuse * 0.04 * uFoldProgress);
  vec3 shaded = clamp(baseRgb * shade + sunLift, 0.0, 1.0);
  float outAlpha = color.a * alpha;
  gl_FragColor = vec4(shaded * outAlpha, outAlpha);
}
`,
} as const;
