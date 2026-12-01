export type RgbVec3 = readonly [number, number, number];

export interface WebGlShaderContext {
  readonly VERTEX_SHADER: number;
  readonly FRAGMENT_SHADER: number;
  readonly COMPILE_STATUS: number;
  readonly LINK_STATUS: number;
  readonly createShader: (type: number) => WebGLShader | null;
  readonly shaderSource: (shader: WebGLShader, source: string) => void;
  readonly compileShader: (shader: WebGLShader) => void;
  readonly getShaderParameter: (shader: WebGLShader, pname: number) => unknown;
  readonly deleteShader: (shader: WebGLShader | null) => void;
  readonly createProgram: () => WebGLProgram | null;
  readonly attachShader: (program: WebGLProgram, shader: WebGLShader) => void;
  readonly linkProgram: (program: WebGLProgram) => void;
  readonly getProgramParameter: (
    program: WebGLProgram,
    pname: number
  ) => unknown;
  readonly deleteProgram: (program: WebGLProgram | null) => void;
}

const isWebGLSupported = (): boolean =>
  typeof globalThis.window !== 'undefined' &&
  Boolean(globalThis.window.WebGLRenderingContext);

const byteAt = (hex: string, offset: number): number =>
  Math.round(
    (Number.parseInt(hex.slice(offset, offset + 2), 16) / 255) * 1000
  ) / 1000;

const parseHexRgb = (hex: string): RgbVec3 => [
  byteAt(hex, 1),
  byteAt(hex, 3),
  byteAt(hex, 5),
];

const hexToVec3 = (raw: string): RgbVec3 | null => {
  const clean = raw.trim();
  return /^#[0-9a-fA-F]{6}$/.test(clean) ? parseHexRgb(clean) : null;
};

const resolveColorVar = (
  readVar: ((name: string) => string) | undefined,
  name: string,
  fallback: RgbVec3
): RgbVec3 => (readVar ? (hexToVec3(readVar(name)) ?? fallback) : fallback);

const compileShader = (
  gl: WebGlShaderContext,
  type: number,
  source: string
): WebGLShader | null => {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return gl.getShaderParameter(shader, gl.COMPILE_STATUS)
    ? shader
    : (gl.deleteShader(shader), null);
};

const linkProgram = (
  gl: WebGlShaderContext,
  vs: WebGLShader,
  fs: WebGLShader
): WebGLProgram | null => {
  const prog = gl.createProgram();
  if (!prog) return null;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  return gl.getProgramParameter(prog, gl.LINK_STATUS)
    ? prog
    : (gl.deleteProgram(prog), null);
};

const createProgram = (
  gl: WebGlShaderContext,
  vertex: string,
  fragment: string
): WebGLProgram | null => {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vertex);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fragment);
  return vs && fs ? linkProgram(gl, vs, fs) : null;
};

export const webglProgram = {
  isWebGLSupported,
  parseHexRgb,
  hexToVec3,
  resolveColorVar,
  compileShader,
  linkProgram,
  createProgram,
};
