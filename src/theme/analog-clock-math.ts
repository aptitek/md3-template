export type ClockTime = {
  readonly hours: number;
  readonly minutes: number;
};

type ClockMode = 'single' | 'period' | 'readonly';
export type ClockFormat = '12h' | '24h';
type ClockEndpoint = 'start' | 'end';
type ClockHand = 'hour' | 'minute';
type ClockReadoutMode = 'time' | 'duration' | 'none';

type AnalogClockRenderState = {
  readonly mode: ClockMode;
  readonly format: ClockFormat;
  readonly start: ClockTime;
  readonly end: ClockTime;
  readonly activeEndpoint: ClockEndpoint;
  readonly minuteStep: number;
  readonly hasPeriod: boolean;
  readonly readoutMode: ClockReadoutMode;
};

export type AnalogClockProps = {
  readonly id?: string;
  readonly mode?: ClockMode;
  readonly format?: ClockFormat;
  readonly value?: ClockTime;
  readonly endValue?: ClockTime;
  readonly activeEndpoint?: ClockEndpoint;
  readonly minuteStep?: number;
  readonly showReadout?: boolean;
  readonly readoutMode?: ClockReadoutMode;
  readonly size?: number;
  readonly ariaLabel?: string;
  readonly locale?: string;
  readonly className?: string;
  readonly dataTestId?: string;
  readonly onChange?: (value: ClockTime, endValue?: ClockTime) => void;
};

const CX = 120;
const CY = 120;
const WAVE_R = 78;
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
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

const timeToAngles = (time: ClockTime) => {
  const clean = normalizeTime(time);
  return {
    hourDeg: ((clean.hours % 12) + clean.minutes / 60) * 30,
    minuteDeg: clean.minutes * 6,
  };
};
const polarPoint = (deg: number, radius: number) => {
  const rad = ((deg - 90) * Math.PI) / 180;
  return {
    x: round2(CX + radius * Math.cos(rad)),
    y: round2(CY + radius * Math.sin(rad)),
  };
};

function buildCookiePath(): string {
  const cmds = Array.from({ length: 144 }, (_, i) => {
    const theta = (i / 144) * Math.PI * 2;
    const r = 104 + 5.6 * Math.cos(12 * theta);
    const x = round2(CX + r * Math.cos(theta - Math.PI / 2));
    const y = round2(CY + r * Math.sin(theta - Math.PI / 2));
    return `${i === 0 ? 'M' : 'L'} ${x} ${y}`;
  });
  return `${cmds.join(' ')} Z`;
}

const computeArcSpanDeg = (startDeg: number, endDeg: number): number =>
  wrapMod(endDeg - startDeg, 360) || 360;

function buildWavyArcPath(startDeg: number, endDeg: number): string {
  const span = computeArcSpanDeg(startDeg, endDeg);
  const steps = Math.max(24, Math.ceil((span / 360) * 144));
  const cmds = Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    const deg = startDeg + span * t;
    const wave = Math.sin(t * (span / 360) * 48 * Math.PI) * 3.1;
    const pt = polarPoint(deg, WAVE_R + wave);
    return `${i === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`;
  });
  return cmds.join(' ');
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

function buildFullWavyRingPath(): string {
  const cmds = Array.from({ length: 180 }, (_, i) => {
    const deg = i * 2;
    const wave = Math.sin((deg / 360) * 18 * Math.PI * 2) * 3.2;
    const pt = polarPoint(deg, WAVE_R + wave);
    return `${i === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`;
  });
  return `${cmds.join(' ')} Z`;
}

function shortestAngle(prevDeg: number, targetDeg: number): number {
  const delta = wrapMod(targetDeg - prevDeg + 180, 360) - 180;
  return round2(prevDeg + delta);
}

function applyHourFromAngle(deg: number, cur: ClockTime): ClockTime {
  const hour12 = Math.round(deg / 30) % 12;
  return normalizeTime({
    hours: cur.hours >= 12 ? hour12 + 12 : hour12,
    minutes: cur.minutes,
  });
}

function resolveRolloverDelta(prevMin: number, nextMin: number): number {
  const diff = nextMin - prevMin;
  if (diff < -30) return 1;
  if (diff > 30) return -1;
  return 0;
}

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
const resolveReadoutMode = (p: AnalogClockProps): ClockReadoutMode =>
  p.showReadout === false ? 'none' : (p.readoutMode ?? 'time');

function formatDurationReadout(state: AnalogClockRenderState): string {
  const mins = state.hasPeriod
    ? computeDurationMinutes(state.start, state.end)
    : toTotalMinutes(state.start);
  return formatDuration(mins);
}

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
const isPeriod = (m: ClockMode, end?: ClockTime): boolean =>
  m === 'period' || Boolean(end);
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

const buildTicksSvg = (): string =>
  Array.from({ length: 12 }, (_, idx) => {
    const isMajor = idx % 3 === 0;
    const o = polarPoint(idx * 30, 97);
    const n = polarPoint(idx * 30, isMajor ? 89 : 92);
    return `<line class="${isMajor ? 'analog_clock_tick_major' : 'analog_clock_tick'}" x1="${n.x}" y1="${n.y}" x2="${o.x}" y2="${o.y}" />`;
  }).join('');

const FULL_WAVY_RING = buildFullWavyRingPath();

function buildPeriodSvg(s: AnalogClockRenderState, clipId = 'ac-clip'): string {
  if (!s.hasPeriod) return '';
  const sDeg = timeToAngles(s.start).hourDeg;
  const eDeg = timeToAngles(s.end).hourDeg;
  const clipD = buildPeriodSectorPath(sDeg, eDeg, WAVE_R + 10);
  const sAct = String(s.activeEndpoint === 'start');
  const eAct = String(s.activeEndpoint === 'end');
  return `<defs><clipPath id="${clipId}"><path class="analog_clock_wave_clip" d="${clipD}" /></clipPath></defs><path class="analog_clock_sector" d="${buildPeriodSectorPath(sDeg, eDeg)}" /><g clip-path="url(#${clipId})"><path class="analog_clock_wave" d="${FULL_WAVY_RING}" /></g><g class="analog_clock_period_handle_start" data-period-handle="start" data-active="${sAct}" style="transform:rotate(${sDeg}deg)"><circle class="analog_clock_marker_start" cx="${CX}" cy="${CY - WAVE_R}" r="8" /></g><g class="analog_clock_period_handle_end" data-period-handle="end" data-active="${eAct}" style="transform:rotate(${eDeg}deg)"><circle class="analog_clock_marker_end" cx="${CX}" cy="${CY - WAVE_R}" r="8" /></g>`;
}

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

function buildPuckSvg(deg: number, kind: ClockHand, label: string): string {
  const isH = kind === 'hour';
  const y = CY - (isH ? 57 : 92);
  return `<g class="analog_clock_handle_group_${kind}" style="transform:rotate(${deg}deg)"><g transform="translate(${CX},${y})"><g class="analog_clock_handle_upright_${kind}" style="transform:rotate(${-deg}deg)"><circle class="analog_clock_handle_${kind}" cx="0" cy="0" r="${isH ? 21 : 14}" /><text class="analog_clock_handle_text_${kind}" x="0" y="0" text-anchor="middle" dominant-baseline="central">${label}</text></g></g></g>`;
}

export const analogClockMath = {
  CX,
  CY,
  WAVE_R,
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
