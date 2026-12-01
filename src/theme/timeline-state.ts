import type { ReactNode } from 'react';
import { domUtils } from './dom-utils';

type TimelineOrientation = 'vertical' | 'horizontal';
type TimelineScrollMode = 'free' | 'step';
type TimelineLabelPlacement = 'on-node' | 'between';
type TimelineNodeTone =
  'primary' | 'secondary' | 'tertiary' | 'info' | 'warning' | 'error';

export type TimelineEntry = {
  readonly id: string;
  readonly label?: string;
  readonly endLabel?: string;
  readonly tone?: TimelineNodeTone;
  readonly icon?: string;
  readonly children?: ReactNode | readonly ReactNode[];
};

export type TimelineProps = {
  readonly id?: string;
  readonly entries: readonly TimelineEntry[];
  readonly orientation?: TimelineOrientation;
  readonly scrollMode?: TimelineScrollMode;
  readonly labelPlacement?: TimelineLabelPlacement;
  readonly initialIndex?: number;
  readonly locale?: string;
  readonly ariaLabel?: string;
  readonly className?: string;
  readonly dataTestId?: string;
  readonly onActiveChange?: (index: number, entry: TimelineEntry) => void;
};

const clampIndex = (index: number, count: number): number =>
  count <= 0 ? 0 : domUtils.clamp(Math.floor(index), 0, count - 1);

const toChildren = (c: TimelineEntry['children']): readonly ReactNode[] => {
  if (c == null) return [];
  return Array.isArray(c) ? c : [c];
};

const { prop, num, call } = domUtils;

const centerX = (el: unknown): number => {
  const r = call(el, 'getBoundingClientRect');
  return num(r, 'left') + num(r, 'width') / 2;
};

const HORIZ_DIR: Readonly<Record<string, 1 | -1>> = {
  ArrowLeft: -1,
  ArrowRight: 1,
};
const VERT_DIR: Readonly<Record<string, 1 | -1>> = {
  ArrowUp: -1,
  ArrowDown: 1,
};

const resolveScrolledIndex = (track: unknown, fallback = -1): number => {
  const list = call(track, 'querySelectorAll', '[data-index]');
  const items = Array.from({ length: num(list, 'length') }, (_, i) =>
    prop(list, i)
  );
  if (items.length === 0) return fallback;
  const mid = centerX(track);
  return items.reduce<number>(
    (best, el, idx) =>
      Math.abs(centerX(el) - mid) < Math.abs(centerX(items[best]) - mid)
        ? idx
        : best,
    0
  );
};

const scrollToEntry = (host: unknown, index: number): void => {
  const item = call(
    call(host, 'closest', '.tl'),
    'querySelector',
    `[data-index="${index}"]`
  );
  call(item, 'scrollIntoView', { behavior: 'smooth', inline: 'center' });
};

const resolveDir = (
  key: string,
  orientation: TimelineOrientation
): 1 | -1 | 0 =>
  (orientation === 'horizontal' ? HORIZ_DIR : VERT_DIR)[key] ?? 0;

const lockMs = (ms: number): number => Date.now() + ms;
const isLocked = (until: number): boolean => Date.now() < until;

const resolveConfig = (p: TimelineProps) => {
  const orientation = p.orientation ?? 'vertical';
  return {
    orientation,
    horiz: orientation === 'horizontal',
    step: p.scrollMode === 'step',
    between: p.labelPlacement === 'between',
    initial: clampIndex(p.initialIndex ?? 0, p.entries.length),
  };
};

export { domUtils };
export const timelineState = {
  clampIndex,
  toChildren,
  scrollToEntry,
  resolveScrolledIndex,
  resolveDir,
  lockMs,
  isLocked,
  resolveConfig,
};
