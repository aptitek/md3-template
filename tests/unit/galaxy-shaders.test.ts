import { afterEach, describe, expect, it } from 'vitest';
import {
  DEFAULT_GALAXY_PALETTE,
  GALAXY_SHADERS,
  galaxyShaders,
} from '../../src/theme/galaxy-shaders.ts';

const origWin = globalThis.window;

afterEach(() => {
  if (origWin === undefined) {
    Reflect.deleteProperty(globalThis, 'window');
    return;
  }
  Object.defineProperty(globalThis, 'window', {
    value: origWin,
    configurable: true,
    writable: true,
  });
});

describe('Galaxy Shaders, Solarized Kelvin Palette & Config Normalization', () => {
  it('exposes exact Solarized dark sky and Kelvin Red/Yellow/Blue star defaults', () => {
    expect(DEFAULT_GALAXY_PALETTE).toEqual({
      bg: [0, 0.169, 0.212],
      surface: [0.027, 0.212, 0.259],
      starRed: [0.863, 0.196, 0.184],
      starYellow: [0.71, 0.537, 0],
      starBlue: [0.149, 0.545, 0.824],
      starWhite: [0.992, 0.965, 0.89],
    });
    expect(galaxyShaders.DEFAULT_GALAXY_PALETTE).toBe(DEFAULT_GALAXY_PALETTE);
    expect(galaxyShaders.GALAXY_SHADERS).toBe(GALAXY_SHADERS);
  });

  it('resolves CSS custom property hex tokens and falls back on missing or malformed values', () => {
    expect(galaxyShaders.resolveGalaxyPalette()).toEqual(
      DEFAULT_GALAXY_PALETTE
    );

    const vars: Readonly<Record<string, string>> = {
      '--theme-background': '  #fdf6e3 ',
      '--theme-surface': '#EEE8D5',
      '--colors-red': '#ff0000',
      '--colors-yellow': '#00ff00',
      '--colors-blue': '#0000ff',
      '--colors-base3': '#808080',
    };
    expect(galaxyShaders.resolveGalaxyPalette((k) => vars[k] ?? '')).toEqual({
      bg: [0.992, 0.965, 0.89],
      surface: [0.933, 0.91, 0.835],
      starRed: [1, 0, 0],
      starYellow: [0, 1, 0],
      starBlue: [0, 0, 1],
      starWhite: [0.502, 0.502, 0.502],
    });

    const malformed: Readonly<Record<string, string>> = {
      '--theme-background': 'fdf6e3',
      '--theme-surface': '#fff',
      '--colors-red': '#dc322f99',
      '--colors-yellow': 'prefix#b58900',
      '--colors-blue': '#268bd2suffix',
      '--colors-base3': '#zzzzzz',
    };
    expect(
      galaxyShaders.resolveGalaxyPalette((k) => malformed[k] ?? '')
    ).toEqual(DEFAULT_GALAXY_PALETTE);
  });

  it('normalizes default and custom GalaxyProps including spike count, global angle, and clamps', () => {
    const def = galaxyShaders.resolveGalaxyConfig({});
    expect(def).toEqual({
      focalX: 0.5,
      focalY: 0.5,
      rotX: 1,
      rotY: 0,
      starSpeed: 0.5,
      density: 1,
      hueShift: 0,
      disableAnimation: false,
      speed: 1,
      mouseInteraction: true,
      glowIntensity: 0.35,
      saturation: 1,
      mouseRepulsion: true,
      repulsionMode: 'repel',
      repulsionStrength: 2,
      twinkleIntensity: 0.3,
      rotationSpeed: 0.1,
      autoCenterRepulsion: 0,
      transparent: false,
      spikeCount: 4,
      spikeAngleRad: 0,
    });

    const custom = galaxyShaders.resolveGalaxyConfig({
      focal: [0.25, 0.75],
      rotation: [0, -1],
      starSpeed: 1.2,
      density: 0.02,
      hueShift: 45,
      disableAnimation: true,
      speed: 2.5,
      mouseInteraction: false,
      glowIntensity: -0.4,
      saturation: -1,
      mouseRepulsion: false,
      repulsionMode: 'attract',
      repulsionStrength: -5,
      twinkleIntensity: -0.2,
      rotationSpeed: -0.3,
      autoCenterRepulsion: -1,
      transparent: true,
      spikeCount: 5.6,
      spikeAngle: 90,
    });
    expect(custom.focalX).toBe(0.25);
    expect(custom.focalY).toBe(0.75);
    expect(custom.rotX).toBe(0);
    expect(custom.rotY).toBe(-1);
    expect(custom.starSpeed).toBe(1.2);
    expect(custom.density).toBe(0.1);
    expect(custom.hueShift).toBe(45);
    expect(custom.disableAnimation).toBe(true);
    expect(custom.speed).toBe(2.5);
    expect(custom.mouseInteraction).toBe(false);
    expect(custom.glowIntensity).toBe(0);
    expect(custom.saturation).toBe(0);
    expect(custom.mouseRepulsion).toBe(false);
    expect(custom.repulsionMode).toBe('attract');
    expect(custom.repulsionStrength).toBe(0);
    expect(custom.twinkleIntensity).toBe(0);
    expect(custom.rotationSpeed).toBe(-0.3);
    expect(custom.autoCenterRepulsion).toBe(0);
    expect(custom.transparent).toBe(true);
    expect(custom.spikeCount).toBe(6);
    expect(custom.spikeAngleRad).toBeCloseTo(Math.PI / 2, 6);

    const negativeSpikes = galaxyShaders.resolveGalaxyConfig({
      spikeCount: -3,
      spikeAngle: -45,
      autoCenterRepulsion: 2.5,
    });
    expect(negativeSpikes.spikeCount).toBe(0);
    expect(negativeSpikes.spikeAngleRad).toBeCloseTo(-Math.PI / 4, 6);
    expect(negativeSpikes.autoCenterRepulsion).toBe(2.5);
  });

  it('detects WebGL support and measures canvas dimensions across SSR and HiDPI environments', () => {
    Reflect.deleteProperty(globalThis, 'window');
    expect(galaxyShaders.isGalaxyWebGLSupported()).toBe(false);
    expect(galaxyShaders.measureGalaxyCanvas({})).toEqual({
      pw: 480,
      ph: 270,
      aspect: 640 / 360,
    });

    Object.defineProperty(globalThis, 'window', {
      value: { devicePixelRatio: 0 },
      configurable: true,
      writable: true,
    });
    expect(galaxyShaders.isGalaxyWebGLSupported()).toBe(false);
    expect(
      galaxyShaders.measureGalaxyCanvas({ clientWidth: 0, clientHeight: 0 })
    ).toEqual({
      pw: 480,
      ph: 270,
      aspect: 640 / 360,
    });

    Object.defineProperty(globalThis, 'window', {
      value: {
        devicePixelRatio: 3.5,
        WebGLRenderingContext: function MockWebGl() {},
      },
      configurable: true,
      writable: true,
    });
    expect(galaxyShaders.isGalaxyWebGLSupported()).toBe(true);
    expect(
      galaxyShaders.measureGalaxyCanvas({ clientWidth: 500, clientHeight: 250 })
    ).toEqual({
      pw: 375,
      ph: 188,
      aspect: 2,
    });
    expect(galaxyShaders.measureGalaxyCanvas({}, [0.2, 0.2])).toEqual({
      pw: 1,
      ph: 1,
      aspect: 0.2,
    });
    expect(galaxyShaders.measureGalaxyCanvas({}, [300, 150])).toEqual({
      pw: 225,
      ph: 113,
      aspect: 2,
    });

    Object.defineProperty(globalThis, 'window', {
      value: { devicePixelRatio: 0.5 },
      configurable: true,
      writable: true,
    });
    expect(
      galaxyShaders.measureGalaxyCanvas({ clientWidth: 400, clientHeight: 200 })
    ).toEqual({
      pw: 150,
      ph: 75,
      aspect: 2,
    });
  });

  it('separates deformed StarCore from undeformed screen-space StarSpikes in GLSL shaders', () => {
    expect(GALAXY_SHADERS.vertex).toContain('attribute vec2 position;');
    expect(GALAXY_SHADERS.fragment).toContain('float StarCore(float d)');
    expect(GALAXY_SHADERS.fragment).toContain(
      'float StarSpikes(vec2 q,float flare,vec4 sc)'
    );
    expect(GALAXY_SHADERS.fragment).toContain('uSpikeCount');
    expect(GALAXY_SHADERS.fragment).toContain('uSpikeAngle');
    expect(GALAXY_SHADERS.fragment).toContain('KelvinColor');
    expect(GALAXY_SHADERS.fragment).not.toContain('MAT45');
    expect(galaxyShaders.isGalaxyWebGLSupported()).toBe(false);
  });
});
