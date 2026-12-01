import React, { type ReactElement, type UIEvent } from 'react';
import { M3eButton } from '@m3e/react/button';
import { M3eIcon } from '@m3e/react/icon';
import { Box } from 'styled-system/jsx';
import { TimelineItem, type TimelineItemProps } from '../atoms/timeline-item';

export { TimelineItem, type TimelineItemProps };
import { timelineState, type TimelineProps } from '../../theme/timeline-state';
import { DEFAULT_LOCALE } from '../../i18n/locales';
import { resolveA11yString, type A11yStringKey } from '../../i18n/strings';

type NavSpec = {
  readonly dir: 1 | -1;
  readonly k: A11yStringKey;
  readonly ic: string;
  readonly tid: string;
};

type ShellCtx = {
  readonly active: number;
  readonly orientation: 'vertical' | 'horizontal';
  readonly step: boolean;
  readonly between: boolean;
  readonly select: (idx: number, host: unknown) => void;
  readonly onScroll?: (e: UIEvent<HTMLDivElement>) => void;
  readonly unlock?: () => void;
};

const PREV: NavSpec = {
  dir: -1,
  k: 'timelinePrev',
  ic: 'chevron_left',
  tid: 'timeline-prev',
};
const NEXT: NavSpec = {
  dir: 1,
  k: 'timelineNext',
  ic: 'chevron_right',
  tid: 'timeline-next',
};

const lbl = (p: TimelineProps, k: A11yStringKey): string =>
  resolveA11yString(p.locale ?? DEFAULT_LOCALE, k);
const rootCls = (c?: string) => (c ? `tl ${c}` : 'tl');
const modeName = (step: boolean) => (step ? 'step' : 'free');
const labelMode = (between: boolean) => (between ? 'between' : 'on-node');

const navBtn = (p: TimelineProps, ctx: ShellCtx, s: NavSpec) => (
  <M3eButton
    variant="tonal"
    className="tl_btn"
    disabled={
      s.dir === -1 ? ctx.active <= 0 : ctx.active >= p.entries.length - 1
    }
    aria-label={lbl(p, s.k)}
    data-testid={s.tid}
    onClick={(e) => ctx.select(ctx.active + s.dir, e.currentTarget)}
  >
    <M3eIcon name={s.ic} aria-hidden="true" />
  </M3eButton>
);

const countLabel = (a: number, n: number) =>
  n > 0 ? `${a + 1} / ${n}` : '0 / 0';

const renderControls = (p: TimelineProps, ctx: ShellCtx) => {
  if (ctx.orientation !== 'horizontal' || !ctx.step) return null;
  return (
    <Box className="tl_ctrl">
      {navBtn(p, ctx, PREV)}
      <Box className="tl_cnt">{countLabel(ctx.active, p.entries.length)}</Box>
      {navBtn(p, ctx, NEXT)}
    </Box>
  );
};

const renderTrack = (p: TimelineProps, ctx: ShellCtx) => (
  <Box
    className="tl_track"
    role="list"
    onScroll={ctx.onScroll}
    onWheel={ctx.unlock}
    onTouchStart={ctx.unlock}
  >
    {p.entries.map((entry, idx) => (
      <TimelineItem
        key={entry.id}
        entry={entry}
        index={idx}
        active={idx === ctx.active}
        between={ctx.between}
        orientation={ctx.orientation}
        onSelect={ctx.select}
      />
    ))}
  </Box>
);

const renderShell = (p: TimelineProps, ctx: ShellCtx) => (
  <Box
    id={p.id}
    className={rootCls(p.className)}
    role="region"
    aria-label={p.ariaLabel ?? lbl(p, 'timelineLabel')}
    data-orientation={ctx.orientation}
    data-mode={modeName(ctx.step)}
    data-labels={labelMode(ctx.between)}
    data-testid={p.dataTestId ?? 'timeline'}
  >
    {renderControls(p, ctx)}
    {renderTrack(p, ctx)}
  </Box>
);

const emitActive = (
  p: TimelineProps,
  idx: number,
  set: (n: number) => void
) => {
  set(idx);
  const hit = p.entries[idx];
  if (hit) p.onActiveChange?.(idx, hit);
};

export function Timeline(props: TimelineProps): ReactElement {
  const cfg = timelineState.resolveConfig(props);
  const [active, setActive] = React.useState(cfg.initial);
  const [lockUntil, setLockUntil] = React.useState(0);
  const select = (idx: number, host: unknown) => {
    const clamped = timelineState.clampIndex(idx, props.entries.length);
    setLockUntil(timelineState.lockMs(500));
    emitActive(props, clamped, setActive);
    timelineState.scrollToEntry(host, clamped);
  };
  const onScroll = (e: UIEvent<HTMLDivElement>) => {
    if (timelineState.isLocked(lockUntil)) return;
    const next = timelineState.resolveScrolledIndex(e.currentTarget, active);
    if (next !== active) emitActive(props, next, setActive);
  };
  const unlock = () => (lockUntil > 0 ? setLockUntil(0) : undefined);
  return renderShell(props, {
    ...cfg,
    active,
    select,
    onScroll: cfg.horiz ? onScroll : undefined,
    unlock: cfg.horiz ? unlock : undefined,
  });
}
