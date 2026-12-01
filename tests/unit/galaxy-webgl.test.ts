import { describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_GALAXY_PALETTE,
  GALAXY_SHADERS,
  galaxyShaders,
  type GalaxyCanvasHost,
} from '../../src/theme/galaxy-shaders.ts';
import { galaxyWebgl } from '../../src/theme/galaxy-webgl.ts';
import { createMockWebGlHarness } from './webgl-mock-harness.ts';

const BASE_CFG = galaxyShaders.resolveGalaxyConfig({});

describe('Galaxy WebGL Renderer', () => {
  it('returns null safely when context acquisition, shader compilation, or linking fails', () => {
    expect(
      galaxyWebgl.createGalaxyRenderer({ canvas: {}, config: BASE_CFG })
    ).toBeNull();
    expect(
      galaxyWebgl.createGalaxyRenderer({
        canvas: { getContext: () => null },
        config: BASE_CFG,
      })
    ).toBeNull();

    const shNull = createMockWebGlHarness({ shaderNull: true });
    expect(
      galaxyWebgl.createGalaxyRenderer({
        canvas: { getContext: () => shNull.gl },
        config: BASE_CFG,
      })
    ).toBeNull();

    const vsFail = createMockWebGlHarness({ failVertexCompile: true });
    expect(
      galaxyWebgl.createGalaxyRenderer({
        canvas: { getContext: () => vsFail.gl },
        config: BASE_CFG,
      })
    ).toBeNull();
    expect(vsFail.deletedShaders).toHaveLength(1);

    const fsFail = createMockWebGlHarness({ failFragmentCompile: true });
    expect(
      galaxyWebgl.createGalaxyRenderer({
        canvas: { getContext: () => fsFail.gl },
        config: BASE_CFG,
      })
    ).toBeNull();
    expect(fsFail.deletedShaders).toHaveLength(1);

    const progNull = createMockWebGlHarness({ programNull: true });
    expect(
      galaxyWebgl.createGalaxyRenderer({
        canvas: { getContext: () => progNull.gl },
        config: BASE_CFG,
      })
    ).toBeNull();

    const linkFail = createMockWebGlHarness({ failLink: true });
    expect(
      galaxyWebgl.createGalaxyRenderer({
        canvas: { getContext: () => linkFail.gl },
        config: BASE_CFG,
      })
    ).toBeNull();
    expect(linkFail.deletedPrograms).toHaveLength(1);
  });

  it('uploads fullscreen quad, motion/effect/Kelvin uniforms, resizes, and releases context', () => {
    const attrs = new Map<string, string>();
    const harness = createMockWebGlHarness();
    const getCtx = vi.fn(() => harness.gl);
    const canvas: GalaxyCanvasHost = {
      clientWidth: 800,
      clientHeight: 400,
      setAttribute: (k, v) => void attrs.set(k, v),
      getContext: getCtx,
    };

    const renderer = galaxyWebgl.createGalaxyRenderer({
      canvas,
      config: BASE_CFG,
    });
    expect(renderer).not.toBeNull();
    if (!renderer) return;

    expect(getCtx).toHaveBeenCalledWith('webgl', {
      alpha: true,
      premultipliedAlpha: true,
    });
    expect([...harness.shaderSources.values()]).toEqual([
      GALAXY_SHADERS.vertex,
      GALAXY_SHADERS.fragment,
    ]);
    expect(harness.bufferUploads).toEqual([
      [0x8892, 12, 0x88e4, { id: 'buf-1' }],
    ]);
    expect(attrs.get('width')).toBe('600');
    expect(attrs.get('height')).toBe('300');
    expect(renderer.getPointer()).toEqual({ x: 0.5, y: 0.5, active: 0 });

    renderer.setPointer({ x: 0.25, y: 0.75, active: 0.9 });
    expect(renderer.getPointer()).toEqual({ x: 0.25, y: 0.75, active: 0.9 });

    const useProgramSpy = vi.spyOn(harness.gl, 'useProgram');
    harness.boundBuffers.length = 0;
    renderer.render(10);
    expect(useProgramSpy).toHaveBeenCalledTimes(1);

    const stats = harness.getStats();
    expect(stats.viewportRect).toEqual([0, 0, 600, 300]);
    expect(stats.clearRgba).toEqual([0, 0, 0, 0]);
    expect(stats.clearMask).toBe(0x4000);
    expect(stats.enabledAttribs).toEqual([0]);
    expect(harness.attribPointers).toEqual([[0, 2, 0x1406, false, 0, 0]]);
    expect(harness.boundBuffers).toEqual([[0x8892, { id: 'buf-1' }]]);
    expect(stats.drawCalls).toBe(1);
    expect(stats.lastDrawCount).toBe(6);

    expect(harness.uniforms.get('uTime')).toBe(10);
    expect(harness.uniforms.get('uResolution')).toEqual([600, 300, 2]);
    expect(harness.uniforms.get('uFocal')).toEqual([0.5, 0.5]);
    expect(harness.uniforms.get('uRotation')).toEqual([1, 0]);
    expect(harness.uniforms.get('uStarSpeed')).toBeCloseTo(0.5, 6);
    expect(harness.uniforms.get('uDensity')).toBe(1);
    expect(harness.uniforms.get('uHueShift')).toBe(0);
    expect(harness.uniforms.get('uSpeed')).toBe(1);
    expect(harness.uniforms.get('uRotationSpeed')).toBe(0.1);
    expect(harness.uniforms.get('uMouse')).toEqual([0.25, 0.75]);
    expect(harness.uniforms.get('uGlowIntensity')).toBe(0.35);
    expect(harness.uniforms.get('uSaturation')).toBe(1);
    expect(harness.uniforms.get('uMouseRepulsion')).toBe(1);
    expect(harness.uniforms.get('uRepulsionDir')).toBe(-1);
    expect(harness.uniforms.get('uTwinkleIntensity')).toBe(0.3);
    expect(harness.uniforms.get('uRepulsionStrength')).toBe(2);
    expect(harness.uniforms.get('uMouseActiveFactor')).toBe(0.9);
    expect(harness.uniforms.get('uAutoCenterRepulsion')).toBe(0);
    expect(harness.uniforms.get('uTransparent')).toBe(0);
    expect(harness.uniforms.get('uSpikeCount')).toBe(4);
    expect(harness.uniforms.get('uSpikeAngle')).toBe(0);
    expect(harness.uniforms.get('uBgColor')).toEqual(DEFAULT_GALAXY_PALETTE.bg);
    expect(harness.uniforms.get('uStarRed')).toEqual(
      DEFAULT_GALAXY_PALETTE.starRed
    );
    expect(harness.uniforms.get('uStarYellow')).toEqual(
      DEFAULT_GALAXY_PALETTE.starYellow
    );
    expect(harness.uniforms.get('uStarBlue')).toEqual(
      DEFAULT_GALAXY_PALETTE.starBlue
    );
    expect(harness.uniforms.get('uStarWhite')).toEqual(
      DEFAULT_GALAXY_PALETTE.starWhite
    );

    renderer.resize(0, 300);
    renderer.resize(300, 0);
    expect(attrs.get('width')).toBe('600');
    renderer.resize(600, 200);
    expect(attrs.get('width')).toBe('450');
    expect(attrs.get('height')).toBe('150');

    const nextCfg = galaxyShaders.resolveGalaxyConfig({
      mouseRepulsion: false,
      repulsionMode: 'attract',
      transparent: true,
      spikeCount: 6,
      spikeAngle: 45,
      autoCenterRepulsion: 1.5,
    });
    const nextPal = {
      ...DEFAULT_GALAXY_PALETTE,
      bg: [0.992, 0.965, 0.89] as const,
    };
    renderer.setConfig(nextCfg);
    renderer.setPalette(nextPal);
    renderer.render(2);
    expect(harness.uniforms.get('uResolution')).toEqual([450, 150, 3]);
    expect(harness.uniforms.get('uMouseRepulsion')).toBe(0);
    expect(harness.uniforms.get('uRepulsionDir')).toBe(1);
    expect(harness.uniforms.get('uTransparent')).toBe(1);
    expect(harness.uniforms.get('uSpikeCount')).toBe(6);
    expect(harness.uniforms.get('uSpikeAngle')).toBeCloseTo(Math.PI / 4, 6);
    expect(harness.uniforms.get('uBgColor')).toEqual([0.992, 0.965, 0.89]);

    renderer.destroy();
    expect(harness.getStats().lostContextCount).toBe(1);
  });

  it('tolerates missing position attribute, missing setAttribute, and absent loseContext extension', () => {
    const harness = createMockWebGlHarness({
      missingPosAttrib: true,
      noLoseContextExt: true,
    });
    const customPal = {
      ...DEFAULT_GALAXY_PALETTE,
      surface: [0.5, 0.5, 0.5] as const,
    };
    const renderer = galaxyWebgl.createGalaxyRenderer({
      canvas: {
        clientWidth: 320,
        clientHeight: 160,
        getContext: () => harness.gl,
      },
      config: BASE_CFG,
      palette: customPal,
    });
    expect(renderer).not.toBeNull();
    if (!renderer) return;

    renderer.resize(400, 200);
    renderer.render(1);
    expect(harness.getStats().enabledAttribs).toEqual([]);
    expect(harness.uniforms.get('uSurfaceColor')).toEqual([0.5, 0.5, 0.5]);
    renderer.destroy();
    expect(harness.getStats().lostContextCount).toBe(0);
    expect(typeof galaxyWebgl.createGalaxyRenderer).toBe('function');
  });
});
