import { M3eIcon } from '@m3e/react/icon';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  HoldButton,
  type HoldButtonBorderWidth,
  type HoldButtonHost,
} from '../../src/components/atoms/hold-button.tsx';

function createMockBase(initialUpgraded = false): {
  readonly element: Element;
  readonly getInsertCount: () => number;
  readonly getInsertPos: () => string;
  readonly getInsertedHtml: () => string;
  readonly isUpgraded: () => boolean;
} {
  let upgraded = initialUpgraded;
  let insertCount = 0;
  let insertPos = '';
  let insertedHtml = '';

  const fakeBase = {
    hasAttribute: (attr: string) => attr === 'data-hold-border' && upgraded,
    setAttribute: (attr: string, val: string) => {
      if (attr === 'data-hold-border') upgraded = val === 'true';
    },
    insertAdjacentHTML: (pos: string, markup: string) => {
      insertCount += 1;
      insertPos = pos;
      insertedHtml = markup;
    },
  };

  return {
    element: fakeBase as unknown as Element,
    getInsertCount: () => insertCount,
    getInsertPos: () => insertPos,
    getInsertedHtml: () => insertedHtml,
    isUpgraded: () => upgraded,
  };
}

function createMockHoldHost(baseElement: Element | null = null): {
  readonly host: HoldButtonHost;
  readonly getVars: () => Readonly<Record<string, string>>;
  readonly getAttr: (name: string) => string | null;
  readonly getQueriedSelectors: () => readonly string[];
} {
  const vars: Record<string, string> = {};
  const attrs = new Map<string, string>([
    ['data-shape', 'rounded'],
    ['data-holding', 'false'],
    ['data-completed', 'false'],
    ['data-shaking', 'false'],
  ]);
  const queriedSelectors: string[] = [];

  return {
    host: {
      shadowRoot: baseElement
        ? ({
            querySelector: (selector: string) => {
              queriedSelectors.push(selector);
              return selector === '.base' ? baseElement : null;
            },
          } as unknown as ParentNode)
        : null,
      updateComplete: Promise.resolve(true),
      style: {
        setProperty: (k: string, v: string) => {
          vars[k] = v;
        },
      },
      getAttribute: (name: string) => attrs.get(name) ?? null,
      setAttribute: (name: string, value: string) => {
        attrs.set(name, value);
      },
    },
    getVars: () => vars,
    getAttr: (name: string) => attrs.get(name) ?? null,
    getQueriedSelectors: () => queriedSelectors,
  };
}

function readBorderWidthVar(borderWidth?: HoldButtonBorderWidth): string {
  const el = HoldButton({ borderWidth });
  const mock = createMockHoldHost();
  el.props.ref?.(mock.host);
  return mock.getVars()['--hold-border-width'];
}

describe('HoldButton Atom (Radial Cone Border & Expressive M3 Shapes)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('resolves borderWidth presets and clamps numeric border widths to >= 0', () => {
    expect(readBorderWidthVar()).toBe('3px');
    expect(readBorderWidthVar('none')).toBe('0px');
    expect(readBorderWidthVar('thin')).toBe('1px');
    expect(readBorderWidthVar('medium')).toBe('2px');
    expect(readBorderWidthVar('thick')).toBe('3px');
    expect(readBorderWidthVar('heavy')).toBe('4px');
    expect(readBorderWidthVar(6)).toBe('6px');
    expect(readBorderWidthVar(0)).toBe('0px');
    expect(readBorderWidthVar(-4)).toBe('0px');
  });

  it('renders M3eButton directly with resolved M3 shape aliases and morphs targetShape on hold', () => {
    const defaultHtml = renderToStaticMarkup(<HoldButton />);
    expect(defaultHtml).toContain('m3e-button');
    expect(defaultHtml).toContain('class="hold_button"');
    expect(defaultHtml).toContain('data-shape="rounded"');
    expect(defaultHtml).toContain('data-holding="false"');
    expect(defaultHtml).toContain('data-disabled="false"');
    expect(defaultHtml).toContain('data-testid="me3-hold-button"');
    expect(defaultHtml).toContain('aria-label="Hold to confirm action"');
    expect(defaultHtml).toContain('>Hold to confirm action<');
    expect(defaultHtml).not.toContain('hold-button-icon');
    expect(defaultHtml).not.toContain('hold-button-trailing-icon');
    expect(defaultHtml).not.toContain('<svg');

    expect(
      renderToStaticMarkup(<HoldButton shape="4-leaf-clover" />)
    ).toContain('data-shape="4-leaf-clover"');
    expect(renderToStaticMarkup(<HoldButton shape="sunny" />)).toContain(
      'data-shape="sunny"'
    );

    const morphEl = HoldButton({
      shape: '4-sided-cookie',
      targetShape: '4-leaf-clover',
    });
    const morphMock = createMockHoldHost();
    morphEl.props.onPointerDown?.({ button: 0, currentTarget: morphMock.host });
    expect(morphMock.getAttr('data-shape')).toBe('4-leaf-clover');
    morphEl.props.onPointerUp?.({ currentTarget: morphMock.host });
    expect(morphMock.getAttr('data-shape')).toBe('4-sided-cookie');

    const customFrHtml = renderToStaticMarkup(
      <HoldButton
        id="confirm-delete"
        variant="outlined"
        size="large"
        shape="square"
        disabled={true}
        locale="fr"
        icon="touch_app"
        trailingIcon="check"
        dataTestId="fr-hold-btn"
      />
    );
    expect(customFrHtml).toContain('id="confirm-delete"');
    expect(customFrHtml).toContain('data-shape="square"');
    expect(customFrHtml).toContain('data-disabled="true"');
    expect(customFrHtml).toContain('data-testid="fr-hold-btn"');
    expect(customFrHtml).toContain(
      'aria-label="Maintenir pour valider cette opération"'
    );
    expect(customFrHtml).toContain('>Maintenir pour valider cette opération<');
    expect(customFrHtml).toContain('slot="icon"');
    expect(customFrHtml).toContain('data-testid="hold-button-icon"');
    expect(customFrHtml).toContain('slot="trailing-icon"');
    expect(customFrHtml).toContain('data-testid="hold-button-trailing-icon"');

    const customNodeHtml = renderToStaticMarkup(
      <HoldButton
        ariaLabel="Custom Hold"
        icon={<M3eIcon name="lock" data-custom="start-lock" />}
        trailingIcon={<M3eIcon name="done" data-custom="end-done" />}
      >
        <span>Custom Child Text</span>
      </HoldButton>
    );
    expect(customNodeHtml).toContain('aria-label="Custom Hold"');
    expect(customNodeHtml).toContain('<span>Custom Child Text</span>');
    expect(customNodeHtml).toContain('data-custom="start-lock"');
    expect(customNodeHtml).toContain('data-custom="end-done"');
  });

  it('applies radial cone CSS custom properties and extracts M3eShape polygon clip-paths into `.base` and `.wrapper`', async () => {
    const defaultEl = HoldButton({});
    defaultEl.props.ref?.(null);

    const mockBase = createMockBase(false);
    const mockHost = createMockHoldHost(mockBase.element);
    defaultEl.props.ref?.(mockHost.host);
    await mockHost.host.updateComplete;

    expect(mockHost.getVars()).toEqual({
      '--hold-duration': '1000ms',
      '--hold-retract-duration': '350ms',
      '--hold-border-width': '3px',
      '--hold-border-color': 'var(--theme-secondary)',
    });
    expect(mockHost.getQueriedSelectors()).toEqual(['.base', '.base']);
    expect(mockBase.isUpgraded()).toBe(true);
    expect(mockBase.getInsertCount()).toBe(1);
    expect(mockBase.getInsertPos()).toBe('afterbegin');
    expect(mockBase.getInsertedHtml()).toContain(
      'background-image:conic-gradient(from 0deg,var(--hold-border-color,var(--theme-secondary)) var(--hold-angle,0deg),var(--_hold-rest,transparent) 0deg)'
    );
    expect(mockBase.getInsertedHtml()).toContain(
      ':host([data-holding="true"]) .base::before{--hold-angle:360deg'
    );
    expect(mockBase.getInsertedHtml()).toContain(
      ':host([data-completed="true"]) .base::before{--hold-angle:360deg}'
    );

    let headPos = '';
    let headHtml = '';
    vi.stubGlobal('document', {
      head: {
        insertAdjacentHTML: (pos: string, html: string) => {
          headPos = pos;
          headHtml = html;
        },
      },
    });
    vi.stubGlobal('customElements', {
      get: (tag: string) =>
        tag === 'm3e-shape'
          ? {
              styles: [
                'base-css',
                [
                  ':host([name="sunny"]) .wrapper{clip-path:polygon(0% 0%)}',
                  ':host([name="arch"]) .wrapper{clip-path:polygon(1% 1%)}',
                ],
              ],
            }
          : undefined,
    });

    const shapeBase = createMockBase(false);
    const shapeHost = createMockHoldHost(shapeBase.element);
    const customEl = HoldButton({
      holdingTime: 600,
      retractDuration: 200,
      borderWidth: 'heavy',
      borderColor: 'var(--theme-error)',
    });
    customEl.props.ref?.(shapeHost.host);
    await shapeHost.host.updateComplete;

    expect(headPos).toBe('beforeend');
    expect(headHtml).toBe(
      '<style data-hold-property="true">@property --hold-angle{syntax:"<angle>";initial-value:0deg;inherits:true}</style>'
    );
    expect(shapeHost.getVars()).toEqual({
      '--hold-duration': '600ms',
      '--hold-retract-duration': '200ms',
      '--hold-border-width': '4px',
      '--hold-border-color': 'var(--theme-error)',
    });
    expect(shapeBase.getInsertedHtml()).toContain(
      ':host([data-shape="sunny"]) .base,:host([data-shape="sunny"]) .wrapper{clip-path:polygon(0% 0%)}:host([data-shape="arch"]) .base,:host([data-shape="arch"]) .wrapper{clip-path:polygon(1% 1%)}'
    );

    const alreadyUpgradedBase = createMockBase(true);
    const upgradedHost = createMockHoldHost(alreadyUpgradedBase.element);
    customEl.props.ref?.(upgradedHost.host);
    await upgradedHost.host.updateComplete;
    expect(alreadyUpgradedBase.getInsertCount()).toBe(0);

    const deferredBase = createMockBase(false);
    let ready = false;
    const deferredHost: HoldButtonHost = {
      shadowRoot: {
        querySelector: () => (ready ? deferredBase.element : null),
      } as unknown as ParentNode,
      updateComplete: Promise.resolve().then(() => {
        ready = true;
        return true;
      }),
      style: { setProperty: () => undefined },
      getAttribute: () => null,
      setAttribute: () => undefined,
    };
    defaultEl.props.ref?.(deferredHost);
    expect(deferredBase.getInsertCount()).toBe(0);
    await deferredHost.updateComplete;
    expect(deferredBase.getInsertCount()).toBe(1);
    expect(deferredBase.isUpgraded()).toBe(true);
  });

  it('completes hold after holdingTime and fires onHoldComplete', () => {
    let completedCount = 0;
    let briefCount = 0;

    const el = HoldButton({
      holdingTime: 800,
      shape: '4-sided-cookie',
      targetShape: 'sunny',
      onHoldComplete: () => {
        completedCount += 1;
      },
      onBriefPress: () => {
        briefCount += 1;
      },
    });
    const mock = createMockHoldHost();

    // Non-primary mouse button (button: 2) is ignored
    el.props.onPointerDown?.({ button: 2, currentTarget: mock.host });
    expect(mock.getAttr('data-holding')).toBe('false');

    // Primary pointer down starts hold and morphs shape
    el.props.onPointerDown?.({ button: 0, currentTarget: mock.host });
    expect(mock.getAttr('data-shape')).toBe('sunny');
    expect(mock.getAttr('data-holding')).toBe('true');
    expect(mock.getAttr('data-completed')).toBe('false');

    // Re-pressing while holding resets the timer cleanly
    vi.advanceTimersByTime(400);
    el.props.onPointerDown?.({ currentTarget: mock.host });
    vi.advanceTimersByTime(799);
    expect(completedCount).toBe(0);
    expect(mock.getAttr('data-holding')).toBe('true');

    vi.advanceTimersByTime(1);
    expect(completedCount).toBe(1);
    expect(mock.getAttr('data-holding')).toBe('false');
    expect(mock.getAttr('data-completed')).toBe('true');
    expect(mock.getAttr('data-shape')).toBe('sunny');

    // Releasing pointer after completion does not trigger shake or onBriefPress
    el.props.onPointerUp?.({ currentTarget: mock.host });
    expect(briefCount).toBe(0);
    expect(mock.getAttr('data-shaking')).toBe('false');
  });

  it('retracts border, triggers 400ms shake, and fires onBriefPress when released early', () => {
    let completedCount = 0;
    let briefCount = 0;

    const el = HoldButton({
      holdingTime: 1000,
      onHoldComplete: () => {
        completedCount += 1;
      },
      onBriefPress: () => {
        briefCount += 1;
      },
    });
    const mock = createMockHoldHost();

    el.props.onPointerDown?.({ currentTarget: mock.host });
    vi.advanceTimersByTime(300);
    el.props.onPointerUp?.({ currentTarget: mock.host });

    expect(mock.getAttr('data-holding')).toBe('false');
    expect(mock.getAttr('data-completed')).toBe('false');
    expect(mock.getAttr('data-shaking')).toBe('true');
    expect(briefCount).toBe(1);

    vi.advanceTimersByTime(399);
    expect(mock.getAttr('data-shaking')).toBe('true');
    vi.advanceTimersByTime(1);
    expect(mock.getAttr('data-shaking')).toBe('false');
    expect(completedCount).toBe(0);
  });

  it('cancels hold without shaking on pointerLeave/pointerCancel and ignores interactions when disabled', () => {
    let briefCount = 0;
    const el = HoldButton({
      onBriefPress: () => {
        briefCount += 1;
      },
    });
    const mock = createMockHoldHost();

    for (const cancel of [el.props.onPointerLeave, el.props.onPointerCancel]) {
      el.props.onPointerDown?.({ currentTarget: mock.host });
      expect(mock.getAttr('data-holding')).toBe('true');
      cancel?.({ currentTarget: mock.host });
      expect(mock.getAttr('data-holding')).toBe('false');
      expect(mock.getAttr('data-shaking')).toBe('false');
      expect(briefCount).toBe(0);
    }

    // Null currentTarget and disabled button are safe no-ops
    el.props.onPointerDown?.({});
    el.props.onPointerUp?.({});
    const disabledEl = HoldButton({ disabled: true });
    disabledEl.props.onPointerDown?.({ currentTarget: mock.host });
    expect(mock.getAttr('data-holding')).toBe('false');
  });

  it('supports Enter and Space keyboard hold activation while ignoring key repeat and other keys', () => {
    let completedCount = 0;
    let briefCount = 0;
    const el = HoldButton({
      holdingTime: 500,
      onHoldComplete: () => {
        completedCount += 1;
      },
      onBriefPress: () => {
        briefCount += 1;
      },
    });
    const mock = createMockHoldHost();
    let prevented = 0;
    const preventDefault = () => {
      prevented += 1;
    };

    // Non-activation key is ignored
    el.props.onKeyDown?.({
      key: 'Tab',
      currentTarget: mock.host,
      preventDefault,
    });
    el.props.onKeyUp?.({
      key: 'Tab',
      currentTarget: mock.host,
      preventDefault,
    });
    expect(prevented).toBe(0);
    expect(mock.getAttr('data-holding')).toBe('false');

    // Enter starts hold, repeat is ignored, early keyUp triggers brief press
    el.props.onKeyDown?.({
      key: 'Enter',
      currentTarget: mock.host,
      preventDefault,
    });
    expect(prevented).toBe(1);
    expect(mock.getAttr('data-holding')).toBe('true');

    el.props.onKeyDown?.({
      key: 'Enter',
      repeat: true,
      currentTarget: mock.host,
      preventDefault,
    });
    expect(prevented).toBe(1);

    el.props.onKeyUp?.({
      key: 'Enter',
      currentTarget: mock.host,
      preventDefault,
    });
    expect(prevented).toBe(2);
    expect(briefCount).toBe(1);
    expect(mock.getAttr('data-holding')).toBe('false');

    // Space key held to completion
    el.props.onKeyDown?.({
      key: ' ',
      currentTarget: mock.host,
      preventDefault,
    });
    expect(prevented).toBe(3);
    vi.advanceTimersByTime(500);
    expect(completedCount).toBe(1);
    el.props.onKeyUp?.({
      key: ' ',
      currentTarget: mock.host,
      preventDefault,
    });
    expect(prevented).toBe(4);
    expect(briefCount).toBe(1);
  });
});
