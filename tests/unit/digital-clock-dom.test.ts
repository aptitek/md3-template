import { describe, expect, it } from 'vitest';
import { digitalClockDom } from '../../src/theme/digital-clock-dom.ts';
import { digitalClockState } from '../../src/theme/digital-clock-state.ts';

type FakeNode = {
  readonly attrs: Record<string, string>;
  readonly state: { text: string };
  readonly children: Record<string, FakeNode>;
  readonly textContent: string;
  readonly getAttribute: (name: string) => string | null;
  readonly setAttribute: (name: string, value: string) => void;
  readonly replaceChildren: (...parts: readonly string[]) => void;
  readonly querySelector: (sel: string) => FakeNode | null;
};

function makeFakeNode(initialText = ''): FakeNode {
  const attrs: Record<string, string> = {};
  const state = { text: initialText };
  const children: Record<string, FakeNode> = {};
  return {
    attrs,
    state,
    children,
    get textContent() {
      return state.text;
    },
    getAttribute: (name) => attrs[name] ?? null,
    setAttribute: (name, value) => {
      attrs[name] = value;
    },
    replaceChildren: (...parts) => {
      state.text = parts.join('');
    },
    querySelector: (sel) => children[sel] ?? null,
  };
}

function makeSegmentNode(d0Text: string, d1Text: string) {
  const seg = makeFakeNode();
  const c0 = makeFakeNode();
  const c1 = makeFakeNode();
  const v0 = makeFakeNode(d0Text);
  const v1 = makeFakeNode(d1Text);
  c0.children['.digital_clock_flap_value'] = v0;
  c1.children['.digital_clock_flap_value'] = v1;
  seg.children['[data-digit="0"]'] = c0;
  seg.children['[data-digit="1"]'] = c1;
  return { seg, c0, c1, v0, v1 };
}

function makeClockDom() {
  const host = makeFakeNode();
  const startGrp = makeFakeNode();
  const endGrp = makeFakeNode();
  const h = makeSegmentNode('1', '0');
  const m = makeSegmentNode('1', '5');
  const ampm = makeFakeNode();
  const dial = makeFakeNode();
  const orb = makeFakeNode();
  ampm.children['[data-preset="ampm-dial"]'] = dial;
  ampm.children['[data-preset="ampm-orb"]'] = orb;
  const span = makeFakeNode('2h 15m');

  startGrp.children['[data-segment="hours"]'] = h.seg;
  startGrp.children['[data-segment="minutes"]'] = m.seg;
  startGrp.children['.digital_clock_ampm'] = ampm;

  host.children['[data-endpoint-group="start"]'] = startGrp;
  host.children['[data-endpoint-group="end"]'] = endGrp;
  host.children['[data-testid="digital-clock-span"]'] = span;

  const target = {
    closest: (sel: string) => (sel === '.digital_clock' ? host : null),
  } as unknown as EventTarget;

  return { host, target, h, m, ampm, dial, orb, span };
}

describe('digital-clock-dom live controller', () => {
  it('flips ONLY the changed digit card on +/- clicks and switches segments live', () => {
    const initial = digitalClockState.resolveState({
      mode: 'period',
      value: { hours: 10, minutes: 15 },
      endValue: { hours: 12, minutes: 30 },
    });
    const dom = makeClockDom();
    digitalClockDom.bindHost(null, initial);
    digitalClockDom.bindHost(dom.host, initial);

    const emitted: unknown[] = [];
    digitalClockDom.stepFromTarget(dom.target, {
      state: initial,
      dir: 1,
      onChange: (v, e) => emitted.push([v, e]),
    });
    // 15 -> 16: tens digit '1' unchanged (no flip), ones digit '5' -> '6' flipped!
    expect(dom.m.v0.state.text).toBe('1');
    expect(dom.m.c0.attrs['data-flip']).toBe(undefined);
    expect(dom.m.v1.state.text).toBe('6');
    expect(dom.m.c1.attrs['data-flip']).toBe('a');
    expect(dom.span.state.text).toBe('2h 14m');
    expect(
      dom.host.children['[data-endpoint-group="start"]']?.attrs[
        'data-active-group'
      ]
    ).toBe('true');
    expect(
      dom.host.children['[data-endpoint-group="end"]']?.attrs[
        'data-active-group'
      ]
    ).toBe('false');
    expect(dom.dial.attrs['data-active']).toBe('false');
    expect(dom.orb.attrs['data-active']).toBe('false');

    // Non-period mode does NOT patch end group; bindHost stores live state used over fallback
    const singleDom = makeClockDom();
    const singleBound = digitalClockState.resolveState({
      mode: 'time',
      value: { hours: 14, minutes: 20 },
    });
    const otherFallback = digitalClockState.resolveState({
      mode: 'time',
      value: { hours: 10, minutes: 0 },
    });
    digitalClockDom.bindHost(singleDom.host, singleBound);
    const singleOut: unknown[] = [];
    digitalClockDom.stepFromTarget(singleDom.target, {
      state: otherFallback,
      dir: 1,
      onChange: (v) => singleOut.push(v),
    });
    expect(singleOut).toEqual([{ hours: 14, minutes: 21 }]);
    expect(
      singleDom.host.children['[data-endpoint-group="end"]']?.attrs[
        'data-active-group'
      ]
    ).toBeUndefined();

    // Primitive closest() result and missing optional digit/value/orb nodes are safe
    digitalClockDom.stepFromTarget(
      { closest: () => 'primitive' } as unknown as EventTarget,
      { state: otherFallback, dir: 1 }
    );
    const sparseDom = makeClockDom();
    delete sparseDom.h.seg.children['[data-digit="0"]'];
    delete sparseDom.h.c1.children['.digital_clock_flap_value'];
    delete sparseDom.ampm.children['[data-preset="ampm-orb"]'];
    digitalClockDom.stepFromTarget(sparseDom.target, {
      state: singleBound,
      dir: 1,
    });

    const segs: unknown[] = [];
    digitalClockDom.selectSegment(dom.target, {
      state: initial,
      segment: 'hours',
      endpoint: 'start',
      onSegmentChange: (s, ep) => segs.push([s, ep]),
    });
    expect(dom.host.attrs['data-segment']).toBe('hours');
    expect(dom.h.seg.attrs['data-selected']).toBe('true');
    expect(segs).toEqual([['hours', 'start']]);

    digitalClockDom.stepFromTarget(dom.target, {
      state: initial,
      dir: 1,
      onChange: (v, e) => emitted.push([v, e]),
    });
    expect(dom.h.v1.state.text).toBe('1');
    expect(dom.h.c1.attrs['data-flip']).toBe('a');
    expect(typeof digitalClockDom.bindHost).toBe('function');
    expect(emitted).toHaveLength(2);
  });

  it('handles keyboard navigation, stepping, digit entry, readonly, and non-DOM targets', () => {
    const state = digitalClockState.resolveState({
      value: { hours: 9, minutes: 5 },
    });
    const dom = makeClockDom();
    digitalClockDom.bindHost(dom.host, state);

    const changes: unknown[] = [];
    const navs: unknown[] = [];
    let prevented = 0;
    const mkEvt = (
      key: string,
      currentTarget: EventTarget | null = dom.target
    ) => ({
      key,
      currentTarget,
      preventDefault: () => {
        prevented += 1;
      },
    });

    digitalClockDom.handleKeyDown(mkEvt('ArrowLeft'), state, {
      onSegmentChange: (s, ep) => navs.push([s, ep]),
    });
    digitalClockDom.handleKeyDown(mkEvt('ArrowRight'), state, {
      onSegmentChange: (s, ep) => navs.push([s, ep]),
    });
    digitalClockDom.handleKeyDown(mkEvt('+'), state, {
      onChange: (v) => changes.push(v),
    });
    digitalClockDom.handleKeyDown(mkEvt('-'), state, {
      onChange: (v) => changes.push(v),
    });
    digitalClockDom.handleKeyDown(mkEvt('4'), state, {
      onChange: (v) => changes.push(v),
    });
    digitalClockDom.handleKeyDown(mkEvt('12'), state, {
      onChange: (v) => changes.push(v),
    });
    digitalClockDom.handleKeyDown(mkEvt('a1'), state, {
      onChange: (v) => changes.push(v),
    });
    expect(navs).toEqual([
      ['hours', 'start'],
      ['minutes', 'start'],
    ]);
    expect(dom.host.attrs['data-endpoint']).toBe('start');
    digitalClockDom.handleKeyDown(mkEvt('Tab'), state, {
      onChange: (v) => changes.push(v),
    });
    expect(navs).toEqual([
      ['hours', 'start'],
      ['minutes', 'start'],
    ]);
    expect(changes).toEqual([
      { hours: 9, minutes: 6 },
      { hours: 9, minutes: 5 },
      { hours: 9, minutes: 54 },
    ]);
    expect(prevented).toBe(5);

    const ro = digitalClockState.resolveState({ mode: 'readonly' });
    digitalClockDom.handleKeyDown(mkEvt('ArrowUp', null), ro, {
      onChange: (v) => changes.push(v),
    });
    digitalClockDom.stepFromTarget({} as EventTarget, {
      state,
      dir: -1,
      onChange: (v) => changes.push(v),
    });
    expect(changes).toHaveLength(4);
  });

  it('toggles flip token a -> b and handles minimal DOM hosts safely', () => {
    const state = digitalClockState.resolveState({
      value: { hours: 10, minutes: 15 },
    });
    const dom = makeClockDom();
    digitalClockDom.bindHost(dom.host, state);
    digitalClockDom.stepFromTarget(dom.target, { state, dir: 1 });
    expect(dom.m.c1.attrs['data-flip']).toBe('a');
    digitalClockDom.stepFromTarget(dom.target, { state, dir: 1 });
    expect(dom.m.c1.attrs['data-flip']).toBe('b');

    const bareHost = { setAttribute: () => {} };
    const bareTarget = {
      closest: () => bareHost,
    } as unknown as EventTarget;
    digitalClockDom.bindHost(bareHost, state);
    digitalClockDom.stepFromTarget(bareTarget, { state, dir: 1 });
    digitalClockDom.stepFromTarget(
      { closest: 'not-a-fn' } as unknown as EventTarget,
      { state, dir: 1 }
    );
    expect(dom.m.v1.state.text).toBe('7');

    const twelve = digitalClockState.resolveState({
      format: '12h',
      value: { hours: 9, minutes: 30 },
    });
    const dom12 = makeClockDom();
    digitalClockDom.bindHost(dom12.host, twelve);
    const toggled: unknown[] = [];
    digitalClockDom.handleKeyDown(
      { key: 'ArrowLeft', currentTarget: dom.target, preventDefault: () => {} },
      state,
      {}
    );
    digitalClockDom.selectSegment(dom.target, {
      state,
      segment: 'hours',
      endpoint: 'start',
    });
    digitalClockDom.makeMeridiemToggle(twelve, 'start')();
    digitalClockDom.makeMeridiemToggle(twelve, 'start', (v) => toggled.push(v))(
      { currentTarget: dom12.target }
    );
    expect(toggled).toEqual([{ hours: 21, minutes: 30 }]);
    expect(dom12.ampm.attrs['data-meridiem']).toBe('PM');
    expect(dom12.dial.attrs['data-active']).toBe('true');
    const ro = digitalClockState.resolveState({
      mode: 'readonly',
      format: '12h',
    });
    digitalClockDom.makeMeridiemToggle(ro, 'end', (v) => toggled.push(v))({
      currentTarget: null,
    });
    expect(toggled).toHaveLength(1);
    expect(typeof digitalClockDom.makeMeridiemToggle).toBe('function');
  });
});
