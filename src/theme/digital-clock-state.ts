import {
  analogClockMath,
  type AnalogClockProps,
  type ClockFormat,
  type ClockTime,
} from './analog-clock-math';

type ClockEndpoint = NonNullable<AnalogClockProps['activeEndpoint']>;

type DigitalClockMode = 'time' | 'duration' | 'period' | 'readonly';
type DigitalClockSegment = 'hours' | 'minutes';

export type DigitalClockProps = {
  readonly id?: string;
  readonly mode?: DigitalClockMode;
  readonly format?: ClockFormat;
  readonly value?: ClockTime;
  readonly endValue?: ClockTime;
  readonly activeEndpoint?: ClockEndpoint;
  readonly activeSegment?: DigitalClockSegment;
  readonly minuteStep?: number;
  readonly ariaLabel?: string;
  readonly locale?: string;
  readonly className?: string;
  readonly dataTestId?: string;
  readonly onChange?: (value: ClockTime, endValue?: ClockTime) => void;
  readonly onSegmentChange?: (
    segment: DigitalClockSegment,
    endpoint?: ClockEndpoint
  ) => void;
};

type DigitalClockResolved = {
  readonly mode: DigitalClockMode;
  readonly format: ClockFormat;
  readonly start: ClockTime;
  readonly end: ClockTime;
  readonly activeEndpoint: ClockEndpoint;
  readonly activeSegment: DigitalClockSegment;
  readonly minuteStep: number;
  readonly isReadonly: boolean;
  readonly isPeriod: boolean;
};

const DEFAULT_TIME: ClockTime = { hours: 10, minutes: 15 };
const DEFAULT_DURATION: ClockTime = { hours: 1, minutes: 30 };
const DEFAULT_END: ClockTime = { hours: 12, minutes: 30 };

const STEP_META = {
  inc: {
    key: 'digitalClockIncrement' as const,
    testId: 'digital-clock-plus',
    icon: 'add',
  },
  dec: {
    key: 'digitalClockDecrement' as const,
    testId: 'digital-clock-minus',
    icon: 'remove',
  },
};

function padTwo(value: number): string {
  return String(value).padStart(2, '0');
}

function resolveMinuteStep(mode: DigitalClockMode, step?: number): number {
  if (step !== undefined) return Math.max(1, Math.min(30, Math.round(step)));
  return mode === 'duration' ? 15 : 1;
}

function resolveStart(mode: DigitalClockMode, value?: ClockTime): ClockTime {
  if (value) return analogClockMath.normalizeTime(value);
  return mode === 'duration' ? DEFAULT_DURATION : DEFAULT_TIME;
}

function resolveBase(props: DigitalClockProps) {
  return {
    format: props.format ?? '24h',
    activeEndpoint: props.activeEndpoint ?? 'start',
  };
}

function resolveFlags(props: DigitalClockProps, mode: DigitalClockMode) {
  return {
    activeSegment: props.activeSegment ?? 'minutes',
    isReadonly: mode === 'readonly',
    isPeriod: mode === 'period' || Boolean(props.endValue),
  };
}

function resolveState(props: DigitalClockProps): DigitalClockResolved {
  const mode = props.mode ?? 'time';
  return {
    mode,
    ...resolveBase(props),
    ...resolveFlags(props, mode),
    start: resolveStart(mode, props.value),
    end: analogClockMath.normalizeTime(props.endValue ?? DEFAULT_END),
    minuteStep: resolveMinuteStep(mode, props.minuteStep),
  };
}

function isEndTarget(s: DigitalClockResolved): boolean {
  return s.mode === 'period' && s.activeEndpoint === 'end';
}

function activeTime(s: DigitalClockResolved): ClockTime {
  return isEndTarget(s) ? s.end : s.start;
}

function withActive(
  s: DigitalClockResolved,
  next: ClockTime
): DigitalClockResolved {
  return isEndTarget(s) ? { ...s, end: next } : { ...s, start: next };
}

function stepEndpoint(
  time: ClockTime,
  delta: number,
  isDur: boolean
): ClockTime {
  if (!isDur) return analogClockMath.stepTime(time, delta);
  const total = time.hours * 60 + time.minutes + delta;
  const clamped = Math.max(0, Math.min(1425, Math.round(total)));
  return { hours: Math.floor(clamped / 60), minutes: clamped % 60 };
}

function adjustTime(
  s: DigitalClockResolved,
  dir: 1 | -1
): DigitalClockResolved {
  const step = s.activeSegment === 'hours' ? 60 : s.minuteStep;
  return withActive(
    s,
    stepEndpoint(activeTime(s), dir * step, s.mode === 'duration')
  );
}

function shiftDigit(value: number, digit: number, limit: number): number {
  const candidate = (value % 10) * 10 + digit;
  return candidate < limit ? candidate : digit;
}

function applyDigit(
  s: DigitalClockResolved,
  digit: number
): DigitalClockResolved {
  const cur = activeTime(s);
  const next =
    s.activeSegment === 'hours'
      ? { hours: shiftDigit(cur.hours, digit, 24), minutes: cur.minutes }
      : { hours: cur.hours, minutes: shiftDigit(cur.minutes, digit, 60) };
  return withActive(s, analogClockMath.normalizeTime(next));
}

function format12Hour(clean: ClockTime) {
  const mod = clean.hours % 12;
  return {
    hoursText: padTwo(mod === 0 ? 12 : mod),
    minutesText: padTwo(clean.minutes),
    suffixText: clean.hours < 12 ? 'AM' : 'PM',
    isPm: clean.hours >= 12,
  };
}

function formatParts(
  time: ClockTime,
  mode: DigitalClockMode,
  format: ClockFormat
) {
  const clean = analogClockMath.normalizeTime(time);
  if (mode === 'duration' || format === '24h') {
    return {
      hoursText: padTwo(clean.hours),
      minutesText: padTwo(clean.minutes),
      suffixText: '',
      isPm: false,
    };
  }
  return format12Hour(clean);
}

function isSegActive(
  s: DigitalClockResolved,
  ep: ClockEndpoint,
  seg: DigitalClockSegment
): boolean {
  return !s.isReadonly && s.activeEndpoint === ep && s.activeSegment === seg;
}

const isGroupActive = (s: DigitalClockResolved, ep: ClockEndpoint): boolean =>
  !s.isReadonly && s.activeEndpoint === ep;

function buildGroupView(s: DigitalClockResolved, ep: ClockEndpoint) {
  const time = ep === 'end' ? s.end : s.start;
  const parts = formatParts(time, s.mode, s.format);
  return {
    isActive: isGroupActive(s, ep),
    sep: s.mode === 'duration' ? 'h' : ':',
    hoursSelected: isSegActive(s, ep, 'hours'),
    minutesSelected: isSegActive(s, ep, 'minutes'),
    hoursSpec: {
      text: parts.hoursText,
      segment: 'hours' as const,
      endpoint: ep,
      selected: isSegActive(s, ep, 'hours'),
    },
    minutesSpec: {
      text: parts.minutesText,
      segment: 'minutes' as const,
      endpoint: ep,
      selected: isSegActive(s, ep, 'minutes'),
    },
    ...parts,
  };
}

function toggleMeridiem(
  s: DigitalClockResolved,
  ep: ClockEndpoint
): DigitalClockResolved {
  const cur = ep === 'end' ? s.end : s.start;
  const next = { hours: (cur.hours + 12) % 24, minutes: cur.minutes };
  return ep === 'end' ? { ...s, end: next } : { ...s, start: next };
}

function emitChange(
  s: DigitalClockResolved,
  onChange?: DigitalClockProps['onChange']
): void {
  onChange?.(s.start, s.isPeriod ? s.end : undefined);
}

function getStepMeta(dir: 1 | -1) {
  return dir === 1 ? STEP_META.inc : STEP_META.dec;
}

function activeMinutes(s: DigitalClockResolved): number {
  const cur = activeTime(s);
  return cur.hours * 60 + cur.minutes;
}

export const digitalClockState = {
  resolveState,
  adjustTime,
  applyDigit,
  formatParts,
  buildGroupView,
  toggleMeridiem,
  getStepMeta,
  activeMinutes,
  emitChange,
};
