export type ClockTime = Record<'hours' | 'minutes', number>;
type ClockMode = 'single' | 'period' | 'readonly';
export type ClockFormat = '12h' | '24h';
type ClockEndpoint = 'start' | 'end';
type ClockHand = 'hour' | 'minute';
type ClockReadoutMode = 'time' | 'duration' | 'none';
type AnalogClockRenderState = {
  readonly mode: ClockMode;
  readonly format: ClockFormat;
  readonly activeEndpoint: ClockEndpoint;
  readonly readoutMode: ClockReadoutMode;
  readonly minuteStep: number;
  readonly hasPeriod: boolean;
} & Record<'start' | 'end', ClockTime>;
export type AnalogClockProps = Partial<
  Record<'id' | 'ariaLabel' | 'locale' | 'className' | 'dataTestId', string>
> & {
  readonly mode?: ClockMode;
  readonly format?: ClockFormat;
  readonly value?: ClockTime;
  readonly endValue?: ClockTime;
  readonly activeEndpoint?: ClockEndpoint;
  readonly minuteStep?: number;
  readonly showReadout?: boolean;
  readonly readoutMode?: ClockReadoutMode;
  readonly size?: number;
  readonly onChange?: (value: ClockTime, endValue?: ClockTime) => void;
};

const CX = 120;
const CY = 120;
const R_HOUR = 50;
const WAVE_R = 78;
const R_MINUTE = 97;
const DEFAULT_START: ClockTime = { hours: 10, minutes: 10 };
const DEFAULT_END: ClockTime = { hours: 13, minutes: 45 };

const round2 = (v: number): number => Math.round(v * 100) / 100;
const wrapMod = (v: number, mod: number): number => ((v % mod) + mod) % mod;

const normalizeTime = (t: ClockTime): ClockTime => ({
  hours: wrapMod(Math.round(t.hours), 24),
  minutes: wrapMod(Math.round(t.minutes), 60),
});
const toTotalMinutes = (time: ClockTime): number => {
  const clean = normalizeTime(time);
  return clean.hours * 60 + clean.minutes;
};
const pointToAngleDeg = (dx: number, dy: number): number =>
  wrapMod((Math.atan2(dy, dx) * 180) / Math.PI + 90, 360);
const format12Clock = (clean: ClockTime, mm: string): string =>
  `${clean.hours % 12 || 12}:${mm} ${clean.hours < 12 ? 'AM' : 'PM'}`;
const formatClockTime = (time: ClockTime, format: ClockFormat): string => {
  const clean = normalizeTime(time);
  const mm = String(clean.minutes).padStart(2, '0');
  if (format === '24h') return `${String(clean.hours).padStart(2, '0')}:${mm}`;
  return format12Clock(clean, mm);
};
const computeDurationMinutes = (start: ClockTime, end: ClockTime): number =>
  wrapMod(toTotalMinutes(end) - toTotalMinutes(start), 1440) || 1440;

function formatDuration(totalMinutes: number): string {
  const clamped = Math.max(0, Math.round(totalMinutes));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return h === 0 ? `${m}m` : m === 0 ? `${h}h` : `${h}h ${m}m`;
}

const timeToAngles = (time: ClockTime) => {
  const c = normalizeTime(time);
  return {
    hourDeg: ((c.hours % 12) + c.minutes / 60) * 30,
    minuteDeg: c.minutes * 6,
  };
};
const polarPoint = (deg: number, radius: number) => {
  const rad = ((deg - 90) * Math.PI) / 180;
  return {
    x: round2(CX + radius * Math.cos(rad)),
    y: round2(CY + radius * Math.sin(rad)),
  };
};

const buildCookiePath = (): string =>
  `${Array.from({ length: 144 }, (_, i) => {
    const theta = (i / 144) * Math.PI * 2;
    const r = 104 + 5.6 * Math.cos(12 * theta);
    return `${i === 0 ? 'M' : 'L'} ${round2(CX + r * Math.cos(theta - Math.PI / 2))} ${round2(CY + r * Math.sin(theta - Math.PI / 2))}`;
  }).join(' ')} Z`;

const computeArcSpanDeg = (startDeg: number, endDeg: number): number =>
  wrapMod(endDeg - startDeg, 360) || 360;

function buildWavyArcPath(startDeg: number, endDeg: number): string {
  const span = computeArcSpanDeg(startDeg, endDeg);
  const steps = Math.max(24, Math.ceil((span / 360) * 144));
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    const pt = polarPoint(
      startDeg + span * t,
      WAVE_R + Math.sin(t * (span / 360) * 48 * Math.PI) * 3.1
    );
    return `${i === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`;
  }).join(' ');
}

function buildSectorAt(startDeg: number, endDeg: number, r: number): string {
  const span = computeArcSpanDeg(startDeg, endDeg);
  if (span >= 359.999) {
    return `M${CX} ${CY - r} A${r} ${r} 0 1 1 ${CX} ${CY + r} A${r} ${r} 0 1 1 ${CX} ${CY - r} Z`;
  }
  const start = polarPoint(startDeg, r);
  const end = polarPoint(startDeg + span, r);
  return `M${CX} ${CY} L${start.x} ${start.y} A${r} ${r} 0 ${span > 180 ? 1 : 0} 1 ${end.x} ${end.y} Z`;
}

const buildPeriodSectorPath = (
  startDeg: number,
  endDeg: number,
  radius?: number
): string => buildSectorAt(startDeg, endDeg, radius ?? WAVE_R);

const buildFullWavyRingPath = (): string =>
  `${Array.from({ length: 180 }, (_, i) => {
    const pt = polarPoint(
      i * 2,
      WAVE_R + Math.sin(((i * 2) / 360) * 18 * Math.PI * 2) * 3.2
    );
    return `${i === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`;
  }).join(' ')} Z`;

const shortestAngle = (prevDeg: number, targetDeg: number): number =>
  round2(prevDeg + (wrapMod(targetDeg - prevDeg + 180, 360) - 180));

const applyHourFromAngle = (deg: number, cur: ClockTime): ClockTime =>
  normalizeTime({
    hours: (cur.hours >= 12 ? 12 : 0) + (Math.round(deg / 30) % 12),
    minutes: cur.minutes,
  });

const resolveRolloverDelta = (prev: number, next: number): number =>
  next - prev < -30 ? 1 : next - prev > 30 ? -1 : 0;

function applyMinuteFromAngle(
  deg: number,
  cur: ClockTime,
  minuteStep: number
): ClockTime {
  const step = Math.max(1, Math.min(30, Math.round(minuteStep)));
  const snapped = wrapMod(Math.round(Math.round(deg / 6) / step) * step, 60);
  const delta = resolveRolloverDelta(cur.minutes, snapped);
  return normalizeTime({ hours: cur.hours + delta, minutes: snapped });
}

const stepTime = (time: ClockTime, deltaMinutes: number): ClockTime => {
  const total = wrapMod(toTotalMinutes(time) + deltaMinutes, 1440);
  return { hours: Math.floor(total / 60), minutes: total % 60 };
};
const isPeriod = (m: ClockMode, end?: ClockTime): boolean =>
  m === 'period' || Boolean(end);
const resolveReadoutMode = (p: AnalogClockProps): ClockReadoutMode =>
  p.showReadout === false ? 'none' : (p.readoutMode ?? 'time');

const formatDurationReadout = (s: AnalogClockRenderState): string =>
  formatDuration(
    s.hasPeriod
      ? computeDurationMinutes(s.start, s.end)
      : toTotalMinutes(s.start)
  );

function formatReadout(state: AnalogClockRenderState): string {
  if (state.readoutMode === 'duration') return formatDurationReadout(state);
  const sLabel = formatClockTime(state.start, state.format);
  if (!state.hasPeriod) return sLabel;
  const eLabel = formatClockTime(state.end, state.format);
  return `${sLabel} – ${eLabel} · ${formatDuration(computeDurationMinutes(state.start, state.end))}`;
}

const resolveStartEnd = (p: AnalogClockProps) => ({
  start: normalizeTime(p.value ?? DEFAULT_START),
  end: normalizeTime(p.endValue ?? DEFAULT_END),
});
const resolveModeFmt = (p: AnalogClockProps) => {
  const mode = p.mode ?? 'single';
  return {
    mode,
    format: p.format ?? '24h',
    hasPeriod: isPeriod(mode, p.endValue),
  };
};
const resolveClockState = (p: AnalogClockProps): AnalogClockRenderState => ({
  ...resolveModeFmt(p),
  ...resolveStartEnd(p),
  activeEndpoint: p.activeEndpoint ?? 'start',
  minuteStep: p.minuteStep ?? 5,
  readoutMode: resolveReadoutMode(p),
});

function buildTicksSvg(): string {
  return Array.from({ length: 12 }, (_, i) => {
    const m = i % 3 === 0;
    const o = polarPoint(i * 30, 105);
    const n = polarPoint(i * 30, m ? 99 : 101);
    return `<line class="${m ? 'analog_clock_tick_major' : 'analog_clock_tick'}" x1="${n.x}" y1="${n.y}" x2="${o.x}" y2="${o.y}" />`;
  }).join('');
}

const FULL_WAVY_RING = buildFullWavyRingPath();

const periodMarkerSvg = (ep: 'start' | 'end', deg: number, sel: boolean) =>
  `<g class="analog_clock_period_handle_${ep}" data-period-handle="${ep}" data-selected="${String(sel)}" style="transform:rotate(${deg}deg)"><circle class="analog_clock_marker_${ep}" cx="${CX}" cy="${CY - WAVE_R}" r="7" /></g>`;

const periodMarkup = (
  s: AnalogClockRenderState,
  clipId = 'ac-clip',
  sel = 'hour'
) => {
  const sD = timeToAngles(s.start).hourDeg;
  const eD = timeToAngles(s.end).hourDeg;
  return `<defs><clipPath id="${clipId}"><path class="analog_clock_wave_clip" d="${buildPeriodSectorPath(sD, eD, WAVE_R + 10)}" /></clipPath></defs><path class="analog_clock_sector" d="${buildPeriodSectorPath(sD, eD)}" /><g clip-path="url(#${clipId})"><path class="analog_clock_wave" d="${FULL_WAVY_RING}" /></g>${periodMarkerSvg('start', sD, sel === 'period-start')}${periodMarkerSvg('end', eD, sel === 'period-end')}`;
};

const buildPeriodSvg = (
  s: AnalogClockRenderState,
  clipId?: string,
  selected?: string
): string => (s.hasPeriod ? periodMarkup(s, clipId, selected) : '');

const formatHourVal = (hours: number, fmt: ClockFormat): string =>
  fmt === '12h' ? String(hours % 12 || 12) : String(hours).padStart(2, '0');

const formatHandleLabel = (
  time: ClockTime,
  kind: ClockHand,
  fmt: ClockFormat
): string =>
  kind === 'minute'
    ? String(time.minutes).padStart(2, '0')
    : formatHourVal(time.hours, fmt);

const puckSpec = (
  spec: string | { readonly label: string; readonly selected?: boolean }
) =>
  typeof spec === 'string'
    ? { text: spec, sel: false }
    : { text: spec.label, sel: Boolean(spec.selected) };

function buildPuckSvg(
  deg: number,
  kind: ClockHand,
  spec: string | { readonly label: string; readonly selected?: boolean }
): string {
  const isH = kind === 'hour';
  const { text, sel } = puckSpec(spec);
  return `<g class="analog_clock_handle_group_${kind}" data-handle="${kind}" data-selected="${String(sel)}" style="transform:rotate(${deg}deg)"><g transform="translate(${CX},${CY - (isH ? R_HOUR : R_MINUTE)})"><g class="analog_clock_handle_upright_${kind}" style="transform:rotate(${-deg}deg)"><circle class="analog_clock_handle_${kind}" cx="0" cy="0" r="${isH ? 19 : 12}" /><text class="analog_clock_handle_text_${kind}" x="0" y="0" text-anchor="middle" dominant-baseline="central">${text}</text></g></g></g>`;
}

export const analogClockMath = {
  CX,
  CY,
  R_HOUR,
  WAVE_R,
  R_MINUTE,
  normalizeTime,
  resolveClockState,
  formatClockTime,
  computeDurationMinutes,
  formatDuration,
  formatReadout,
  timeToAngles,
  polarPoint,
  shortestAngle,
  buildCookiePath,
  buildWavyArcPath,
  buildPeriodSectorPath,
  buildTicksSvg,
  buildPeriodSvg,
  buildPuckSvg,
  formatHandleLabel,
  pointToAngleDeg,
  applyHourFromAngle,
  applyMinuteFromAngle,
  stepTime,
};
