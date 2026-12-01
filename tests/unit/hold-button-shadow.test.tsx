import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  HoldButton,
  type HoldButtonBase,
  type HoldButtonHost,
} from '../../src/components/atoms/hold-button.tsx';

function createMockBase(initialUpgraded = false): {
  readonly element: HoldButtonBase;
  readonly getInsertCount: () => number;
  readonly getInsertPos: () => string;
  readonly getInsertedHtml: () => string;
  readonly isUpgraded: () => boolean;
} {
  let upgraded = initialUpgraded;
  let insertCount = 0;
  let insertPos = '';
  let insertedHtml = '';

  const fakeBase: HoldButtonBase = {
    hasAttribute: (attr: string) => attr === 'data-hold-border' && upgraded,
    setAttribute: (attr: string, val: string) => {
      if (attr === 'data-hold-border') upgraded = val === 'true';
    },
    insertAdjacentHTML: (pos: InsertPosition, markup: string) => {
      insertCount += 1;
      insertPos = pos;
      insertedHtml = markup;
    },
  };

  return {
    element: fakeBase,
    getInsertCount: () => insertCount,
    getInsertPos: () => insertPos,
    getInsertedHtml: () => insertedHtml,
    isUpgraded: () => upgraded,
  };
}

function createShadowHost(baseElement: HoldButtonBase | null = null): {
  readonly host: HoldButtonHost;
  readonly getVars: () => Readonly<Record<string, string>>;
  readonly getQueriedSelectors: () => readonly string[];
} {
  const vars: Record<string, string> = {};
  const queriedSelectors: string[] = [];
  return {
    host: {
      shadowRoot: baseElement
        ? {
            querySelector: (selector: string) => {
              queriedSelectors.push(selector);
              return selector === '.base' ? baseElement : null;
            },
          }
        : null,
      updateComplete: Promise.resolve(true),
      style: {
        setProperty: (k: string, v: string) => {
          vars[k] = v;
        },
      },
      getAttribute: () => null,
      setAttribute: () => undefined,
    },
    getVars: () => vars,
    getQueriedSelectors: () => queriedSelectors,
  };
}

describe('HoldButton Atom (Shadow DOM Cone Border & Shape Injection)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('applies radial cone CSS custom properties and extracts M3eShape polygon clip-paths into `.base` and `.wrapper`', async () => {
    const defaultEl = HoldButton({});
    defaultEl.props.ref?.(null);

    const mockBase = createMockBase(false);
    const mockHost = createShadowHost(mockBase.element);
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
    expect(mockBase.getInsertedHtml()).toContain(
      ':host(:not([data-shape="rounded"])) .base{padding:var(--hold-border-width,3px)!important;border-radius:0px!important}'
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
    const shapeHost = createShadowHost(shapeBase.element);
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
    const upgradedHost = createShadowHost(alreadyUpgradedBase.element);
    customEl.props.ref?.(upgradedHost.host);
    await upgradedHost.host.updateComplete;
    expect(alreadyUpgradedBase.getInsertCount()).toBe(0);

    const deferredBase = createMockBase(false);
    let ready = false;
    const deferredHost: HoldButtonHost = {
      shadowRoot: {
        querySelector: () => (ready ? deferredBase.element : null),
      },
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

    vi.stubGlobal('customElements', undefined);
    const noCeBase = createMockBase(false);
    const noCeHost = createShadowHost(noCeBase.element);
    defaultEl.props.ref?.(noCeHost.host);
    expect(noCeBase.isUpgraded()).toBe(true);
    expect(noCeBase.getInsertCount()).toBe(1);
    expect(noCeBase.getInsertedHtml()).not.toContain(
      '--m3e-filled-button-container'
    );
  });
});
