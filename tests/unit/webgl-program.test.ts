import { describe, expect, it, vi } from 'vitest';
import {
  webglProgram,
  type WebGlShaderContext,
} from '../../src/theme/webgl-program.ts';

function makeGl(
  opts: {
    shader?: WebGLShader | null;
    compiled?: boolean;
    program?: WebGLProgram | null;
    linked?: boolean;
  } = {}
) {
  const deleteShader = vi.fn();
  const deleteProgram = vi.fn();
  const gl: WebGlShaderContext = {
    VERTEX_SHADER: 1,
    FRAGMENT_SHADER: 2,
    COMPILE_STATUS: 3,
    LINK_STATUS: 4,
    createShader: () => ('shader' in opts ? (opts.shader ?? null) : {}),
    shaderSource: vi.fn(),
    compileShader: vi.fn(),
    getShaderParameter: () => opts.compiled ?? true,
    deleteShader,
    createProgram: () => ('program' in opts ? (opts.program ?? null) : {}),
    attachShader: vi.fn(),
    linkProgram: vi.fn(),
    getProgramParameter: () => opts.linked ?? true,
    deleteProgram,
  };
  return { gl, deleteShader, deleteProgram };
}

describe('webgl-program shared WebGL helper', () => {
  it('compiles and links a valid shader program', () => {
    const { gl } = makeGl();
    expect(webglProgram.createProgram(gl, 'vs', 'fs')).toEqual({});
    expect(webglProgram.isWebGLSupported()).toBe(false);
    expect(webglProgram.hexToVec3(' #ff8000 ')).toEqual([1, 0.502, 0]);
    expect(webglProgram.hexToVec3('nope')).toBeNull();
    expect(
      webglProgram.resolveColorVar(() => '#000000', '--x', [1, 1, 1])
    ).toEqual([0, 0, 0]);
    expect(webglProgram.resolveColorVar(() => 'bad', '--x', [1, 1, 1])).toEqual(
      [1, 1, 1]
    );
    expect(webglProgram.resolveColorVar(undefined, '--x', [1, 1, 1])).toEqual([
      1, 1, 1,
    ]);
  });

  it('cleans up and returns null on shader or link failures', () => {
    const noShader = makeGl({ shader: null });
    expect(webglProgram.createProgram(noShader.gl, 'vs', 'fs')).toBeNull();

    const badCompile = makeGl({ compiled: false });
    expect(webglProgram.createProgram(badCompile.gl, 'vs', 'fs')).toBeNull();
    expect(badCompile.deleteShader).toHaveBeenCalledTimes(2);

    const noProg = makeGl({ program: null });
    expect(webglProgram.createProgram(noProg.gl, 'vs', 'fs')).toBeNull();

    const badLink = makeGl({ linked: false });
    expect(webglProgram.createProgram(badLink.gl, 'vs', 'fs')).toBeNull();
    expect(badLink.deleteProgram).toHaveBeenCalledTimes(1);

    // Vertex succeeds, fragment fails -> returns null
    const fragFail = makeGl();
    const fragFailGl = {
      ...fragFail.gl,
      createShader: (type: number) =>
        type === fragFail.gl.VERTEX_SHADER ? ({} as WebGLShader) : null,
    };
    expect(webglProgram.createProgram(fragFailGl, 'vs', 'fs')).toBeNull();
  });
});
