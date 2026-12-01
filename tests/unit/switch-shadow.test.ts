import { describe, expect, it } from 'vitest';
import {
  switchShadow,
  type SwitchHandleBase,
  type SwitchHost,
} from '../../src/theme/switch-shadow.ts';

function makeShadowNode(presetAttrs: readonly string[] = []) {
  const attrs: Record<string, string> = {};
  for (const name of presetAttrs) attrs[name] = 'true';
  const log = { replaces: 0, position: '', html: '' };
  const node: SwitchHandleBase = {
    hasAttribute: (k) => k in attrs,
    setAttribute: (k, v) => {
      attrs[k] = v;
    },
    replaceChildren: () => {
      log.replaces += 1;
    },
    insertAdjacentHTML: (pos, markup) => {
      log.position = pos;
      log.html = markup;
    },
  };
  return { node, attrs, log };
}

describe('switch-shadow domain module', () => {
  it('upgrades both `.handle .base` and `.track` shadow nodes idempotently with icon, handle, and background slots', async () => {
    switchShadow.attachSwitchSlots(null);
    switchShadow.syncShadowSwitch(null);

    const mockBase = makeShadowNode();
    const mockTrack = makeShadowNode();
    const selectors: string[] = [];

    const host: SwitchHost = {
      shadowRoot: {
        querySelector: (selector: string) => {
          selectors.push(selector);
          if (selector === '.handle .base') return mockBase.node;
          if (selector === '.track') return mockTrack.node;
          return null;
        },
      },
      updateComplete: Promise.resolve(true),
    };

    switchShadow.attachSwitchSlots(host);
    await host.updateComplete;

    expect(selectors).toEqual([
      '.handle .base',
      '.track',
      '.handle .base',
      '.track',
    ]);
    expect(mockBase.attrs['data-slotted']).toBe('true');
    expect(mockBase.log.replaces).toBe(1);
    expect(mockBase.log.position).toBe('afterbegin');
    expect(mockBase.log.html).toContain(
      '<span class="handle-custom"><slot name="handle"></slot></span>'
    );
    expect(mockBase.log.html).toContain('data-has-background="true"');
    expect(mockBase.log.html).toContain('data-has-handle-content="true"');

    expect(mockTrack.attrs['data-bg-slotted']).toBe('true');
    expect(mockTrack.log.replaces).toBe(0);
    expect(mockTrack.log.position).toBe('afterbegin');
    expect(mockTrack.log.html).toBe(
      '<div class="track-bg" aria-hidden="true"><slot name="background"></slot></div>'
    );
  });

  it('skips already-upgraded shadow nodes and handles missing track/base gracefully', () => {
    const alreadyBase = makeShadowNode(['data-slotted']);
    const alreadyTrack = makeShadowNode(['data-bg-slotted']);

    switchShadow.syncShadowSwitch({
      querySelector: (selector: string) =>
        selector === '.track' ? alreadyTrack.node : alreadyBase.node,
    });
    expect(alreadyBase.log.replaces).toBe(0);
    expect(alreadyTrack.log.html).toBe('');

    switchShadow.syncShadowSwitch({
      querySelector: () => null,
    });
  });
});
