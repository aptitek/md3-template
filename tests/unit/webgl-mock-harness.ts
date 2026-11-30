import type { MeshGlContext } from '../../src/theme/accordeon-shaders.ts';

export interface MockGlOptions {
  readonly shaderNull?: boolean;
  readonly failVertexCompile?: boolean;
  readonly failFragmentCompile?: boolean;
  readonly programNull?: boolean;
  readonly failLink?: boolean;
  readonly missingPosAttrib?: boolean;
  readonly missingUvAttrib?: boolean;
  readonly noLoseContextExt?: boolean;
}

const locName = (loc: WebGLUniformLocation | null): string =>
  (loc as unknown as { readonly name: string }).name;

function resolveAttribLoc(name: string, opts: MockGlOptions): number {
  if (name === 'position' && !opts.missingPosAttrib) return 0;
  if (name === 'uv' && !opts.missingUvAttrib) return 1;
  return -1;
}

export function createMockWebGlHarness(opts: MockGlOptions = {}) {
  const uniforms = new Map<string, number | readonly number[]>();
  const matrixTransposes = new Map<string, boolean>();
  const shaderSources = new Map<object, string>();
  const compiledShaders = new Set<object>();
  const attachedShaders = new WeakMap<object, Set<object>>();
  const linkedPrograms = new Set<object>();
  let activeProgram: object | null = null;
  const deletedShaders: object[] = [];
  const deletedPrograms: object[] = [];
  const enabledCaps: number[] = [];
  const disabledCaps: number[] = [];
  const texParams: Array<readonly [number, number]> = [];
  const bufferUploads: Array<
    readonly [number, number, number, WebGLBuffer | null]
  > = [];
  const boundBuffers: Array<readonly [number, WebGLBuffer | null]> = [];
  const boundTextures: Array<readonly [number, WebGLTexture | null]> = [];
  const attribPointers: Array<
    readonly [number, number, number, boolean, number, number]
  > = [];
  let activeTexUnit = -1;
  let bufSeq = 0;
  let drawCalls = 0;
  let lastDrawCount = 0;
  let lostContextCount = 0;
  let viewportRect: readonly [number, number, number, number] = [0, 0, 0, 0];
  let clearMask = 0;
  let clearRgba: readonly [number, number, number, number] = [-1, -1, -1, -1];
  let blendPair: readonly [number, number] = [0, 0];
  let uploadedTexCount = 0;
  let enabledAttribs: number[] = [];
  let currentArrayBuf: WebGLBuffer | null = null;

  const gl = {
    VERTEX_SHADER: 0x8b31,
    FRAGMENT_SHADER: 0x8b30,
    COMPILE_STATUS: 0x8b81,
    LINK_STATUS: 0x8b82,
    ARRAY_BUFFER: 0x8892,
    ELEMENT_ARRAY_BUFFER: 0x8893,
    STATIC_DRAW: 0x88e4,
    FLOAT: 0x1406,
    UNSIGNED_SHORT: 0x1403,
    TRIANGLES: 0x0004,
    COLOR_BUFFER_BIT: 0x4000,
    DEPTH_BUFFER_BIT: 0x0100,
    DEPTH_TEST: 0x0b71,
    BLEND: 0x0be2,
    CULL_FACE: 0x0b44,
    SRC_ALPHA: 0x0302,
    ONE_MINUS_SRC_ALPHA: 0x0303,
    TEXTURE_2D: 0x0de1,
    TEXTURE0: 0x84c0,
    RGBA: 0x1908,
    UNSIGNED_BYTE: 0x1401,
    TEXTURE_MIN_FILTER: 0x2801,
    TEXTURE_MAG_FILTER: 0x2800,
    TEXTURE_WRAP_S: 0x2802,
    TEXTURE_WRAP_T: 0x2803,
    LINEAR: 0x2601,
    CLAMP_TO_EDGE: 0x812f,
    createShader: (type: number) =>
      opts.shaderNull ? null : ({ type } as unknown as WebGLShader),
    shaderSource: (s: WebGLShader, src: string) => {
      shaderSources.set(s, src);
    },
    compileShader: (s: WebGLShader) => {
      if (shaderSources.get(s)) compiledShaders.add(s);
    },
    getShaderParameter: (shader: WebGLShader) => {
      if (!compiledShaders.has(shader)) return false;
      const sType = (shader as unknown as { readonly type: number }).type;
      if (sType === 0x8b31 && opts.failVertexCompile) return false;
      if (sType === 0x8b30 && opts.failFragmentCompile) return false;
      return true;
    },
    deleteShader: (s: WebGLShader | null) => {
      if (s) deletedShaders.push(s);
    },
    createProgram: () =>
      opts.programNull ? null : ({ id: 'prog' } as unknown as WebGLProgram),
    attachShader: (p: WebGLProgram, s: WebGLShader) => {
      if (!p || !s) return;
      const set = attachedShaders.get(p) ?? new Set<object>();
      set.add(s);
      attachedShaders.set(p, set);
    },
    linkProgram: (p: WebGLProgram) => {
      if (p && (attachedShaders.get(p)?.size ?? 0) === 2) {
        linkedPrograms.add(p);
      }
    },
    getProgramParameter: (p: WebGLProgram) => {
      if (!p) throw new Error('null program');
      return !opts.failLink && linkedPrograms.has(p);
    },
    deleteProgram: (p: WebGLProgram | null) => {
      if (p) deletedPrograms.push(p);
    },
    useProgram: (p: WebGLProgram | null) => {
      activeProgram = p;
    },
    createBuffer: () => {
      bufSeq += 1;
      return { id: `buf-${bufSeq}` } as unknown as WebGLBuffer;
    },
    bindBuffer: (target: number, buf: WebGLBuffer | null) => {
      boundBuffers.push([target, buf]);
      if (target === 0x8892) currentArrayBuf = buf;
    },
    bufferData: (
      target: number,
      data: Float32Array | Uint16Array,
      usage: number
    ) => {
      bufferUploads.push([target, data.length, usage, currentArrayBuf]);
    },
    createTexture: () => ({ id: 'tex' }) as unknown as WebGLTexture,
    activeTexture: (unit: number) => {
      activeTexUnit = unit;
    },
    bindTexture: (target: number, tex: WebGLTexture | null) => {
      boundTextures.push([target, tex]);
    },
    texParameteri: (_target: number, pname: number, param: number) => {
      texParams.push([pname, param]);
    },
    texImage2D: () => {
      uploadedTexCount += 1;
    },
    getAttribLocation: (_p: WebGLProgram, name: string) =>
      resolveAttribLoc(name, opts),
    enableVertexAttribArray: (idx: number) => {
      enabledAttribs = [...enabledAttribs, idx];
    },
    vertexAttribPointer: (
      ...args: readonly [number, number, number, boolean, number, number]
    ) => {
      attribPointers.push(args);
    },
    getUniformLocation: (_p: WebGLProgram, name: string) =>
      name ? ({ name } as unknown as WebGLUniformLocation) : null,
    uniform1f: (loc: WebGLUniformLocation | null, x: number) => {
      if (loc) uniforms.set(locName(loc), x);
    },
    uniform1i: (loc: WebGLUniformLocation | null, x: number) => {
      if (loc) uniforms.set(locName(loc), x);
    },
    uniform2f: (loc: WebGLUniformLocation | null, x: number, y: number) => {
      if (loc) uniforms.set(locName(loc), [x, y]);
    },
    uniform3f: (
      ...args: readonly [WebGLUniformLocation | null, number, number, number]
    ) => {
      if (args[0]) uniforms.set(locName(args[0]), [args[1], args[2], args[3]]);
    },
    uniformMatrix4fv: (
      loc: WebGLUniformLocation | null,
      transpose: boolean,
      val: Float32Array
    ) => {
      if (!loc) return;
      const key = locName(loc);
      matrixTransposes.set(key, transpose);
      uniforms.set(key, Array.from(val));
    },
    viewport: (...rect: readonly [number, number, number, number]) => {
      viewportRect = rect;
    },
    clearColor: (...rgba: readonly [number, number, number, number]) => {
      clearRgba = rgba;
    },
    clear: (mask: number) => {
      clearMask = mask;
    },
    enable: (cap: number) => {
      enabledCaps.push(cap);
    },
    disable: (cap: number) => {
      disabledCaps.push(cap);
    },
    blendFunc: (s: number, d: number) => {
      blendPair = [s, d];
    },
    drawArrays: (_m: number, _first: number, count: number) => {
      drawCalls += 1;
      lastDrawCount = count;
    },
    drawElements: (_m: number, count: number) => {
      drawCalls += 1;
      lastDrawCount = count;
    },
    getExtension: (extName: string) =>
      extName === 'WEBGL_lose_context' && !opts.noLoseContextExt
        ? {
            loseContext: () => {
              lostContextCount += 1;
            },
          }
        : null,
  } as unknown as MeshGlContext;

  return {
    gl,
    uniforms,
    matrixTransposes,
    shaderSources,
    deletedShaders,
    deletedPrograms,
    enabledCaps,
    disabledCaps,
    texParams,
    bufferUploads,
    boundBuffers,
    boundTextures,
    attribPointers,
    getStats: () => ({
      activeProgram,
      activeTexUnit,
      drawCalls,
      lastDrawCount,
      lostContextCount,
      viewportRect,
      clearMask,
      clearRgba,
      blendPair,
      uploadedTexCount,
      enabledAttribs,
    }),
  };
}
