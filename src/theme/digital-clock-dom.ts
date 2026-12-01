import { analogClockMath, type AnalogClockProps } from './analog-clock-math';

type ClockEndpoint = NonNullable<AnalogClockProps['activeEndpoint']>;
import {
  digitalClockState,
  type DigitalClockProps,
} from './digital-clock-state';

type DigitalClockSegment = NonNullable<DigitalClockProps['activeSegment']>;

type DigitalClockResolved = ReturnType<typeof digitalClockState.resolveState>;

type DigitalNode = {
  readonly textContent?: string | null;
  readonly getAttribute?: (name: string) => string | null;
  readonly setAttribute: (name: string, value: string) => void;
  readonly replaceChildren: (...nodes: readonly string[]) => void;
  readonly querySelector?: (sel: string) => DigitalNode | null;
};

type DigitalHost = {
  readonly setAttribute: (name: string, value: string) => void;
  readonly querySelector?: (sel: string) => DigitalNode | null;
};

type DigitalKeyEvent = {
  readonly key: string;
  readonly currentTarget?: EventTarget | null;
  readonly preventDefault: () => void;
};

const HOST_STATE = new WeakMap<DigitalHost, DigitalClockResolved>();
const STEP_KEYS: Readonly<Record<string, 1 | -1>> = {
  ArrowUp: 1,
  '+': 1,
  ArrowDown: -1,
  '-': -1,
};
const NAV_KEYS: Readonly<Record<string, DigitalClockSegment>> = {
  ArrowLeft: 'hours',
  ArrowRight: 'minutes',
};

const queryNode = (p: DigitalNode | DigitalHost, sel: string) =>
  p.querySelector ? p.querySelector(sel) : null;
const hasClosest = (t: EventTarget | null | undefined): boolean =>
  Boolean(t && typeof t === 'object' && 'closest' in t);

function findHost(target: EventTarget | null | undefined): DigitalHost | null {
  if (!hasClosest(target)) return null;
  const closest = Reflect.get(Object(target), 'closest');
  return typeof closest === 'function'
    ? closest.call(target, '.digital_clock')
    : null;
}

const nextFlipToken = (card: DigitalNode): string =>
  (card.getAttribute ? card.getAttribute('data-flip') : null) === 'a'
    ? 'b'
    : 'a';

function applyDigitFlip(
  card: DigitalNode,
  val: DigitalNode,
  digit: string
): void {
  if (val.textContent === digit) return;
  card.setAttribute('data-flip', nextFlipToken(card));
  val.replaceChildren(digit);
}

function flipDigitCard(segNode: DigitalNode, idx: number, digit: string): void {
  const card = queryNode(segNode, `[data-digit="${idx}"]`);
  if (!card) return;
  const val = queryNode(card, '.digital_clock_flap_value');
  if (val) applyDigitFlip(card, val, digit);
}

function patchSegment(
  grp: DigitalNode,
  seg: DigitalClockSegment,
  spec: { readonly text: string; readonly selected: boolean }
): void {
  const segNode = queryNode(grp, `[data-segment="${seg}"]`);
  if (!segNode) return;
  segNode.setAttribute('data-selected', String(spec.selected));
  const padded = spec.text.padStart(2, '0');
  flipDigitCard(segNode, 0, padded.charAt(0));
  flipDigitCard(segNode, 1, padded.charAt(1));
}

const setActive = (wrap: DigitalNode, sel: string, act: string): void => {
  queryNode(wrap, sel)?.setAttribute('data-active', act);
};

function patchMeridiem(
  grp: DigitalNode,
  v: ReturnType<typeof digitalClockState.buildGroupView>
): void {
  const wrap = queryNode(grp, '.digital_clock_ampm');
  if (!wrap) return;
  wrap.setAttribute('data-meridiem', v.suffixText);
  const act = String(v.isPm);
  setActive(wrap, '[data-preset="ampm-dial"]', act);
  setActive(wrap, '[data-preset="ampm-orb"]', act);
}

function patchGroup(
  host: DigitalHost,
  state: DigitalClockResolved,
  ep: ClockEndpoint
): void {
  const grp = queryNode(host, `[data-endpoint-group="${ep}"]`);
  if (!grp) return;
  const v = digitalClockState.buildGroupView(state, ep);
  grp.setAttribute('data-active-group', String(v.isActive));
  patchSegment(grp, 'hours', { text: v.hoursText, selected: v.hoursSelected });
  patchSegment(grp, 'minutes', {
    text: v.minutesText,
    selected: v.minutesSelected,
  });
  patchMeridiem(grp, v);
}

function patchSpan(host: DigitalHost, next: DigitalClockResolved): void {
  const span = queryNode(host, '[data-testid="digital-clock-span"]');
  if (!span) return;
  const mins = analogClockMath.computeDurationMinutes(next.start, next.end);
  span.replaceChildren(analogClockMath.formatDuration(mins));
}

function syncDom(host: DigitalHost | null, next: DigitalClockResolved): void {
  if (!host) return;
  HOST_STATE.set(host, next);
  host.setAttribute('data-segment', next.activeSegment);
  host.setAttribute('data-endpoint', next.activeEndpoint);
  patchGroup(host, next, 'start');
  if (next.isPeriod) patchGroup(host, next, 'end');
  patchSpan(host, next);
}

function bindHost(host: DigitalHost | null, state: DigitalClockResolved): void {
  if (host) HOST_STATE.set(host, state);
}

function resolveLive(
  target: EventTarget | null | undefined,
  fallback: DigitalClockResolved
) {
  const host = findHost(target);
  const live = host ? HOST_STATE.get(host) : undefined;
  return { host, state: live ?? fallback };
}

function stepFromTarget(
  target: EventTarget | null | undefined,
  ctx: {
    readonly state: DigitalClockResolved;
    readonly dir: 1 | -1;
    readonly onChange?: DigitalClockProps['onChange'];
  }
): void {
  const live = resolveLive(target, ctx.state);
  const next = digitalClockState.adjustTime(live.state, ctx.dir);
  syncDom(live.host, next);
  digitalClockState.emitChange(next, ctx.onChange);
}

function selectSegment(
  target: EventTarget | null | undefined,
  ctx: {
    readonly state: DigitalClockResolved;
    readonly segment: DigitalClockSegment;
    readonly endpoint: ClockEndpoint;
    readonly onSegmentChange?: DigitalClockProps['onSegmentChange'];
  }
): void {
  const live = resolveLive(target, ctx.state);
  const next: DigitalClockResolved = {
    ...live.state,
    activeSegment: ctx.segment,
    activeEndpoint: ctx.endpoint,
  };
  syncDom(live.host, next);
  ctx.onSegmentChange?.(ctx.segment, ctx.endpoint);
}

function computeEdit(key: string, state: DigitalClockResolved) {
  const dir = STEP_KEYS[key];
  if (dir) return digitalClockState.adjustTime(state, dir);
  if (/^[0-9]$/.test(key))
    return digitalClockState.applyDigit(state, Number(key));
  return null;
}

function applyNav(
  event: DigitalKeyEvent,
  ctx: {
    readonly host: DigitalHost | null;
    readonly state: DigitalClockResolved;
    readonly onSegmentChange?: DigitalClockProps['onSegmentChange'];
  }
): boolean {
  const nav = NAV_KEYS[event.key];
  if (!nav) return false;
  event.preventDefault();
  syncDom(ctx.host, { ...ctx.state, activeSegment: nav });
  ctx.onSegmentChange?.(nav, ctx.state.activeEndpoint);
  return true;
}

function applyEditEvent(
  event: DigitalKeyEvent,
  ctx: {
    readonly host: DigitalHost | null;
    readonly state: DigitalClockResolved;
    readonly onChange?: DigitalClockProps['onChange'];
  }
): void {
  const next = computeEdit(event.key, ctx.state);
  if (!next) return;
  event.preventDefault();
  syncDom(ctx.host, next);
  digitalClockState.emitChange(next, ctx.onChange);
}

function handleKeyDown(
  event: DigitalKeyEvent,
  fallback: DigitalClockResolved,
  props: Pick<DigitalClockProps, 'onChange' | 'onSegmentChange'>
): void {
  const { host, state } = resolveLive(event.currentTarget, fallback);
  if (state.isReadonly) return;
  if (
    applyNav(event, { host, state, onSegmentChange: props.onSegmentChange })
  ) {
    return;
  }
  applyEditEvent(event, { host, state, onChange: props.onChange });
}

const makeStepClick =
  (
    state: DigitalClockResolved,
    dir: 1 | -1,
    onChange?: DigitalClockProps['onChange']
  ) =>
  (e?: { readonly currentTarget?: EventTarget | null }) =>
    stepFromTarget(e?.currentTarget, { state, dir, onChange });

const makeSelect =
  (
    state: DigitalClockResolved,
    spec: {
      readonly segment: DigitalClockSegment;
      readonly endpoint: ClockEndpoint;
    },
    onSegmentChange?: DigitalClockProps['onSegmentChange']
  ) =>
  (t?: EventTarget | null) =>
    selectSegment(t, { state, ...spec, onSegmentChange });

const makeMeridiemToggle =
  (
    state: DigitalClockResolved,
    endpoint: ClockEndpoint,
    onChange?: DigitalClockProps['onChange']
  ) =>
  (e?: { readonly currentTarget?: EventTarget | null }) => {
    const live = resolveLive(e?.currentTarget, state);
    if (live.state.isReadonly) return;
    const next = digitalClockState.toggleMeridiem(live.state, endpoint);
    syncDom(live.host, next);
    digitalClockState.emitChange(next, onChange);
  };

export { digitalClockState };
export const digitalClockDom = {
  bindHost,
  stepFromTarget,
  selectSegment,
  makeStepClick,
  makeSelect,
  makeMeridiemToggle,
  handleKeyDown,
};
