import { describe, expect, it } from 'vitest';
import {
  ACCORDEON_SHADERS,
  computeMeshMatrices,
  createAccordeonPlaneGeometry,
  DEFAULT_MESH_PALETTE,
  isMeshWebGLSupported,
  measureMeshCanvas,
  resolveMeshThemePalette,
} from '../../src/theme/accordeon-shaders.ts';

describe('Accordeon Shaders, Geometry & Theme Palette Math', () => {
  it('detects WebGL support across SSR and browser window states', () => {
    const prev = Reflect.get(globalThis, 'window');
    try {
      Reflect.deleteProperty(globalThis, 'window');
      expect(isMeshWebGLSupported()).toBe(false);

      Reflect.set(globalThis, 'window', {});
      expect(isMeshWebGLSupported()).toBe(false);

      Reflect.set(globalThis, 'window', {
        WebGLRenderingContext: function Gl() {},
      });
      expect(isMeshWebGLSupported()).toBe(true);
    } finally {
      if (prev === undefined) {
        Reflect.deleteProperty(globalThis, 'window');
      } else {
        Reflect.set(globalThis, 'window', prev);
      }
    }
  });

  it('measures canvas pixel dimensions, DPR clamping, and portrait/landscape aspect ratios', () => {
    const prev = Reflect.get(globalThis, 'window');
    try {
      Reflect.deleteProperty(globalThis, 'window');
      expect(measureMeshCanvas({})).toEqual({
        pw: 400,
        ph: 400,
        aspect: 1,
        unfoldedAspect: 1,
      });

      Reflect.set(globalThis, 'window', { devicePixelRatio: 0 });
      expect(
        measureMeshCanvas({ clientWidth: 600, clientHeight: 300 })
      ).toEqual({
        pw: 600,
        ph: 300,
        aspect: 2,
        unfoldedAspect: 2,
      });

      Reflect.set(globalThis, 'window', { devicePixelRatio: 3 });
      expect(
        measureMeshCanvas({ clientWidth: 200, clientHeight: 400 })
      ).toEqual({
        pw: 400,
        ph: 800,
        aspect: 0.5,
        unfoldedAspect: 1.25,
      });

      Reflect.set(globalThis, 'window', { devicePixelRatio: 1.5 });
      expect(
        measureMeshCanvas({ clientWidth: 100, clientHeight: 100 }, [300, 200])
      ).toEqual({
        pw: 450,
        ph: 300,
        aspect: 1.5,
        unfoldedAspect: 1.5,
      });
    } finally {
      if (prev === undefined) {
        Reflect.deleteProperty(globalThis, 'window');
      } else {
        Reflect.set(globalThis, 'window', prev);
      }
    }
  });

  it('resolves all 4 theme palette colors and rejects malformed hex strings', () => {
    expect(resolveMeshThemePalette()).toEqual(DEFAULT_MESH_PALETTE);

    const customVars: Readonly<Record<string, string>> = {
      '--theme-surface-container-high': ' #002b36 ',
      '--theme-info': '#39FF14',
      '--theme-surface-container-lowest': '#073642',
      '--theme-outline-variant': '#586e75',
    };
    const custom = resolveMeshThemePalette((name) => customVars[name] ?? '');
    expect(custom).toEqual({
      land: [0, 0.169, 0.212],
      accent: [0.224, 1, 0.078],
      card: [0.027, 0.212, 0.259],
      border: [0.345, 0.431, 0.459],
    });

    const malformedVars: Readonly<Record<string, string>> = {
      '--theme-surface-container-high': 'prefix#002b36',
      '--theme-info': '#39ff14suffix',
      '--theme-surface-container-lowest': '#fff',
      '--theme-outline-variant': '',
    };
    expect(
      resolveMeshThemePalette((name) => malformedVars[name] ?? '')
    ).toEqual(DEFAULT_MESH_PALETTE);
  });

  it('builds subdivided plane geometry with exact vertex, UV, and quad triangle indices', () => {
    const defaultGeom = createAccordeonPlaneGeometry();
    expect(defaultGeom.positions).toHaveLength(65 * 3 * 3);
    expect(defaultGeom.uvs).toHaveLength(65 * 3 * 2);
    expect(defaultGeom.indices).toHaveLength(64 * 2 * 6);
    expect(defaultGeom.indexCount).toBe(768);

    const minGeom = createAccordeonPlaneGeometry(1);
    expect(minGeom.positions).toHaveLength(3 * 3 * 3);
    expect(Array.from(minGeom.positions.slice(0, 9))).toEqual([
      -1, 1, 0, 0, 1, 0, 1, 1, 0,
    ]);
    expect(Array.from(minGeom.positions.slice(-3))).toEqual([1, -1, 0]);
    expect(Array.from(minGeom.uvs.slice(0, 6))).toEqual([0, 1, 0.5, 1, 1, 1]);
    expect(Array.from(minGeom.uvs.slice(-2))).toEqual([1, 0]);
    expect(minGeom.indexCount).toBe(24);
    expect(Array.from(minGeom.indices)).toEqual([
      0, 3, 1, 3, 4, 1, 1, 4, 2, 4, 5, 2, 3, 6, 4, 6, 7, 4, 4, 7, 5, 7, 8, 5,
    ]);
  });

  it('computes perspective and modelView 4x4 column-major matrices', () => {
    const { projection, modelView } = computeMeshMatrices(2);
    expect(projection).toHaveLength(16);
    expect(modelView).toHaveLength(16);
    const expectedF = 1 / Math.tan((40 * Math.PI) / 360);
    expect(projection[0]).toBeCloseTo(expectedF / 2, 5);
    expect(projection[5]).toBeCloseTo(expectedF, 5);
    expect(projection[10]).toBeCloseTo(100.1 / -99.9, 5);
    expect(projection[11]).toBe(-1);
    expect(projection[14]).toBeCloseTo(20 / -99.9, 5);
    expect(projection[15]).toBe(0);
    expect(Array.from(modelView)).toEqual([
      2, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, -3, 1,
    ]);
  });

  it('exports beveled W-fold vertex shader and SDF rounded fragment shader', () => {
    expect(ACCORDEON_SHADERS.vertex).toContain('uniform float uFoldProgress;');
    expect(ACCORDEON_SHADERS.vertex).toContain('uniform float uFolds;');
    expect(ACCORDEON_SHADERS.vertex).toContain('uniform float uDepth;');
    expect(ACCORDEON_SHADERS.vertex).toContain('float r = 0.08;');
    expect(ACCORDEON_SHADERS.vertex).toContain(
      'computedNormal = normalize(vec3(-dzdx, 0.0, 1.0));'
    );
    expect(ACCORDEON_SHADERS.fragment).toContain('float roundedBoxSdf');
    expect(ACCORDEON_SHADERS.fragment).toContain('getProceduralMapColor');
    expect(ACCORDEON_SHADERS.fragment).toContain('float ao = 1.0 - smoothstep');
    expect(ACCORDEON_SHADERS.fragment).toContain(
      'float bezelHighlight = spec * vBezel * 0.22;'
    );
    expect(ACCORDEON_SHADERS.vertex).toContain('precision highp float;');
    expect(ACCORDEON_SHADERS.fragment).toContain(
      'texture2D(uTexture,vec2(vUv.x,1.0-vUv.y))'
    );
  });
});
