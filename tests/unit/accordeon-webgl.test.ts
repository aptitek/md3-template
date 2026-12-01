import { describe, expect, it, vi } from 'vitest';
import {
  ACCORDEON_SHADERS,
  type MeshCanvasHost,
} from '../../src/theme/accordeon-shaders.ts';
import { createAccordeonMeshRenderer } from '../../src/theme/accordeon-webgl.ts';
import { createMockWebGlHarness } from './webgl-mock-harness.ts';

describe('Accordeon WebGL Renderer', () => {
  it('returns null safely when WebGL context, shader compilation, or program linking fails', () => {
    expect(createAccordeonMeshRenderer({ canvas: {} })).toBeNull();
    expect(
      createAccordeonMeshRenderer({ canvas: { getContext: () => null } })
    ).toBeNull();

    const shaderNull = createMockWebGlHarness({ shaderNull: true });
    expect(
      createAccordeonMeshRenderer({
        canvas: { getContext: () => shaderNull.gl },
      })
    ).toBeNull();

    const vsFail = createMockWebGlHarness({ failVertexCompile: true });
    expect(
      createAccordeonMeshRenderer({ canvas: { getContext: () => vsFail.gl } })
    ).toBeNull();
    expect(vsFail.deletedShaders).toHaveLength(1);

    const fsFail = createMockWebGlHarness({ failFragmentCompile: true });
    expect(
      createAccordeonMeshRenderer({ canvas: { getContext: () => fsFail.gl } })
    ).toBeNull();
    expect(fsFail.deletedShaders).toHaveLength(1);

    const progNull = createMockWebGlHarness({ programNull: true });
    expect(
      createAccordeonMeshRenderer({ canvas: { getContext: () => progNull.gl } })
    ).toBeNull();

    const linkFail = createMockWebGlHarness({ failLink: true });
    expect(
      createAccordeonMeshRenderer({ canvas: { getContext: () => linkFail.gl } })
    ).toBeNull();
    expect(linkFail.deletedPrograms).toHaveLength(1);
  });

  it('renders 3D mesh frames, binds buffers/attributes/textures/matrices, and releases context', () => {
    const attrs = new Map<string, string>();
    const harness = createMockWebGlHarness();
    const getContextSpy = vi.fn(() => harness.gl);
    const canvas: MeshCanvasHost = {
      clientWidth: 500,
      clientHeight: 250,
      setAttribute: (k, v) => {
        attrs.set(k, v);
      },
      getContext: getContextSpy,
    };

    const renderer = createAccordeonMeshRenderer({
      canvas,
      folds: 3,
      depth: 0.35,
      radius: 0.06,
      segments: 8,
      initialProgress: 1.5,
    });
    expect(renderer).not.toBeNull();
    if (!renderer) return;

    expect([...harness.shaderSources.values()]).toEqual([
      ACCORDEON_SHADERS.vertex,
      ACCORDEON_SHADERS.fragment,
    ]);
    expect(harness.bufferUploads).toEqual([
      [0x8892, 9 * 3 * 3, 0x88e4, { id: 'buf-1' }],
      [0x8892, 9 * 3 * 2, 0x88e4, { id: 'buf-2' }],
      [0x8893, 8 * 2 * 6, 0x88e4, { id: 'buf-2' }],
    ]);

    expect(getContextSpy).toHaveBeenCalledWith('webgl', {
      alpha: true,
      antialias: true,
    });
    expect(attrs.get('width')).toBe('500');
    expect(attrs.get('height')).toBe('250');
    expect(renderer.getFoldProgress()).toBe(1);

    renderer.setFoldProgress(-0.4);
    expect(renderer.getFoldProgress()).toBe(0);
    renderer.setFoldProgress(0.65);
    expect(renderer.getFoldProgress()).toBe(0.65);

    harness.boundBuffers.length = 0;
    harness.boundTextures.length = 0;
    renderer.render();
    const stats1 = harness.getStats();
    expect(stats1.activeProgram).not.toBeNull();
    expect(stats1.activeTexUnit).toBe(0x84c0);
    expect(harness.boundTextures).toEqual([[0x0de1, { id: 'tex' }]]);
    expect(harness.boundBuffers).toEqual([
      [0x8892, { id: 'buf-1' }],
      [0x8892, { id: 'buf-2' }],
      [0x8893, { id: 'buf-3' }],
    ]);
    expect(harness.attribPointers).toEqual([
      [0, 3, 0x1406, false, 0, 0],
      [1, 2, 0x1406, false, 0, 0],
    ]);
    expect(harness.matrixTransposes.get('projectionMatrix')).toBe(false);
    expect(harness.matrixTransposes.get('modelViewMatrix')).toBe(false);
    expect(harness.uniforms.get('projectionMatrix')).toHaveLength(16);
    expect(harness.uniforms.get('modelViewMatrix')).toHaveLength(16);
    expect(stats1.drawCalls).toBe(1);
    expect(stats1.lastDrawCount).toBe(8 * 2 * 6);
    expect(stats1.viewportRect).toEqual([0, 0, 500, 250]);
    expect(stats1.clearRgba).toEqual([0, 0, 0, 0]);
    expect(stats1.clearMask).toBe(0x4100);
    expect(stats1.blendPair).toEqual([0x0302, 0x0303]);
    expect(harness.enabledCaps).toEqual([0x0b71, 0x0be2]);
    expect(harness.disabledCaps).toEqual([0x0b44]);
    expect(stats1.enabledAttribs).toEqual([0, 1]);
    expect(harness.uniforms.get('uFoldProgress')).toBe(0.65);
    expect(harness.uniforms.get('uFolds')).toBe(3);
    expect(harness.uniforms.get('uDepth')).toBe(0.35);
    expect(harness.uniforms.get('uRadius')).toBe(0.06);
    expect(harness.uniforms.get('uAspect')).toBe(2);
    expect(harness.uniforms.get('uUnfoldedAspect')).toBe(2);
    expect(harness.uniforms.get('uLightDir')).toEqual([0.35, 0.45, 0.82]);
    expect(harness.uniforms.get('uHasTexture')).toBe(0);
    expect(harness.uniforms.get('uTexture')).toBe(0);

    harness.boundTextures.length = 0;
    renderer.setPalette({
      land: [0.1, 0.2, 0.3],
      accent: [0.4, 0.5, 0.6],
      card: [0.7, 0.8, 0.9],
      border: [0.2, 0.3, 0.4],
    });
    renderer.setTextureSource({} as unknown as TexImageSource);
    expect(harness.boundTextures).toEqual([[0x0de1, { id: 'tex' }]]);

    renderer.resize(0, 200);
    renderer.resize(300, 0);
    renderer.resize(-10, -20);
    expect(attrs.get('width')).toBe('500');

    renderer.resize(600, 200);
    expect(attrs.get('width')).toBe('600');
    expect(attrs.get('height')).toBe('200');

    renderer.render();
    const stats2 = harness.getStats();
    expect(stats2.drawCalls).toBe(2);
    expect(stats2.uploadedTexCount).toBe(1);
    expect(stats2.viewportRect).toEqual([0, 0, 600, 200]);
    expect(harness.uniforms.get('uAspect')).toBe(3);
    expect(harness.uniforms.get('uHasTexture')).toBe(1);
    expect(harness.uniforms.get('uLandColor')).toEqual([0.1, 0.2, 0.3]);
    expect(harness.uniforms.get('uAccentColor')).toEqual([0.4, 0.5, 0.6]);
    expect(harness.uniforms.get('uCardColor')).toEqual([0.7, 0.8, 0.9]);
    expect(harness.uniforms.get('uBorderColor')).toEqual([0.2, 0.3, 0.4]);
    expect(harness.texParams).toEqual([
      [0x2801, 0x2601],
      [0x2800, 0x2601],
      [0x2802, 0x812f],
      [0x2803, 0x812f],
    ]);

    renderer.destroy();
    expect(harness.getStats().lostContextCount).toBe(1);
  });

  it('handles missing optional canvas.setAttribute, inactive vertex attribute, and absent loseContext extension', () => {
    const harness = createMockWebGlHarness({
      missingUvAttrib: true,
      noLoseContextExt: true,
    });
    const renderer = createAccordeonMeshRenderer({
      canvas: { getContext: () => harness.gl },
    });
    expect(renderer).not.toBeNull();
    if (!renderer) return;

    expect(renderer.getFoldProgress()).toBe(0);
    renderer.render();
    expect(harness.getStats().enabledAttribs).toEqual([0]);
    renderer.destroy();
    expect(harness.getStats().lostContextCount).toBe(0);
    expect(typeof createAccordeonMeshRenderer).toBe('function');
  });
});
