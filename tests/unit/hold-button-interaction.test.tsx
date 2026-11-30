import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  HoldButton,
  type HoldButtonHost,
} from '../../src/components/atoms/hold-button.tsx';

function createInteractiveHost(): {
  readonly host: HoldButtonHost;
  readonly getAttr: (name: string) => string | null;
} {
  const attrs = new Map<string, string>([
    ['data-shape', 'rounded'],
    ['data-holding', 'false'],
    ['data-completed', 'false'],
    ['data-shaking', 'false'],
  ]);
  return {
    host: {
      shadowRoot: null,
      updateComplete: Promise.resolve(true),
      style: { setProperty: () => undefined },
      getAttribute: (name: string) => attrs.get(name) ?? null,
      setAttribute: (name: string, value: string) => {
        attrs.set(name, value);
      },
    },
    getAttr: (name: string) => attrs.get(name) ?? null,
  };
}

describe('HoldButton Atom (Pointer & Keyboard Hold Lifecycle)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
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
    const mock = createInteractiveHost();

    el.props.onPointerDown?.({ button: 2, currentTarget: mock.host });
    expect(mock.getAttr('data-holding')).toBe('false');

    el.props.onPointerDown?.({ button: 0, currentTarget: mock.host });
    expect(mock.getAttr('data-shape')).toBe('sunny');
    expect(mock.getAttr('data-holding')).toBe('true');
    expect(mock.getAttr('data-completed')).toBe('false');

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

    el.props.onPointerUp?.({ currentTarget: mock.host });
    expect(briefCount).toBe(0);
    expect(mock.getAttr('data-shaking')).toBe('false');

    // Starting a new hold after completion resets data-completed to 'false'
    el.props.onPointerDown?.({ button: 0, currentTarget: mock.host });
    expect(mock.getAttr('data-completed')).toBe('false');

    // Completing a hold without onHoldComplete callback succeeds cleanly
    const noCbEl = HoldButton({ holdingTime: 200 });
    const noCbHost = createInteractiveHost();
    noCbEl.props.onPointerDown?.({ button: 0, currentTarget: noCbHost.host });
    vi.advanceTimersByTime(200);
    expect(noCbHost.getAttr('data-completed')).toBe('true');
  });

  function createHoldHarness(holdingTime = 500) {
    let completedCount = 0;
    let briefCount = 0;
    const el = HoldButton({
      holdingTime,
      onHoldComplete: () => {
        completedCount += 1;
      },
      onBriefPress: () => {
        briefCount += 1;
      },
    });
    return {
      el,
      mock: createInteractiveHost(),
      getCompleted: () => completedCount,
      getBrief: () => briefCount,
    };
  }

  it('retracts border, triggers 400ms shake, and fires onBriefPress when released early', () => {
    const { el, mock, getCompleted, getBrief } = createHoldHarness(1000);

    el.props.onPointerDown?.({ currentTarget: mock.host });
    vi.advanceTimersByTime(300);
    el.props.onPointerUp?.({ currentTarget: mock.host });

    expect(mock.getAttr('data-holding')).toBe('false');
    expect(mock.getAttr('data-completed')).toBe('false');
    expect(mock.getAttr('data-shaking')).toBe('true');
    expect(getBrief()).toBe(1);

    vi.advanceTimersByTime(399);
    expect(mock.getAttr('data-shaking')).toBe('true');
    vi.advanceTimersByTime(1);
    expect(mock.getAttr('data-shaking')).toBe('false');
    expect(getCompleted()).toBe(0);
  });

  it('cancels hold without shaking on pointerLeave/pointerCancel and ignores interactions when disabled', () => {
    const { el, mock, getCompleted, getBrief } = createHoldHarness(500);

    for (const cancel of [el.props.onPointerLeave, el.props.onPointerCancel]) {
      el.props.onPointerDown?.({ currentTarget: mock.host });
      expect(mock.getAttr('data-holding')).toBe('true');
      cancel?.({ currentTarget: mock.host });
      expect(mock.getAttr('data-holding')).toBe('false');
      expect(mock.getAttr('data-shaking')).toBe('false');
      vi.advanceTimersByTime(600);
      expect(getCompleted()).toBe(0);
      expect(getBrief()).toBe(0);
    }

    el.props.onPointerDown?.({});
    el.props.onPointerUp?.({});
    const disabledEl = HoldButton({ disabled: true });
    disabledEl.props.onPointerDown?.({ currentTarget: mock.host });
    expect(mock.getAttr('data-holding')).toBe('false');
  });

  it('supports Enter and Space keyboard hold activation while ignoring key repeat and other keys', () => {
    const { el, mock, getCompleted, getBrief } = createHoldHarness(500);
    let prevented = 0;
    const preventDefault = () => {
      prevented += 1;
    };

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
    expect(getBrief()).toBe(1);
    expect(mock.getAttr('data-holding')).toBe('false');

    el.props.onKeyDown?.({
      key: ' ',
      currentTarget: mock.host,
      preventDefault,
    });
    expect(prevented).toBe(3);
    vi.advanceTimersByTime(500);
    expect(getCompleted()).toBe(1);
    el.props.onKeyUp?.({
      key: ' ',
      currentTarget: mock.host,
      preventDefault,
    });
    expect(prevented).toBe(4);
    expect(getBrief()).toBe(1);
  });

  it('handles keyboard events cleanly when preventDefault is omitted', () => {
    const el = HoldButton({ holdingTime: 500 });
    const mock = createInteractiveHost();
    el.props.onKeyDown?.({ key: 'Enter', currentTarget: mock.host });
    expect(mock.getAttr('data-holding')).toBe('true');
  });
});
