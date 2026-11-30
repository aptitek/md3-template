import {
  DEFAULT_GALAXY_PALETTE,
  GALAXY_SHADERS,
  galaxyShaders,
  type GalaxyCanvasHost,
  type GalaxyConfig,
  type GalaxyGlContext,
  type GalaxyPalette,
  type GalaxyVec3,
} from './galaxy-shaders';

export interface GalaxyPointerState {
  readonly x: number;
  readonly y: number;
  readonly active: number;
}

export interface GalaxyRendererOptions {
  readonly canvas: GalaxyCanvasHost;
  readonly config: GalaxyConfig;
  readonly palette?: GalaxyPalette;
}

export interface GalaxyRenderer {
  readonly render: (timeSec: number) => void;
  readonly resize: (width: number, height: number) => void;
  readonly setConfig: (config: GalaxyConfig) => void;
  readonly setPalette: (palette: GalaxyPalette) => void;
  readonly setPointer: (pointer: GalaxyPointerState) => void;
  readonly getPointer: () => GalaxyPointerState;
  readonly destroy: () => void;
}

interface GalaxyGlBundle {
  readonly gl: GalaxyGlContext;
  readonly program: WebGLProgram;
  readonly quadBuffer: WebGLBuffer | null;
}

interface GalaxyFrameModel {
  readonly cfg: GalaxyConfig;
  readonly pal: GalaxyPalette;
  readonly ptr: GalaxyPointerState;
  readonly pw: number;
  readonly ph: number;
  readonly aspect: number;
}

const QUAD_VERTS = new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]);

function buildShader(
  gl: GalaxyGlContext,
  kind: number,
  source: string
): WebGLShader | null {
  const sh = gl.createShader(kind);
  if (!sh) return null;
  gl.shaderSource(sh, source);
  gl.compileShader(sh);
  return gl.getShaderParameter(sh, gl.COMPILE_STATUS)
    ? sh
    : (gl.deleteShader(sh), null);
}

function linkShaders(
  gl: GalaxyGlContext,
  vs: WebGLShader,
  fs: WebGLShader
): WebGLProgram | null {
  const prog = gl.createProgram();
  if (!prog) return null;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  return gl.getProgramParameter(prog, gl.LINK_STATUS)
    ? prog
    : (gl.deleteProgram(prog), null);
}

function buildProgram(gl: GalaxyGlContext): WebGLProgram | null {
  const vs = buildShader(gl, gl.VERTEX_SHADER, GALAXY_SHADERS.vertex);
  const fs = buildShader(gl, gl.FRAGMENT_SHADER, GALAXY_SHADERS.fragment);
  return vs && fs ? linkShaders(gl, vs, fs) : null;
}

const openGlContext = (c: GalaxyCanvasHost): GalaxyGlContext | null =>
  c.getContext
    ? c.getContext('webgl', { alpha: true, premultipliedAlpha: true })
    : null;

function acquireBundle(canvas: GalaxyCanvasHost): GalaxyGlBundle | null {
  const gl = openGlContext(canvas);
  if (!gl) return null;
  const program = buildProgram(gl);
  if (!program) return null;
  const quadBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, QUAD_VERTS, gl.STATIC_DRAW);
  return { gl, program, quadBuffer };
}

function writeCanvasDims(
  canvas: GalaxyCanvasHost,
  pw: number,
  ph: number
): void {
  if (!canvas.setAttribute) return;
  canvas.setAttribute('width', String(pw));
  canvas.setAttribute('height', String(ph));
}

const setVec3Uniform = (b: GalaxyGlBundle, name: string, v: GalaxyVec3): void =>
  b.gl.uniform3f(b.gl.getUniformLocation(b.program, name), v[0], v[1], v[2]);

function uploadMotionUniforms(
  b: GalaxyGlBundle,
  m: GalaxyFrameModel,
  t: number
): void {
  const { gl, program } = b;
  const loc = (k: string) => gl.getUniformLocation(program, k);
  const c = m.cfg;
  gl.uniform1f(loc('uTime'), t);
  gl.uniform3f(loc('uResolution'), m.pw, m.ph, m.aspect);
  gl.uniform2f(loc('uFocal'), c.focalX, c.focalY);
  gl.uniform2f(loc('uRotation'), c.rotX, c.rotY);
  gl.uniform1f(loc('uStarSpeed'), t * c.starSpeed * 0.1);
  gl.uniform1f(loc('uDensity'), c.density);
  gl.uniform1f(loc('uHueShift'), c.hueShift);
  gl.uniform1f(loc('uSpeed'), c.speed);
  gl.uniform1f(loc('uRotationSpeed'), c.rotationSpeed);
}

const forceDir = (m: GalaxyConfig['repulsionMode']): number =>
  m === 'attract' ? 1 : -1;

function uploadEffectUniforms(b: GalaxyGlBundle, m: GalaxyFrameModel): void {
  const { gl, program } = b;
  const loc = (k: string) => gl.getUniformLocation(program, k);
  const c = m.cfg;
  gl.uniform2f(loc('uMouse'), m.ptr.x, m.ptr.y);
  gl.uniform1f(loc('uGlowIntensity'), c.glowIntensity);
  gl.uniform1f(loc('uSaturation'), c.saturation);
  gl.uniform1f(loc('uMouseRepulsion'), c.mouseRepulsion ? 1 : 0);
  gl.uniform1f(loc('uRepulsionDir'), forceDir(c.repulsionMode));
  gl.uniform1f(loc('uTwinkleIntensity'), c.twinkleIntensity);
  gl.uniform1f(loc('uRepulsionStrength'), c.repulsionStrength);
  gl.uniform1f(loc('uMouseActiveFactor'), m.ptr.active);
  gl.uniform1f(loc('uAutoCenterRepulsion'), c.autoCenterRepulsion);
  gl.uniform1f(loc('uTransparent'), c.transparent ? 1 : 0);
  gl.uniform1f(loc('uSpikeCount'), c.spikeCount);
  gl.uniform1f(loc('uSpikeAngle'), c.spikeAngleRad);
}

function uploadColorUniforms(b: GalaxyGlBundle, p: GalaxyPalette): void {
  setVec3Uniform(b, 'uBgColor', p.bg);
  setVec3Uniform(b, 'uSurfaceColor', p.surface);
  setVec3Uniform(b, 'uStarRed', p.starRed);
  setVec3Uniform(b, 'uStarYellow', p.starYellow);
  setVec3Uniform(b, 'uStarBlue', p.starBlue);
  setVec3Uniform(b, 'uStarWhite', p.starWhite);
}

function renderGalaxyPass(
  b: GalaxyGlBundle,
  m: GalaxyFrameModel,
  t: number
): void {
  const { gl, program, quadBuffer } = b;
  gl.viewport(0, 0, m.pw, m.ph);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.useProgram(program);
  const posLoc = gl.getAttribLocation(program, 'position');
  if (posLoc >= 0) {
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);
  }
  uploadMotionUniforms(b, m, t);
  uploadEffectUniforms(b, m);
  uploadColorUniforms(b, m.pal);
  gl.drawArrays(gl.TRIANGLES, 0, 6);
}

function computeResizedModel(
  canvas: GalaxyCanvasHost,
  cur: GalaxyFrameModel,
  dims: readonly [number, number]
): GalaxyFrameModel {
  if (dims[0] <= 0 || dims[1] <= 0) return cur;
  const next = galaxyShaders.measureGalaxyCanvas(canvas, dims);
  writeCanvasDims(canvas, next.pw, next.ph);
  return { ...cur, pw: next.pw, ph: next.ph, aspect: next.aspect };
}

function bindRendererState(
  bundle: GalaxyGlBundle,
  canvas: GalaxyCanvasHost,
  initial: GalaxyFrameModel
): GalaxyRenderer {
  const box = new Set<GalaxyFrameModel>([initial]);
  const read = (): GalaxyFrameModel => [...box][0];
  const write = (next: GalaxyFrameModel): void =>
    void (box.clear(), box.add(next));
  return {
    render: (timeSec) => renderGalaxyPass(bundle, read(), timeSec),
    resize: (w, h) => write(computeResizedModel(canvas, read(), [w, h])),
    setConfig: (cfg) => write({ ...read(), cfg }),
    setPalette: (pal) => write({ ...read(), pal }),
    setPointer: (ptr) => write({ ...read(), ptr }),
    getPointer: () => read().ptr,
    destroy: () =>
      void bundle.gl.getExtension('WEBGL_lose_context')?.loseContext(),
  };
}

function createGalaxyRenderer(
  opts: GalaxyRendererOptions
): GalaxyRenderer | null {
  const bundle = acquireBundle(opts.canvas);
  if (!bundle) return null;
  const dims = galaxyShaders.measureGalaxyCanvas(opts.canvas);
  writeCanvasDims(opts.canvas, dims.pw, dims.ph);
  return bindRendererState(bundle, opts.canvas, {
    cfg: opts.config,
    pal: opts.palette ?? DEFAULT_GALAXY_PALETTE,
    ptr: { x: 0.5, y: 0.5, active: 0 },
    pw: dims.pw,
    ph: dims.ph,
    aspect: dims.aspect,
  });
}

export const galaxyWebgl = {
  createGalaxyRenderer,
} as const;
