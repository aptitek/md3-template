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

describe('Accordeon Atom (Ref Variables, Click & Keyboard Interaction)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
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
    Reflect.set(globalThis, 'window', {
      dispatchEvent: dispatchEventMock,
    });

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
      const dispatched = dispatchEventMock.mock.calls[0]?.[0] as Event;
      expect(dispatched.type).toBe('resize');
    } finally {
      Reflect.deleteProperty(globalThis, 'window');
    }

    // Unfolding without window or onToggle completes safely without throwing
    const noWindowEl = Accordeon({ children: null, defaultFolded: true });
    const noWindowHost = createMockAccordeonHost('true');
    noWindowEl.props.onClick?.({ currentTarget: noWindowHost.host });
    expect(noWindowHost.getAttr('data-folded')).toBe('false');
    vi.advanceTimersByTime(600);
    expect(noWindowHost.getAttr('aria-expanded')).toBe('true');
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
    controlledEl.props.ref?.(controlledHost.host);
    controlledEl.props.onClick?.({ currentTarget: controlledHost.host });
    expect(controlledHost.getSetAttrCalls()).toBe(0);
    expect(toggledStates.at(-1)).toBe(false);
  });
});
