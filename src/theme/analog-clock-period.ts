const CX = 120;
const CY = 120;
const WAVE_R = 108;

export type PeriodHandlePos = {
  readonly deg: number;
  readonly r: number;
  readonly shiftDeg: number;
};

type ClockNode = {
  readonly setAttribute: (name: string, value: string) => void;
};
type QueryHost = {
  readonly querySelector?: (sel: string) => ClockNode | null;
};

const shortestGap = (a: number, b: number): number => {
  const d = ((b - a + 540) % 360) - 180;
  return Math.abs(d);
};

const EP_SPEC = {
  start: { sign: -1, rBoost: 1 },
  end: { sign: 1, rBoost: 4 },
} as const;

const periodHandlePos = (
  ep: 'start' | 'end',
  sD: number,
  eD: number
): PeriodHandlePos => {
  const sep = Math.max(0, (22 - shortestGap(sD, eD)) / 22);
  const { sign, rBoost } = EP_SPEC[ep];
  const shiftDeg = sign * 11 * sep + 0;
  return {
    deg: (ep === 'start' ? sD : eD) + shiftDeg,
    r: WAVE_R + rBoost * sep,
    shiftDeg,
  };
};

const periodMarkerSvg = (
  ep: 'start' | 'end',
  degs: readonly [number, number],
  sel: boolean
): string => {
  const pos = periodHandlePos(ep, degs[0], degs[1]);
  const cy = CY - pos.r;
  const gR = ep === 'start' ? 2.4 : 3.2;
  return `<g class="analog_clock_period_handle_${ep}" data-period-handle="${ep}" data-selected="${String(sel)}" style="transform:rotate(${pos.deg}deg)"><circle class="analog_clock_marker_${ep}" cx="${CX}" cy="${cy}" r="7.5" /><circle class="analog_clock_marker_glyph_${ep}" cx="${CX}" cy="${cy}" r="${gR}" /></g>`;
};

const setAttr = (h: QueryHost, sel: string, kv: readonly [string, string]) =>
  h.querySelector?.(sel)?.setAttribute(kv[0], kv[1]);

const patchPeriodHandles = (
  h: QueryHost,
  degs: readonly [number, number],
  ctx: {
    readonly angles: Readonly<Record<'start' | 'end', number>>;
    readonly selected: string;
  }
): void => {
  (['start', 'end'] as const).forEach((ep) => {
    const pos = periodHandlePos(ep, degs[0], degs[1]);
    const cy = String(CY - pos.r);
    const sel = `.analog_clock_period_handle_${ep}`;
    setAttr(h, sel, [
      'style',
      `transform:rotate(${ctx.angles[ep] + pos.shiftDeg}deg)`,
    ]);
    setAttr(h, sel, ['data-selected', String(ctx.selected === `period-${ep}`)]);
    setAttr(h, `.analog_clock_marker_${ep}`, ['cy', cy]);
    setAttr(h, `.analog_clock_marker_glyph_${ep}`, ['cy', cy]);
  });
};

export const analogClockPeriod = {
  periodHandlePos,
  periodMarkerSvg,
  patchPeriodHandles,
};
