import { M3eIcon } from '@m3e/react/icon';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Switch } from '../../src/components/atoms/switch.tsx';
import type {
  SwitchHandleBase,
  SwitchHost,
} from '../../src/theme/switch-shadow.ts';

function createMockBaseElement(alreadySlotted = false): {
  readonly element: SwitchHandleBase;
  readonly getReplacedCount: () => number;
  readonly getInsertedHtml: () => string;
  readonly getInsertPosition: () => string;
  readonly hasSlottedAttr: () => boolean;
} {
  const attrs = new Map<string, string>(
    alreadySlotted ? [['data-slotted', 'true']] : []
  );
  let replacedCount = 0;
  let insertedPosition = '';
  let insertedHtml = '';

  const fakeBase: SwitchHandleBase = {
    hasAttribute: (name: string) => attrs.has(name),
    setAttribute: (name: string, value: string) => {
      attrs.set(name, value);
    },
    replaceChildren: () => {
      replacedCount += 1;
    },
    insertAdjacentHTML: (position: InsertPosition, html: string) => {
      insertedPosition = position;
      insertedHtml = html;
    },
  };

  return {
    element: fakeBase,
    getReplacedCount: () => replacedCount,
    getInsertedHtml: () => insertedHtml,
    getInsertPosition: () => insertedPosition,
    hasSlottedAttr: () => attrs.get('data-slotted') === 'true',
  };
}

describe('Switch Atom (Extending M3eSwitch with Slotted Handle Icons)', () => {
  it('renders default unchecked M3eSwitch without handle icon slots and 16px unselected handle', () => {
    const html = renderToStaticMarkup(<Switch />);
    expect(html).toContain('data-testid="me3-switch"');
    expect(html).toContain('data-checked="false"');
    expect(html).toContain('data-disabled="false"');
    expect(html).toContain('data-icons="none"');
    expect(html).toContain('data-full-handle="false"');
    expect(html).toContain('m3e-switch');
    expect(html).toContain('aria-label="Toggle switch"');
    expect(html).not.toContain('switch-handle-icon');
    expect(html).not.toContain('switch-handle-off-icon');
  });

  it('resolves defaultChecked, controlled checked override, disabled, French locale, custom ariaLabel, and native icons="both"', () => {
    const defaultCheckedFrHtml = renderToStaticMarkup(
      <Switch
        id="fr-switch"
        name="notifications"
        value="enabled"
        defaultChecked={true}
        interaction="disabled"
        icons="both"
        locale="fr"
        dataTestId="notif-switch"
      />
    );
    expect(defaultCheckedFrHtml).toContain('data-testid="notif-switch"');
    expect(defaultCheckedFrHtml).toContain('data-checked="true"');
    expect(defaultCheckedFrHtml).toContain('data-disabled="true"');
    expect(defaultCheckedFrHtml).toContain('data-icons="both"');
    expect(defaultCheckedFrHtml).toContain('data-full-handle="true"');
    expect(defaultCheckedFrHtml).toContain('id="fr-switch"');
    expect(defaultCheckedFrHtml).toContain(
      'aria-label="Interrupteur à bascule"'
    );
    expect(defaultCheckedFrHtml).not.toContain('switch-handle-icon');

    const controlledFalseHtml = renderToStaticMarkup(
      <Switch checked={false} defaultChecked={true} ariaLabel="Airplane mode" />
    );
    expect(controlledFalseHtml).toContain('data-checked="false"');
    expect(controlledFalseHtml).toContain('aria-label="Airplane mode"');
  });

  it('slots `icon` inside <m3e-switch> with icons="selected" and shrinks the handle to 16px when OFF if `offIcon` is omitted', () => {
    const onWithIconHtml = renderToStaticMarkup(
      <Switch checked={true} icon="check" />
    );
    expect(onWithIconHtml).toContain('data-checked="true"');
    expect(onWithIconHtml).toContain('data-icons="selected"');
    expect(onWithIconHtml).toContain('data-full-handle="false"');
    expect(onWithIconHtml).toContain('slot="icon"');
    expect(onWithIconHtml).toContain('data-slot="icon"');
    expect(onWithIconHtml).toContain('data-testid="switch-handle-icon"');
    expect(onWithIconHtml).toContain('m3e-icon');
    expect(onWithIconHtml).toContain('data-icon="check"');
    expect(onWithIconHtml).toContain('aria-hidden="true"');
    expect(onWithIconHtml).not.toContain('switch-handle-off-icon');

    const offWithoutOffIconHtml = renderToStaticMarkup(
      <Switch checked={false} icon="check" />
    );
    expect(offWithoutOffIconHtml).toContain('data-checked="false"');
    expect(offWithoutOffIconHtml).toContain('data-icons="selected"');
    expect(offWithoutOffIconHtml).toContain('data-full-handle="false"');
    expect(offWithoutOffIconHtml).toContain('slot="icon"');
    expect(offWithoutOffIconHtml).not.toContain('switch-handle-off-icon');

    const explicitBothIconsPropHtml = renderToStaticMarkup(
      <Switch checked={false} icon="check" icons="both" />
    );
    expect(explicitBothIconsPropHtml).toContain('data-icons="both"');
    expect(explicitBothIconsPropHtml).toContain('data-full-handle="true"');
    const getClass = (markup: string) => markup.match(/class="([^"]+)"/)?.[1];
    expect(getClass(explicitBothIconsPropHtml)).not.toBe(
      getClass(offWithoutOffIconHtml)
    );
  });

  it('slots both `icon` and `offIcon` inside <m3e-switch> and keeps the handle full size (24px) in both ON and OFF states', () => {
    const offWithOffIconHtml = renderToStaticMarkup(
      <Switch
        checked={false}
        icon="dark_mode"
        offIcon="light_mode"
        dataTestId="theme-switch"
      />
    );
    expect(offWithOffIconHtml).toContain('data-testid="theme-switch"');
    expect(offWithOffIconHtml).toContain('data-checked="false"');
    expect(offWithOffIconHtml).toContain('data-icons="both"');
    expect(offWithOffIconHtml).toContain('data-full-handle="true"');
    expect(offWithOffIconHtml).toContain('slot="icon"');
    expect(offWithOffIconHtml).toContain('data-testid="switch-handle-icon"');
    expect(offWithOffIconHtml).toContain('data-icon="dark_mode"');
    expect(offWithOffIconHtml).toContain('slot="off-icon"');
    expect(offWithOffIconHtml).toContain('data-slot="off-icon"');
    expect(offWithOffIconHtml).toContain(
      'data-testid="switch-handle-off-icon"'
    );
    expect(offWithOffIconHtml).toContain('data-icon="light_mode"');

    const onWithBothIconsHtml = renderToStaticMarkup(
      <Switch
        checked={true}
        icon="dark_mode"
        offIcon="light_mode"
        dataTestId="theme-switch"
      />
    );
    expect(onWithBothIconsHtml).toContain('data-checked="true"');
    expect(onWithBothIconsHtml).toContain('data-icons="both"');
    expect(onWithBothIconsHtml).toContain('data-full-handle="true"');
    expect(onWithBothIconsHtml).toContain('data-icon="dark_mode"');
    expect(onWithBothIconsHtml).toContain('data-icon="light_mode"');
  });

  it('supports custom ReactNode elements (such as <M3eIcon />) for `icon` and `offIcon`', () => {
    const customHtml = renderToStaticMarkup(
      <Switch
        checked={true}
        icon={<M3eIcon name="volume_up" data-custom-node="volume-on" />}
        offIcon={<M3eIcon name="volume_off" data-custom-node="volume-off" />}
        dataTestId="audio-switch"
      />
    );
    expect(customHtml).toContain('data-testid="audio-switch"');
    expect(customHtml).toContain('data-testid="switch-handle-icon"');
    expect(customHtml).toContain('data-testid="switch-handle-off-icon"');
    expect(customHtml).toContain('data-full-handle="true"');
    expect(customHtml).toContain('data-custom-node="volume-on"');
    expect(customHtml).toContain('data-custom-node="volume-off"');
  });

  it('upgrades <m3e-switch> shadowRoot `.handle .base` with `<slot name="icon">` and `<slot name="off-icon">` so icons move and shrink with the handle', async () => {
    const switchElement = Switch({ icon: 'check', offIcon: 'close' });
    const refCallback = switchElement.props.ref;

    refCallback?.(null);
    refCallback?.({ shadowRoot: null, updateComplete: Promise.resolve(true) });

    const mockBase = createMockBaseElement(false);
    const queriedSelectors: string[] = [];
    const hostWithReadyShadow: SwitchHost = {
      shadowRoot: {
        querySelector: (selector: string) => {
          queriedSelectors.push(selector);
          return selector === '.handle .base' ? mockBase.element : null;
        },
      },
      updateComplete: Promise.resolve(true),
    };

    refCallback?.(hostWithReadyShadow);
    await hostWithReadyShadow.updateComplete;

    expect(queriedSelectors).toEqual([
      '.handle .base',
      '.track',
      '.handle .base',
      '.track',
    ]);
    expect(mockBase.hasSlottedAttr()).toBe(true);
    expect(mockBase.getReplacedCount()).toBe(1);
    expect(mockBase.getInsertPosition()).toBe('afterbegin');
    expect(mockBase.getInsertedHtml()).toContain(
      '<span class="icon unselected"><slot name="off-icon"></slot></span>'
    );
    expect(mockBase.getInsertedHtml()).toContain(
      '<span class="icon selected"><slot name="icon"></slot></span>'
    );
    expect(mockBase.getInsertedHtml()).toContain('transform:scale(0)');

    // Second invocation on already-slotted base is a no-op
    const alreadySlotted = createMockBaseElement(true);
    const hostAlreadySlotted: SwitchHost = {
      shadowRoot: {
        querySelector: () => alreadySlotted.element,
      },
      updateComplete: Promise.resolve(true),
    };
    refCallback?.(hostAlreadySlotted);
    await hostAlreadySlotted.updateComplete;
    expect(alreadySlotted.getReplacedCount()).toBe(0);

    // Deferred shadowRoot creation after updateComplete microtask
    const deferredBase = createMockBaseElement(false);
    let isRendered = false;
    const deferredHost: SwitchHost = {
      shadowRoot: {
        querySelector: () => (isRendered ? deferredBase.element : null),
      },
      updateComplete: Promise.resolve().then(() => {
        isRendered = true;
        return true;
      }),
    };
    refCallback?.(deferredHost);
    expect(deferredBase.getReplacedCount()).toBe(0);
    await deferredHost.updateComplete;
    expect(deferredBase.getReplacedCount()).toBe(1);
    expect(deferredBase.hasSlottedAttr()).toBe(true);
  });

  it('supports `background`, `handleContent`, and `size="large"` slots for animated theme switches', () => {
    const decoratedHtml = renderToStaticMarkup(
      <Switch
        checked={true}
        size="large"
        background={<M3eIcon name="cloud" data-bg-layer="sky" />}
        handleContent={<M3eIcon name="sunny" data-handle-layer="orb" />}
        dataTestId="celestial-switch"
      />
    );
    expect(decoratedHtml).toContain('data-testid="celestial-switch"');
    expect(decoratedHtml).toContain('data-size="large"');
    expect(decoratedHtml).toContain('switch_large');
    expect(decoratedHtml).toContain('data-icons="none"');
    expect(decoratedHtml).toContain('data-full-handle="true"');
    expect(decoratedHtml).toContain('data-has-background="true"');
    expect(decoratedHtml).toContain('data-has-handle-content="true"');
    expect(decoratedHtml).toContain('slot="background"');
    expect(decoratedHtml).toContain('data-testid="switch-background"');
    expect(decoratedHtml).toContain('data-bg-layer="sky"');
    expect(decoratedHtml).toContain('slot="handle"');
    expect(decoratedHtml).toContain('data-testid="switch-handle-content"');
    expect(decoratedHtml).toContain('data-handle-layer="orb"');

    const defaultHtml = renderToStaticMarkup(<Switch />);
    expect(defaultHtml).toContain('data-size="medium"');
    expect(defaultHtml).not.toContain('switch_large');
    expect(defaultHtml).toContain('data-has-background="false"');
    expect(defaultHtml).toContain('data-has-handle-content="false"');
    expect(defaultHtml).not.toContain('switch-background');
    expect(defaultHtml).not.toContain('switch-handle-content');
  });
});
