import { renderToStaticMarkup } from 'react-dom/server';
import { Box } from 'styled-system/jsx';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Galaxy } from '../../src/components/atoms/galaxy.tsx';
import { galaxyRuntime } from '../../src/theme/galaxy-runtime.ts';
import { createMockWebGlHarness } from './webgl-mock-harness.ts';

const origWin = globalThis.window;

afterEach(() => {
  if (origWin === undefined) {
    Reflect.deleteProperty(globalThis, 'window');
  } else {
    Object.defineProperty(globalThis, 'window', {
      value: origWin,
      configurable: true,
      writable: true,
    });
  }
  vi.restoreAllMocks();
});

describe('Galaxy Atom (Stateless Solarized Kelvin Starfield Background)', () => {
  it('renders CSS fallback cleanly when WebGL is unavailable or forceFallback is set', () => {
    Reflect.deleteProperty(globalThis, 'window');
    const ssrHtml = renderToStaticMarkup(<Galaxy />);
    expect(ssrHtml).toContain('class="galaxy_root"');
    expect(ssrHtml).toContain('role="region"');
    expect(ssrHtml).toContain('aria-label="Interactive starfield background"');
    expect(ssrHtml).toContain('data-mode="fallback"');
    expect(ssrHtml).toContain('data-force-mode="repel"');
    expect(ssrHtml).toContain('data-transparent="false"');
    expect(ssrHtml).toContain('data-spikes="4"');
    expect(ssrHtml).toContain('data-testid="galaxy-root"');
    expect(ssrHtml).not.toContain('galaxy_canvas');
    expect(ssrHtml).not.toContain('galaxy_content');
    expect(renderToStaticMarkup(<Galaxy>{null}</Galaxy>)).not.toContain(
      'galaxy_content'
    );

    Object.defineProperty(globalThis, 'window', {
      value: {
        devicePixelRatio: 1,
        WebGLRenderingContext: function MockWebGl() {},
      },
      configurable: true,
      writable: true,
    });
    const forcedHtml = renderToStaticMarkup(
      <Galaxy
        forceFallback={true}
        locale="fr"
        transparent={true}
        spikeCount={6}
        className="hero_bg"
        id="galaxy-hero"
        dataTestId="hero-galaxy"
      >
        <Box data-testid="hero-slot" />
      </Galaxy>
    );
    expect(forcedHtml).toContain('id="galaxy-hero"');
    expect(forcedHtml).toContain('class="galaxy_root hero_bg"');
    expect(forcedHtml).toContain('aria-label="Arrière-plan céleste étoilé"');
    expect(forcedHtml).toContain('data-mode="fallback"');
    expect(forcedHtml).toContain('data-transparent="true"');
    expect(forcedHtml).toContain('data-spikes="6"');
    expect(forcedHtml).toContain('data-testid="hero-galaxy"');
    expect(forcedHtml).toContain('data-testid="hero-galaxy-content"');
    expect(forcedHtml).toContain('data-testid="hero-slot"');
    expect(forcedHtml).not.toContain('hero-galaxy-canvas');
  });

  it('renders WebGL canvas, syncs root config ref, and forwards pointer events when WebGL is supported', () => {
    Object.defineProperty(globalThis, 'window', {
      value: {
        devicePixelRatio: 1,
        WebGLRenderingContext: function MockWebGl() {},
      },
      configurable: true,
      writable: true,
    });

    const webglHtml = renderToStaticMarkup(
      <Galaxy
        ariaLabel="Solarized Milky Way"
        repulsionMode="attract"
        spikeCount={8}
        spikeAngle={22.5}
      />
    );
    expect(webglHtml).toContain('data-mode="webgl"');
    expect(webglHtml).toContain('data-force-mode="attract"');
    expect(webglHtml).toContain('aria-label="Solarized Milky Way"');
    expect(webglHtml).toContain('data-spikes="8"');
    expect(webglHtml).toContain('class="galaxy_canvas"');
    expect(webglHtml).toContain('aria-hidden="true"');
    expect(webglHtml).toContain('data-testid="galaxy-root-canvas"');

    const harness = createMockWebGlHarness();
    const rootHost = {
      setAttribute: () => undefined,
      getBoundingClientRect: () => ({
        left: 0,
        top: 0,
        width: 400,
        height: 200,
      }),
    };
    const canvasHost = {
      clientWidth: 400,
      clientHeight: 200,
      closest: () => rootHost as unknown as Element,
      getContext: () => harness.gl,
    };

    const el = Galaxy({
      disableAnimation: true,
      spikeCount: 6,
      spikeAngle: 30,
      mouseInteraction: true,
    });
    const cleanup = galaxyRuntime.mountCanvas(canvasHost);
    el.props.ref?.(rootHost);
    expect(harness.uniforms.get('uSpikeCount')).toBe(6);
    expect(harness.uniforms.get('uSpikeAngle')).toBeCloseTo(Math.PI / 6, 6);

    el.props.onPointerMove?.({
      clientX: 300,
      clientY: 50,
      currentTarget: rootHost,
    });
    expect(harness.uniforms.get('uMouse')).toEqual([0.75, 0.75]);
    expect(harness.uniforms.get('uMouseActiveFactor')).toBe(1);

    el.props.onPointerLeave?.({ currentTarget: rootHost });
    expect(harness.uniforms.get('uMouse')).toEqual([0.5, 0.5]);
    expect(harness.uniforms.get('uMouseActiveFactor')).toBe(0);
    cleanup?.();
  });
});
