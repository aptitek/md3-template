import { isValidElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Box } from 'styled-system/jsx';
import { describe, expect, it, vi } from 'vitest';
import { Timeline } from '../../src/components/molecules/timeline.tsx';
import type {
  TimelineEntry,
  TimelineProps,
} from '../../src/theme/timeline-state.ts';

const ENTRIES: readonly TimelineEntry[] = [
  {
    id: 'y2026',
    label: '2026',
    tone: 'primary',
    icon: 'school',
    children: [
      <Box key="a">{'Cohort Alpha'}</Box>,
      <Box key="b">{'Cohort Beta'}</Box>,
    ],
  },
  {
    id: 'y2027',
    label: '2027',
    endLabel: '2028',
    tone: 'info',
    children: <Box>{'Cohort Gamma'}</Box>,
  },
];

type NodeProps = {
  onClick?: (e: { currentTarget: null }) => void;
  onScroll?: (e: { currentTarget: unknown }) => void;
  onWheel?: () => void;
  onKeyDown?: (e: {
    key: string;
    currentTarget: null;
    preventDefault: () => void;
  }) => void;
  children?: ReactNode;
};

const FAKE_TRACK = {
  getBoundingClientRect: () => ({ left: 0, width: 400 }),
  querySelectorAll: () => [
    { getBoundingClientRect: () => ({ left: -220, width: 200 }) },
    { getBoundingClientRect: () => ({ left: 100, width: 200 }) },
  ],
};

function fireNode(props: NodeProps) {
  props.onWheel?.();
  props.onScroll?.({ currentTarget: FAKE_TRACK });
  props.onClick?.({ currentTarget: null });
  props.onKeyDown?.({
    key: 'ArrowRight',
    currentTarget: null,
    preventDefault: () => {},
  });
  props.onKeyDown?.({
    key: 'Enter',
    currentTarget: null,
    preventDefault: () => {},
  });
  props.onKeyDown?.({
    key: 'Escape',
    currentTarget: null,
    preventDefault: () => {},
  });
}

function walkHandlers(node: ReactNode) {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) {
    node.forEach(walkHandlers);
    return;
  }
  if (!isValidElement<NodeProps>(node)) return;
  fireNode(node.props);
  walkHandlers(node.props.children);
}

describe('Timeline Molecule', () => {
  it('renders vertical on-node, horizontal step between-labels, colored nodes, and stacked children', () => {
    const stepHtml = renderToStaticMarkup(
      <Timeline
        id="cohorts-tl"
        entries={ENTRIES}
        orientation="horizontal"
        scrollMode="step"
        labelPlacement="between"
        className="custom_tl"
      />
    );
    expect(stepHtml).toContain('id="cohorts-tl"');
    expect(stepHtml).toContain('class="tl custom_tl"');
    expect(stepHtml).toContain('data-orientation="horizontal"');
    expect(stepHtml).toContain('data-mode="step"');
    expect(stepHtml).toContain('data-labels="between"');
    expect(stepHtml).toContain('class="tl_ctrl"');
    expect(stepHtml).toContain('1 / 2');
    expect(stepHtml).toContain('Cohort Alpha');
    expect(stepHtml).toContain('Cohort Beta');
    expect(stepHtml).toContain('2026');
    expect(stepHtml).toContain('2027');
    expect(stepHtml).toContain('2028');
    expect(stepHtml).toContain('data-tone="info"');

    const vertHtml = renderToStaticMarkup(
      <Timeline
        entries={ENTRIES}
        orientation="vertical"
        labelPlacement="on-node"
        locale="fr"
      />
    );
    expect(vertHtml).toContain('data-orientation="vertical"');
    expect(vertHtml).toContain('data-labels="on-node"');
    expect(vertHtml).toContain('Frise chronologique interactive');
    expect(vertHtml).not.toContain('class="tl_ctrl"');
  });

  it('wires prev/next buttons, node clicks, and keyboard navigation', () => {
    const onActive = vi.fn();
    let captured: ReactNode = null;
    function Capture(props: TimelineProps) {
      captured = Timeline(props);
      return captured;
    }
    renderToStaticMarkup(
      <Capture
        entries={ENTRIES}
        orientation="horizontal"
        scrollMode="step"
        labelPlacement="between"
        onActiveChange={onActive}
      />
    );
    walkHandlers(captured);
    expect(onActive).toHaveBeenCalledTimes(3);

    // Also cover empty entries branch
    renderToStaticMarkup(
      <Capture entries={[]} orientation="horizontal" scrollMode="step" />
    );
    walkHandlers(captured);
  });
});
