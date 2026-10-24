import { renderToStaticMarkup } from 'react-dom/server';
import { Box } from 'styled-system/jsx';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  Accordeon,
  type AccordeonHost,
} from '../../src/components/atoms/accordeon.tsx';

function createMockAccordeonHost(initialFolded?: string): {
  readonly host: AccordeonHost;
  readonly getVars: () => Readonly<Record<string, string>>;
  readonly getAttr: (name: string) => string | null;
  readonly getSetAttrCalls: () => number;
} {
  const vars: Record<string, string> = {};
  const attrs = new Map<string, string>(
    initialFolded !== undefined ? [['data-folded', initialFolded]] : []
  );
  let setAttrCalls = 0;

  return {
    host: {
      style: {
        setProperty: (property: string, value: string) => {
          vars[property] = value;
        },
      },
      getAttribute: (name: string) => attrs.get(name) ?? null,
      setAttribute: (name: string, value: string) => {
        setAttrCalls += 1;
        attrs.set(name, value);
      },
    },
    getVars: () => vars,
    getAttr: (name: string) => attrs.get(name) ?? null,
    getSetAttrCalls: () => setAttrCalls,
  };
}

describe('Accordeon Atom (Single-Instance 3D W-Fold Surface)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders single instance of child without duplicating the view across panels', () => {
    let mountCount = 0;
    function SingleInstanceView() {
      mountCount += 1;
      return <Box data-testid="unique-child-instance" />;
    }

    const html = renderToStaticMarkup(
      <Accordeon folds={2} ariaLabel="Interactive Folded Map">
        <SingleInstanceView />
      </Accordeon>
    );

    expect(mountCount).toBe(1);
    expect(html).toContain('data-testid="unique-child-instance"');
    expect(html.match(/unique-child-instance/g)).toHaveLength(1);
  });

  it('renders default unfolded state with localized ARIA attributes and 4 panels', () => {
    const html = renderToStaticMarkup(
      <Accordeon>
        <Box data-testid="child-box" />
      </Accordeon>
    );

    expect(html).toContain('data-testid="accordeon-root"');
    expect(html).toContain('data-testid="accordeon-viewport"');
    expect(html).toContain('data-testid="accordeon-content"');
    expect(html).toContain('data-testid="accordeon-creases"');
    expect(html).toContain('data-testid="accordeon-elevation"');
    expect(html).toContain('accordeon_root');
    expect(html).toContain('accordeon_viewport');
    expect(html).toContain('accordeon_content');
    expect(html).toContain('accordeon_creases');
    expect(html).toContain('accordeon_crease_panel');
    expect(html).toContain('accordeon_elevation');
    expect(html).toContain('accordeon_elevation_panel');
    expect(html).toContain('data-folded="false"');
    expect(html).toContain('data-panels="4"');
    expect(html).toContain('aria-expanded="true"');
    expect(html).toContain('aria-label="Interactive 3D accordion region"');
    expect(html).toContain('role="button"');
    expect(html).toContain('tabindex="0"');
    expect(html).toContain('data-panel-index="0"');
    expect(html).toContain('data-panel-index="3"');
    expect(html).not.toContain('data-panel-index="4"');
    expect(html).toContain('data-crease-even="true"');
    expect(html).toContain('data-crease-even="false"');
  });

  it('resolves French locale, custom id, custom dataTestId, defaultFolded, and controlled isFolded override', () => {
    const frFoldedHtml = renderToStaticMarkup(
      <Accordeon
        id="lyon-map-fold"
        dataTestId="custom-accordeon"
        locale="fr"
        defaultFolded={true}
        folds={1}
      >
        <Box />
      </Accordeon>
    );
    expect(frFoldedHtml).toContain('id="lyon-map-fold"');
    expect(frFoldedHtml).toContain('data-testid="custom-accordeon"');
    expect(frFoldedHtml).toContain(
      'aria-label="Région pliable en accordéon 3D"'
    );
    expect(frFoldedHtml).toContain('data-folded="true"');
    expect(frFoldedHtml).toContain('aria-expanded="false"');
    expect(frFoldedHtml).toContain('data-panels="2"');
    expect(frFoldedHtml).not.toContain('data-panel-index="2"');

    const controlledUnfoldedHtml = renderToStaticMarkup(
      <Accordeon isFolded={false} defaultFolded={true} ariaLabel="Custom Label">
        <Box />
      </Accordeon>
    );
    expect(controlledUnfoldedHtml).toContain('data-folded="false"');
    expect(controlledUnfoldedHtml).toContain('aria-expanded="true"');
    expect(controlledUnfoldedHtml).toContain('aria-label="Custom Label"');
  });

  it('normalizes folds and panels into even panel counts >= 2 and falls back to 4 for invalid values', () => {
    expect(
      renderToStaticMarkup(
        <Accordeon folds={3}>
          <Box />
        </Accordeon>
      )
    ).toContain('data-panels="6"');
    expect(
      renderToStaticMarkup(
        <Accordeon folds={0.5}>
          <Box />
        </Accordeon>
      )
    ).toContain('data-panels="2"');
    expect(
      renderToStaticMarkup(
        <Accordeon panels={3}>
          <Box />
        </Accordeon>
      )
    ).toContain('data-panels="4"');
    expect(
      renderToStaticMarkup(
        <Accordeon panels={1}>
          <Box />
        </Accordeon>
      )
    ).toContain('data-panels="2"');
    expect(
      renderToStaticMarkup(
        <Accordeon panels={6}>
          <Box />
        </Accordeon>
      )
    ).toContain('data-panels="6"');
    expect(
      renderToStaticMarkup(
        <Accordeon folds={0} panels={0}>
          <Box />
        </Accordeon>
      )
    ).toContain('data-panels="4"');
    expect(
      renderToStaticMarkup(
        <Accordeon folds={-2} panels={Number.NaN}>
          <Box />
        </Accordeon>
      )
    ).toContain('data-panels="4"');
  });

  it('applies 3D perspective, angle, and W-fold polygon clip-path CSS variables via ref callback', () => {
    const defaultEl = Accordeon({ children: null });
    defaultEl.props.ref?.(null);

    const mockDefault = createMockAccordeonHost();
    defaultEl.props.ref?.(mockDefault.host);
    expect(mockDefault.getVars()).toEqual({
      '--accordeon-panels': '4',
      '--accordeon-perspective': '1200px',
      '--accordeon-max-angle': '0deg',
      '--accordeon-clip-unfolded':
        'polygon(0% 0%, 25% 0%, 50% 0%, 75% 0%, 100% 0%, 100% 100%, 75% 100%, 50% 100%, 25% 100%, 0% 100%)',
      '--accordeon-clip-folded':
        'polygon(0% 0%, 25% 4%, 50% 0%, 75% 4%, 100% 0%, 100% 100%, 75% 96%, 50% 100%, 25% 96%, 0% 100%)',
    });

    const customEl = Accordeon({
      children: null,
      folds: 3,
      perspective: 1600,
      maxAngle: 28,
    });
    const mockCustom = createMockAccordeonHost();
    customEl.props.ref?.(mockCustom.host);
    expect(mockCustom.getVars()['--accordeon-panels']).toBe('6');
    expect(mockCustom.getVars()['--accordeon-perspective']).toBe('1600px');
    expect(mockCustom.getVars()['--accordeon-max-angle']).toBe('28deg');
    expect(mockCustom.getVars()['--accordeon-clip-folded']).toContain(
      '16.67% 4%'
    );
    expect(mockCustom.getVars()['--accordeon-clip-folded']).toContain(
      '83.33% 96%'
    );
  });

  it('toggles fold state on click and dispatches window resize after 600ms when unfolding', () => {
    const toggledStates: boolean[] = [];
    const dispatchEventMock = vi.fn();
    (globalThis as unknown as { window: unknown }).window = {
      dispatchEvent: dispatchEventMock,
    };

    try {
      const uncontrolledEl = Accordeon({
        children: null,
        defaultFolded: false,
        onToggle: (next) => {
          toggledStates.push(next);
        },
      });
      const mockHost = createMockAccordeonHost('false');

      uncontrolledEl.props.onClick?.({ currentTarget: mockHost.host });
      expect(toggledStates).toEqual([true]);
      expect(mockHost.getAttr('data-folded')).toBe('true');
      expect(mockHost.getAttr('aria-expanded')).toBe('false');
      vi.advanceTimersByTime(600);
      expect(dispatchEventMock).not.toHaveBeenCalled();

      uncontrolledEl.props.onClick?.({ currentTarget: mockHost.host });
      expect(toggledStates).toEqual([true, false]);
      expect(mockHost.getAttr('data-folded')).toBe('false');
      expect(mockHost.getAttr('aria-expanded')).toBe('true');
      vi.advanceTimersByTime(599);
      expect(dispatchEventMock).not.toHaveBeenCalled();
      vi.advanceTimersByTime(1);
      expect(dispatchEventMock).toHaveBeenCalledTimes(1);
    } finally {
      delete (globalThis as unknown as { window?: unknown }).window;
    }
  });

  it('handles Enter/Space keyboard toggles, missing target attributes, and controlled mode', () => {
    const toggledStates: boolean[] = [];
    const uncontrolledEl = Accordeon({
      children: null,
      defaultFolded: false,
      onToggle: (next) => {
        toggledStates.push(next);
      },
    });
    const mockHost = createMockAccordeonHost('false');
    let preventedCount = 0;
    const preventDefault = () => {
      preventedCount += 1;
    };

    uncontrolledEl.props.onKeyDown?.({
      key: 'Enter',
      currentTarget: mockHost.host,
      preventDefault,
    });
    expect(preventedCount).toBe(1);
    expect(mockHost.getAttr('data-folded')).toBe('true');

    uncontrolledEl.props.onKeyDown?.({
      key: ' ',
      currentTarget: mockHost.host,
      preventDefault,
    });
    expect(preventedCount).toBe(2);
    expect(mockHost.getAttr('data-folded')).toBe('false');

    uncontrolledEl.props.onKeyDown?.({
      key: 'Tab',
      currentTarget: mockHost.host,
      preventDefault,
    });
    expect(preventedCount).toBe(2);
    expect(mockHost.getAttr('data-folded')).toBe('false');

    const hostWithoutAttr = createMockAccordeonHost();
    const defaultFoldedEl = Accordeon({
      children: null,
      defaultFolded: true,
      onToggle: (next) => {
        toggledStates.push(next);
      },
    });
    defaultFoldedEl.props.onClick?.({ currentTarget: hostWithoutAttr.host });
    expect(hostWithoutAttr.getAttr('data-folded')).toBe('false');
    defaultFoldedEl.props.onClick?.({});

    const controlledHost = createMockAccordeonHost('true');
    const controlledEl = Accordeon({
      children: null,
      isFolded: true,
      onToggle: (next) => {
        toggledStates.push(next);
      },
    });
    controlledEl.props.onClick?.({ currentTarget: controlledHost.host });
    expect(controlledHost.getSetAttrCalls()).toBe(0);
    expect(toggledStates.at(-1)).toBe(false);
  });
});
