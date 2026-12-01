import { describe, expect, it } from 'vitest';
import type {
  analogClockMath,
  ClockTime,
} from '../../src/theme/analog-clock-math.ts';
import { analogClockRuntime } from '../../src/theme/analog-clock-svg.ts';

type AnalogClockRenderState = ReturnType<
  typeof analogClockMath.resolveClockState
>;
type AnalogClockHost = NonNullable<
  Parameters<typeof analogClockRuntime.syncStage>[0]
>;

function makeClockHost() {
  const attrs: Record<string, string> = {};
  const log = { replaces: 0, html: '', pos: '' };
  const host: AnalogClockHost = {
    getAttribute: (name) => attrs[name] ?? null,
    setAttribute: (name, value) => {
      attrs[name] = value;
    },
    replaceChildren: () => {
      log.replaces += 1;
    },
    insertAdjacentHTML: (pos, markup) => {
      log.pos = pos;
      log.html = markup;
    },
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 200, height: 200 }),
  };
  return { host, attrs, log };
}

const PERIOD_STATE: AnalogClockRenderState = {
  mode: 'period',
  format: '24h',
  start: { hours: 9, minutes: 30 },
  end: { hours: 12, minutes: 15 },
  activeEndpoint: 'start',
  minuteStep: 5,
  hasPeriod: true,
  readoutMode: 'time',
};

describe('analog-clock-svg runtime module', () => {
  it('renders 12-sided cookie, 12 ticks, wavy period arc, and numbered handles cleanly across modes', () => {
    const periodSvg = analogClockRuntime.renderClockSvg(PERIOD_STATE);
    expect(periodSvg).toContain('id="ac-clip"');
    expect(periodSvg).toContain('data-handle="hour" data-selected="true"');
    expect(periodSvg).toContain('data-handle="minute" data-selected="false"');
    expect(periodSvg).toContain('analog_clock_cookie');
    expect(periodSvg).toContain('analog_clock_wave');
    expect(periodSvg).toContain('analog_clock_handle_hour');
    expect(periodSvg).toContain('analog_clock_handle_minute');
    expect(periodSvg).toContain('>12</text>');
    expect(periodSvg).toContain('>15</text>');
    expect(periodSvg).not.toContain('analog_clock_sector');
    expect(periodSvg).not.toContain('analog_clock_hand_hour');
    const minSelSvg = analogClockRuntime.renderClockSvg(
      PERIOD_STATE,
      'clip-z',
      'minute'
    );
    expect(minSelSvg).toContain('id="clip-z"');
    expect(minSelSvg).toContain('data-handle="minute" data-selected="true"');
    expect(minSelSvg).toContain('data-handle="hour" data-selected="false"');

    const twelveHourSvg = analogClockRuntime.renderClockSvg({
      ...PERIOD_STATE,
      format: '12h',
      start: { hours: 0, minutes: 5 },
      mode: 'readonly',
      hasPeriod: false,
    });
    expect(twelveHourSvg).not.toContain('analog_clock_wave');
    expect(twelveHourSvg).toContain('>12</text>');
    expect(twelveHourSvg).toContain('>05</text>');
  });

  it('syncs stage idempotently and handles pointer dragging for hour and minute hands', () => {
    analogClockRuntime.syncStage(null, PERIOD_STATE);

    const { host, log } = makeClockHost();
    analogClockRuntime.syncStage(host, PERIOD_STATE);
    expect(log.replaces).toBe(1);
    expect(log.pos).toBe('afterbegin');
    expect(host.getAttribute('data-selected-handle')).toBe('hour');
    expect(/id="ac-[a-z0-9-]{8}"/.test(log.html)).toBe(true);
    analogClockRuntime.syncStage(host, PERIOD_STATE);
    expect(log.replaces).toBe(1);
    // Switching from period (with period-start selected) to single resets selected handle to 'hour'; valid selection is preserved
    analogClockRuntime.syncStage(host, PERIOD_STATE, 'minute');
    analogClockRuntime.syncStage(host, {
      ...PERIOD_STATE,
      start: { hours: 10, minutes: 0 },
    });
    expect(host.getAttribute('data-selected-handle')).toBe('minute');
    analogClockRuntime.syncStage(host, PERIOD_STATE, 'period-start');
    expect(host.getAttribute('data-selected-handle')).toBe('period-start');
    analogClockRuntime.syncStage(host, {
      ...PERIOD_STATE,
      mode: 'single',
      hasPeriod: false,
    });
    expect(host.getAttribute('data-selected-handle')).toBe('hour');
    analogClockRuntime.syncStage(host, PERIOD_STATE);

    const changes: [ClockTime, ClockTime | undefined][] = [];
    const onChange = (s: ClockTime, e?: ClockTime) => changes.push([s, e]);

    // Inner ring drag updates end hour hand (3 o'clock -> 15:15)
    analogClockRuntime.handlePointerDown(
      { clientX: 130, clientY: 100, currentTarget: host },
      onChange
    );
    expect(changes[0]?.[0]).toEqual({ hours: 9, minutes: 30 });
    expect(changes[0]?.[1]).toEqual({ hours: 15, minutes: 15 });

    // Drag continues with locked hand until pointerUp
    analogClockRuntime.handlePointerMove(
      { clientX: 100, clientY: 130, currentTarget: host },
      onChange
    );
    // Safe when onChange is omitted during active move
    analogClockRuntime.handlePointerMove({
      clientX: 100,
      clientY: 130,
      currentTarget: host,
    });
    expect(changes[1]?.[1]).toEqual({ hours: 18, minutes: 15 });

    analogClockRuntime.handlePointerUp({
      clientX: 100,
      clientY: 130,
      currentTarget: host,
    });
    analogClockRuntime.handlePointerMove(
      { clientX: 100, clientY: 70, currentTarget: host },
      onChange
    );
    expect(changes).toHaveLength(2);
    expect(typeof analogClockRuntime.syncStage).toBe('function');

    // Clicking directly on the minute puck selects ONLY minute without jumping, then dragging updates minute
    const endState: AnalogClockRenderState = {
      ...PERIOD_STATE,
      activeEndpoint: 'end',
    };
    analogClockRuntime.syncStage(host, endState);
    analogClockRuntime.handlePointerDown(
      { clientX: 163, clientY: 100, currentTarget: host },
      onChange
    );
    expect(host.getAttribute('data-selected-handle')).toBe('minute');
    analogClockRuntime.handlePointerMove(
      { clientX: 100, clientY: 190, currentTarget: host },
      onChange
    );
    expect(changes[2]?.[1]).toEqual({ hours: 12, minutes: 30 });
    analogClockRuntime.handlePointerUp({
      clientX: 100,
      clientY: 190,
      currentTarget: host,
    });

    // Single mode emits undefined endValue; readonly & missing targets are no-ops
    const singleHost = makeClockHost();
    analogClockRuntime.syncStage(singleHost.host, {
      ...PERIOD_STATE,
      mode: 'single',
      hasPeriod: false,
    });
    analogClockRuntime.handlePointerDown(
      { clientX: 190, clientY: 100, currentTarget: singleHost.host },
      onChange
    );
    expect(changes[3]?.[1]).toBe(undefined);

    const readonlyHost = makeClockHost();
    analogClockRuntime.syncStage(readonlyHost.host, {
      ...PERIOD_STATE,
      mode: 'readonly',
    });
    analogClockRuntime.handlePointerDown(
      { clientX: 190, clientY: 100, currentTarget: readonlyHost.host },
      onChange
    );
    analogClockRuntime.handlePointerDown({ clientX: 0, clientY: 0 }, onChange);
    analogClockRuntime.handlePointerMove({ clientX: 0, clientY: 0 }, onChange);
    analogClockRuntime.handlePointerUp({ clientX: 0, clientY: 0 });
    analogClockRuntime.handlePointerUp({
      clientX: 0,
      clientY: 0,
      currentTarget: makeClockHost().host,
    });
    expect(changes).toHaveLength(4);
  });

  it('adjusts active endpoint via keyboard arrows with shift hour multiplier', () => {
    const updates: [ClockTime, ClockTime | undefined][] = [];
    let prevented = 0;
    const keyEvent = (key: string, shiftKey = false) => ({
      key,
      shiftKey,
      preventDefault: () => {
        prevented += 1;
      },
    });

    analogClockRuntime.handleKeyDown(
      keyEvent('ArrowRight'),
      PERIOD_STATE,
      (s, e) => updates.push([s, e])
    );
    expect(updates[0]?.[1]).toEqual({ hours: 12, minutes: 20 });
    expect(prevented).toBe(1);

    analogClockRuntime.handleKeyDown(
      keyEvent('ArrowDown', true),
      { ...PERIOD_STATE, activeEndpoint: 'end' },
      (s, e) => updates.push([s, e])
    );
    expect(updates[1]?.[1]).toEqual({ hours: 11, minutes: 15 });

    analogClockRuntime.handleKeyDown(
      keyEvent('ArrowUp'),
      { ...PERIOD_STATE, mode: 'single', hasPeriod: false },
      (s, e) => updates.push([s, e])
    );
    expect(updates[2]?.[1]).toBe(undefined);

    analogClockRuntime.handleKeyDown(
      keyEvent('ArrowLeft'),
      { ...PERIOD_STATE, mode: 'readonly' },
      (s, e) => updates.push([s, e])
    );
    analogClockRuntime.handleKeyDown(keyEvent('Tab'), PERIOD_STATE, (s, e) =>
      updates.push([s, e])
    );
    expect(updates).toHaveLength(3);

    const { host } = makeClockHost();
    analogClockRuntime.syncStage(host, PERIOD_STATE);
    const handlers = analogClockRuntime.createClockHandlers(
      PERIOD_STATE,
      (s, e) => updates.push([s, e])
    );
    handlers.onPointerDown({ clientX: 130, clientY: 100, currentTarget: host });
    handlers.onPointerMove({ clientX: 100, clientY: 130, currentTarget: host });
    handlers.onPointerUp({ clientX: 100, clientY: 130, currentTarget: host });
    handlers.onKeyDown(keyEvent('ArrowRight'));
    expect(updates).toHaveLength(6);
  });

  function makePatchableHost() {
    const mkNode = () => {
      const attrs: Record<string, string> = {};
      const state = { text: '' };
      return {
        attrs,
        state,
        setAttribute: (k: string, v: string) => {
          attrs[k] = v;
        },
        replaceChildren: (...parts: readonly string[]) => {
          state.text = parts.join('');
        },
      };
    };
    const nodes: Record<string, ReturnType<typeof mkNode>> = {
      '.analog_clock_handle_group_hour': mkNode(),
      '.analog_clock_handle_upright_hour': mkNode(),
      '.analog_clock_handle_text_hour': mkNode(),
      '.analog_clock_handle_group_minute': mkNode(),
      '.analog_clock_handle_upright_minute': mkNode(),
      '.analog_clock_handle_text_minute': mkNode(),
      '.analog_clock_sector': mkNode(),
      '.analog_clock_wave_clip': mkNode(),
      '.analog_clock_period_handle_start': mkNode(),
      '.analog_clock_period_handle_end': mkNode(),
    };
    const readout = mkNode();
    const base = makeClockHost();
    const host: AnalogClockHost = {
      ...base.host,
      querySelector: (sel) => nodes[sel] ?? null,
      parentElement: {
        querySelector: (sel) =>
          sel === '[data-testid="analog-clock-readout"]' ? readout : null,
      },
    };
    return { host, nodes, readout, log: base.log };
  }

  it('patches SVG handles, period wave, and centered readout in place for smooth transitions', () => {
    const { host, nodes, readout, log } = makePatchableHost();
    const attr = (sel: string, k: string) => nodes[sel]?.attrs[k];
    const txt = (sel: string) => nodes[sel]?.state.text;

    analogClockRuntime.syncStage(host, PERIOD_STATE);
    expect(log.replaces).toBe(0);
    expect(attr('.analog_clock_handle_group_hour', 'style')).toContain(
      'transform:rotate('
    );
    expect(attr('.analog_clock_handle_group_hour', 'data-selected')).toBe(
      'true'
    );
    expect(attr('.analog_clock_handle_group_minute', 'data-selected')).toBe(
      'false'
    );
    expect(attr('.analog_clock_handle_upright_hour', 'style')).toContain(
      'transform:rotate(-'
    );
    expect(txt('.analog_clock_handle_text_hour')).toBe('12');
    expect(txt('.analog_clock_handle_text_minute')).toBe('15');
    expect(attr('.analog_clock_wave_clip', 'd')).toContain('A118 118');
    expect(attr('.analog_clock_period_handle_start', 'style')).toBe(
      'transform:rotate(285deg)'
    );
    expect(readout.state.text).toBe('09:30 – 12:15 · 2h 45m');

    nodes['.analog_clock_wave_clip']!.attrs.d = '';
    analogClockRuntime.syncStage(host, {
      ...PERIOD_STATE,
      hasPeriod: false,
      mode: 'single',
      readoutMode: 'duration',
    });
    expect(attr('.analog_clock_wave_clip', 'd')).toBe('');
    expect(readout.state.text).toBe('9h 30m');
  });

  it('handles keyboard step readout patching and missing optional DOM nodes safely', () => {
    const { host, readout } = makePatchableHost();
    analogClockRuntime.syncStage(host, {
      ...PERIOD_STATE,
      hasPeriod: false,
      mode: 'single',
      readoutMode: 'duration',
    });
    // Keyboard step on mounted host syncs stage readout in place
    analogClockRuntime.handleKeyDown(
      { key: 'ArrowUp', currentTarget: host, preventDefault: () => {} },
      PERIOD_STATE
    );
    expect(readout.state.text).toBe('10h 30m');

    // Missing optional wave clip / parentElement / readout node are safe
    const bareNodes = makePatchableHost();
    delete bareNodes.nodes['.analog_clock_wave_clip'];
    const noParentHost: AnalogClockHost = {
      ...bareNodes.host,
      parentElement: undefined,
    };
    analogClockRuntime.syncStage(noParentHost, PERIOD_STATE);
    const noReadoutNodes = makePatchableHost();
    const noReadoutHost: AnalogClockHost = {
      ...noReadoutNodes.host,
      parentElement: { querySelector: () => null },
    };
    analogClockRuntime.syncStage(noReadoutHost, PERIOD_STATE);
  });

  it('drags period start and end handles directly on the clock dial', () => {
    const { host } = makePatchableHost();
    analogClockRuntime.syncStage(host, PERIOD_STATE);
    const periodChanges: [ClockTime, ClockTime | undefined][] = [];
    // Clicking outer blue handle (start minute at 6 o'clock -> y=190) selects ONLY period-end, dragging sets start minutes
    analogClockRuntime.handlePointerDown(
      { clientX: 100, clientY: 190, currentTarget: host },
      (s, e) => periodChanges.push([s, e])
    );
    expect(host.getAttribute('data-selected-handle')).toBe('period-end');
    expect(periodChanges).toHaveLength(0);
    analogClockRuntime.handlePointerMove(
      { clientX: 190, clientY: 100, currentTarget: host },
      (s, e) => periodChanges.push([s, e])
    );
    analogClockRuntime.handlePointerUp({
      clientX: 190,
      clientY: 100,
      currentTarget: host,
    });
    expect(periodChanges[0]?.[0]).toEqual({ hours: 9, minutes: 15 });
    expect(periodChanges[0]?.[1]).toEqual({ hours: 12, minutes: 15 });

    // Clicking outer green handle (start hour at 9:15 -> x=11, y=88) selects ONLY period-start
    analogClockRuntime.handlePointerDown(
      { clientX: 11, clientY: 88, currentTarget: host },
      (s, e) => periodChanges.push([s, e])
    );
    expect(host.getAttribute('data-selected-handle')).toBe('period-start');
    analogClockRuntime.handlePointerMove(
      { clientX: 100, clientY: 20, currentTarget: host },
      (s, e) => periodChanges.push([s, e])
    );
    expect(periodChanges[1]?.[0]).toEqual({ hours: 12, minutes: 15 });
    expect(periodChanges[1]?.[1]).toEqual({ hours: 12, minutes: 15 });

    // Keyboard handle cycling & direct selection (Enter / h / m / s / e)
    let keyPrev = 0;
    const mkKey = (key: string) => ({
      key,
      currentTarget: host,
      preventDefault: () => {
        keyPrev += 1;
      },
    });
    analogClockRuntime.handleKeyDown(mkKey('Enter'), PERIOD_STATE);
    expect(host.getAttribute('data-selected-handle')).toBe('period-end');
    analogClockRuntime.handleKeyDown(mkKey('m'), PERIOD_STATE);
    expect(host.getAttribute('data-selected-handle')).toBe('minute');
    analogClockRuntime.handleKeyDown(mkKey('h'), PERIOD_STATE);
    expect(host.getAttribute('data-selected-handle')).toBe('hour');
    expect(keyPrev).toBe(3);
  });

  it('falls back to full SVG mount when partial DOM nodes are missing', () => {
    const base = makeClockHost();
    const partialHost: AnalogClockHost = {
      ...base.host,
      querySelector: (sel) =>
        sel === '.analog_clock_handle_group_hour' ||
        sel === '.analog_clock_handle_text_hour'
          ? { setAttribute: () => {}, replaceChildren: () => {} }
          : null,
      parentElement: {},
    };
    analogClockRuntime.syncStage(partialHost, {
      ...PERIOD_STATE,
      start: { hours: 4, minutes: 0 },
    });
    expect(base.log.replaces).toBe(1);
    const alignedSvg = analogClockRuntime.renderClockSvg({
      ...PERIOD_STATE,
      start: { hours: 0, minutes: 0 },
      end: { hours: 3, minutes: 30 },
    });
    expect(alignedSvg).toContain('rotate(-11deg)');
    expect(alignedSvg).toContain('rotate(11deg)');
  });
});
