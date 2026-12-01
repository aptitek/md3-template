import type { KeyboardEvent, ReactElement } from 'react';
import { M3eIcon } from '@m3e/react/icon';
import { Box } from 'styled-system/jsx';
import { timelineState, type TimelineEntry } from '../../theme/timeline-state';

export type TimelineItemProps = {
  readonly entry: TimelineEntry;
  readonly index: number;
  readonly active: boolean;
  readonly between: boolean;
  readonly orientation: 'vertical' | 'horizontal';
  readonly onSelect: (idx: number, host: unknown) => void;
};

const isActKey = (k: string) => k === 'Enter' || k === ' ';
const nodeIcon = (name?: string) =>
  name ? <M3eIcon name={name} aria-hidden="true" /> : null;
const bound = (show: boolean, text?: string, end?: 'true') =>
  show && text ? (
    <Box className="tl_bound" data-end={end}>
      {text}
    </Box>
  ) : null;
const nodeLbl = (between: boolean, text?: string) =>
  !between && text ? <Box className="tl_lbl">{text}</Box> : null;

const handleNodeKey = (
  e: KeyboardEvent<HTMLDivElement>,
  p: TimelineItemProps
) => {
  const dir = timelineState.resolveDir(e.key, p.orientation);
  if (dir !== 0) {
    e.preventDefault();
    p.onSelect(p.index + dir, e.currentTarget);
    return;
  }
  if (isActKey(e.key)) {
    e.preventDefault();
    p.onSelect(p.index, e.currentTarget);
  }
};

const renderNode = (p: TimelineItemProps) => (
  <Box
    role="button"
    tabIndex={0}
    className="tl_node"
    aria-label={p.entry.label ?? p.entry.id}
    aria-current={p.active ? 'step' : undefined}
    onClick={(e) => p.onSelect(p.index, e.currentTarget)}
    onKeyDown={(e) => handleNodeKey(e, p)}
  >
    {nodeIcon(p.entry.icon)}
  </Box>
);

export function TimelineItem(props: TimelineItemProps): ReactElement {
  const { entry, index, active, between } = props;
  return (
    <Box
      className="tl_item"
      role="listitem"
      data-index={String(index)}
      data-active={String(active)}
      data-tone={entry.tone ?? 'primary'}
    >
      <Box className="tl_stack">
        {timelineState.toChildren(entry.children).map((child, ci) => (
          <Box key={`${entry.id}-${ci}`} className="tl_card">
            {child}
          </Box>
        ))}
      </Box>
      <Box className="tl_axis">
        {bound(between, entry.label)}
        <Box className="tl_line" aria-hidden="true" />
        {renderNode(props)}
        <Box className="tl_line" aria-hidden="true" />
        {bound(between, entry.endLabel, 'true')}
      </Box>
      {nodeLbl(between, entry.label)}
    </Box>
  );
}
