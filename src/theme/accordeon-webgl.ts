import {
  ACCORDEON_SHADERS,
  computeMeshMatrices,
  createAccordeonPlaneGeometry,
  DEFAULT_MESH_PALETTE,
  measureMeshCanvas,
  type MeshCanvasHost,
  type MeshGlContext,
  type MeshThemePalette,
} from './accordeon-shaders';

export type MeshRendererOptions = {
  readonly canvas: MeshCanvasHost;
  readonly folds?: number;
  readonly depth?: number;
  readonly radius?: number;
  readonly segments?: number;
  readonly initialProgress?: number;
  readonly palette?: MeshThemePalette;
};

export type MeshRendererInstance = {
  readonly setFoldProgress: (progress: number) => void;
  readonly getFoldProgress: () => number;
  readonly setPalette: (palette: MeshThemePalette) => void;
  readonly setTextureSource: (source: TexImageSource) => void;
  readonly resize: (width: number, height: number) => void;
  readonly render: () => void;
  readonly destroy: () => void;
};

type GlBuf = WebGLBuffer | null;
type GlResources = {
  readonly gl: MeshGlContext;
  readonly program: WebGLProgram;
  readonly posBuf: GlBuf;
  readonly uvBuf: GlBuf;
  readonly idxBuf: GlBuf;
  readonly texture: WebGLTexture | null;
  readonly indexCount: number;
};

type RenderState = Readonly<
  Record<
    | 'progress'
    | 'folds'
    | 'depth'
    | 'radius'
    | 'aspect'
    | 'unfoldedAspect'
    | 'hasTexture'
    | 'pw'
    | 'ph',
    number
  >
>;

const numOr = (v: number | undefined, d: number): number => v ?? d;
const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));

const compileGlShader = (gl: MeshGlContext, type: number, src: string) => {
  const s = gl.createShader(type);
  if (!s) return null;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  return gl.getShaderParameter(s, gl.COMPILE_STATUS)
    ? s
    : (gl.deleteShader(s), null);
};

const linkGlProgram = (gl: MeshGlContext, vs: WebGLShader, fs: WebGLShader) => {
  const p = gl.createProgram();
  if (!p) return null;
  gl.attachShader(p, vs);
  gl.attachShader(p, fs);
  gl.linkProgram(p);
  return gl.getProgramParameter(p, gl.LINK_STATUS)
    ? p
    : (gl.deleteProgram(p), null);
};

function createGlProgram(gl: MeshGlContext): WebGLProgram | null {
  const vs = compileGlShader(gl, gl.VERTEX_SHADER, ACCORDEON_SHADERS.vertex);
  const fs = compileGlShader(
    gl,
    gl.FRAGMENT_SHADER,
    ACCORDEON_SHADERS.fragment
  );
  return vs && fs ? linkGlProgram(gl, vs, fs) : null;
}

function uploadBuffer(
  gl: MeshGlContext,
  target: number,
  data: Float32Array | Uint16Array
): GlBuf {
  const buf = gl.createBuffer();
  gl.bindBuffer(target, buf);
  gl.bufferData(target, data, gl.STATIC_DRAW);
  return buf;
}

function bindFloatAttrib(
  res: GlResources,
  name: string,
  spec: readonly [GlBuf, number]
): void {
  const loc = res.gl.getAttribLocation(res.program, name);
  if (loc < 0) return;
  res.gl.bindBuffer(res.gl.ARRAY_BUFFER, spec[0]);
  res.gl.enableVertexAttribArray(loc);
  res.gl.vertexAttribPointer(loc, spec[1], res.gl.FLOAT, false, 0, 0);
}

function syncCanvasAttrs(canvas: MeshCanvasHost, pw: number, ph: number): void {
  if (!canvas.setAttribute) return;
  canvas.setAttribute('width', String(pw));
  canvas.setAttribute('height', String(ph));
}

const getGl = (c: MeshCanvasHost): MeshGlContext | null =>
  c.getContext ? c.getContext('webgl', { alpha: true, antialias: true }) : null;

function setupGlResources(
  canvas: MeshCanvasHost,
  segments?: number
): GlResources | null {
  const gl = getGl(canvas);
  if (!gl) return null;
  const program = createGlProgram(gl);
  if (!program) return null;
  const g = createAccordeonPlaneGeometry(segments);
  return {
    gl,
    program,
    posBuf: uploadBuffer(gl, gl.ARRAY_BUFFER, g.positions),
    uvBuf: uploadBuffer(gl, gl.ARRAY_BUFFER, g.uvs),
    idxBuf: uploadBuffer(gl, gl.ELEMENT_ARRAY_BUFFER, g.indices),
    texture: gl.createTexture(),
    indexCount: g.indexCount,
  };
}

function applyScalarUniforms(res: GlResources, st: RenderState): void {
  const { gl, program } = res;
  const u = (n: string) => gl.getUniformLocation(program, n);
  const mats = computeMeshMatrices(st.aspect);
  gl.uniformMatrix4fv(u('projectionMatrix'), false, mats.projection);
  gl.uniformMatrix4fv(u('modelViewMatrix'), false, mats.modelView);
  gl.uniform1f(u('uFoldProgress'), st.progress);
  gl.uniform1f(u('uFolds'), st.folds);
  gl.uniform1f(u('uDepth'), st.depth);
  gl.uniform1f(u('uRadius'), st.radius);
  gl.uniform1f(u('uAspect'), st.aspect);
  gl.uniform1f(u('uUnfoldedAspect'), st.unfoldedAspect);
  gl.uniform3f(u('uLightDir'), 0.35, 0.45, 0.82);
  gl.uniform1f(u('uHasTexture'), st.hasTexture);
  gl.uniform1i(u('uTexture'), 0);
}

function applyPaletteUniforms(res: GlResources, pal: MeshThemePalette): void {
  const { gl, program } = res;
  const u = (n: string) => gl.getUniformLocation(program, n);
  gl.uniform3f(u('uLandColor'), pal.land[0], pal.land[1], pal.land[2]);
  gl.uniform3f(u('uAccentColor'), pal.accent[0], pal.accent[1], pal.accent[2]);
  gl.uniform3f(u('uCardColor'), pal.card[0], pal.card[1], pal.card[2]);
  gl.uniform3f(u('uBorderColor'), pal.border[0], pal.border[1], pal.border[2]);
}

function drawMeshFrame(
  res: GlResources,
  st: RenderState,
  pal: MeshThemePalette
): void {
  const { gl, program } = res;
  gl.viewport(0, 0, st.pw, st.ph);
  gl.clearColor(0, 0, 0, 0);
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  gl.disable(gl.CULL_FACE);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.useProgram(program);
  bindFloatAttrib(res, 'position', [res.posBuf, 3]);
  bindFloatAttrib(res, 'uv', [res.uvBuf, 2]);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, res.idxBuf);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, res.texture);
  applyScalarUniforms(res, st);
  applyPaletteUniforms(res, pal);
  gl.drawElements(gl.TRIANGLES, res.indexCount, gl.UNSIGNED_SHORT, 0);
}

function uploadMeshTexture(res: GlResources, source: TexImageSource): void {
  const { gl, texture } = res;
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
}

function createInitialState(opts: MeshRendererOptions): RenderState {
  const m = measureMeshCanvas(opts.canvas);
  syncCanvasAttrs(opts.canvas, m.pw, m.ph);
  return {
    progress: clamp01(numOr(opts.initialProgress, 0)),
    folds: numOr(opts.folds, 2),
    depth: numOr(opts.depth, 0.42),
    radius: numOr(opts.radius, 0.05),
    aspect: m.aspect,
    unfoldedAspect: m.unfoldedAspect,
    hasTexture: 0,
    pw: m.pw,
    ph: m.ph,
  };
}

function nextResizedState(
  canvas: MeshCanvasHost,
  cur: RenderState,
  sz: readonly [number, number]
): RenderState {
  if (sz[0] <= 0 || sz[1] <= 0) return cur;
  const m = measureMeshCanvas(canvas, sz);
  syncCanvasAttrs(canvas, m.pw, m.ph);
  return { ...cur, pw: m.pw, ph: m.ph, aspect: m.aspect };
}

const loseGl = (gl: MeshGlContext): void =>
  void gl.getExtension('WEBGL_lose_context')?.loseContext();

type StateSlot = { readonly st: RenderState; readonly pal: MeshThemePalette };

function buildInstance(
  res: GlResources,
  canvas: MeshCanvasHost,
  init: StateSlot
): MeshRendererInstance {
  const slot = new Set<StateSlot>([init]);
  const cur = (): StateSlot => [...slot][0];
  const setSlot = (next: StateSlot): void =>
    void (slot.clear(), slot.add(next));
  const put = (st: RenderState): void => setSlot({ ...cur(), st });
  return {
    setFoldProgress: (p) => put({ ...cur().st, progress: clamp01(p) }),
    getFoldProgress: () => cur().st.progress,
    setPalette: (pal) => setSlot({ ...cur(), pal }),
    setTextureSource: (s) => (
      uploadMeshTexture(res, s),
      put({ ...cur().st, hasTexture: 1 })
    ),
    resize: (w, h) => put(nextResizedState(canvas, cur().st, [w, h])),
    render: () => drawMeshFrame(res, cur().st, cur().pal),
    destroy: () => loseGl(res.gl),
  };
}

export function createAccordeonMeshRenderer(
  opts: MeshRendererOptions
): MeshRendererInstance | null {
  const res = setupGlResources(opts.canvas, opts.segments);
  if (!res) return null;
  const pal = opts.palette ?? DEFAULT_MESH_PALETTE;
  return buildInstance(res, opts.canvas, { st: createInitialState(opts), pal });
}
