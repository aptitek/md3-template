import React, { isValidElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Box } from 'styled-system/jsx';
import { describe, expect, it, vi } from 'vitest';
import { Timeline } from '../../src/components/molecules/timeline.tsx';
import {
  timelineState,
  type TimelineEntry,
  type TimelineProps,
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
    expect(stepHtml).toContain('data-testid="timeline"');
    expect(stepHtml).toContain('class="tl custom_tl"');
    expect(stepHtml).toContain('data-orientation="horizontal"');
    expect(stepHtml).toContain('data-mode="step"');
    expect(stepHtml).toContain('data-labels="between"');
    expect(stepHtml).toContain('class="tl_ctrl"');
    expect(stepHtml).toContain('1 / 2');
    expect(stepHtml).toContain('data-index="0" data-active="true"');
    expect(stepHtml).toContain('data-index="1" data-active="false"');
    expect(stepHtml).toContain('Cohort Alpha');
    expect(stepHtml).toContain('Cohort Beta');
    expect(stepHtml).toContain('2026');
    expect(stepHtml).toContain('2027');
    expect(stepHtml).toContain('2028');
    expect(stepHtml).toContain('data-tone="info"');

    const lastActiveHtml = renderToStaticMarkup(
      <Timeline
        entries={ENTRIES}
        orientation="horizontal"
        scrollMode="step"
        initialIndex={1}
        ariaLabel="Custom timeline"
        dataTestId="custom-tl"
      />
    );
    expect(lastActiveHtml).toContain('class="tl"');
    expect(lastActiveHtml).toContain('aria-label="Custom timeline"');
    expect(lastActiveHtml).toContain('data-testid="custom-tl"');
    expect(lastActiveHtml).toContain('2 / 2');

    const freeHorizHtml = renderToStaticMarkup(
      <Timeline entries={ENTRIES} orientation="horizontal" scrollMode="free" />
    );
    expect(freeHorizHtml).toContain('data-mode="free"');
    expect(freeHorizHtml).not.toContain('class="tl_ctrl"');

    const emptyHtml = renderToStaticMarkup(
      <Timeline entries={[]} orientation="horizontal" scrollMode="step" />
    );
    expect(emptyHtml).toContain('0 / 0');

    const vertHtml = renderToStaticMarkup(
      <Timeline
        entries={ENTRIES}
        orientation="vertical"
        scrollMode="step"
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
    const findBtns = (node: ReactNode): Array<{ disabled?: boolean }> => {
      if (!node || typeof node !== 'object') return [];
      if (Array.isArray(node)) return node.flatMap(findBtns);
      if (
        !isValidElement<{
          'data-testid'?: string;
          disabled?: boolean;
          children?: ReactNode;
        }>(node)
      )
        return [];
      const self =
        node.props['data-testid'] === 'timeline-prev' ||
        node.props['data-testid'] === 'timeline-next'
          ? [{ disabled: node.props.disabled }]
          : [];
      return [...self, ...findBtns(node.props.children)];
    };
    expect(findBtns(captured)).toEqual([
      { disabled: true },
      { disabled: false },
    ]);
    walkHandlers(captured);
    expect(onActive).toHaveBeenCalledTimes(3);
    expect(onActive).toHaveBeenCalledWith(1, ENTRIES[1]);
    expect(onActive).toHaveBeenCalledWith(0, ENTRIES[0]);

    renderToStaticMarkup(
      <Capture
        entries={ENTRIES}
        orientation="horizontal"
        scrollMode="step"
        initialIndex={1}
      />
    );
    expect(findBtns(captured)).toEqual([
      { disabled: false },
      { disabled: true },
    ]);

    // Also cover empty entries branch
    renderToStaticMarkup(
      <Capture entries={[]} orientation="horizontal" scrollMode="step" />
    );
    walkHandlers(captured);
  });

  it('updates React state setters, scroll lock, unlock boundary, and scrollToEntry', () => {
    // Verify real state setters, scroll lock, unlock boundary, and scrollToEntry
    const findNodeByProp = (
      node: ReactNode,
      pred: (p: Record<string, unknown>) => boolean
    ): Record<string, unknown> | null => {
      if (!node || typeof node !== 'object') return null;
      if (Array.isArray(node)) {
        for (const c of node) {
          const h = findNodeByProp(c, pred);
          if (h) return h;
        }
        return null;
      }
      if (!isValidElement<Record<string, unknown>>(node)) return null;
      if (pred(node.props)) return node.props;
      return findNodeByProp(node.props.children as ReactNode, pred);
    };

    const scrollSpy = vi.spyOn(timelineState, 'scrollToEntry');
    const runWithState = (
      props: TimelineProps,
      stateVals: readonly [number, number]
    ) => {
      let callIdx = 0;
      const setters = [vi.fn(), vi.fn()];
      const spy = vi.spyOn(React, 'useState').mockImplementation(() => {
        const idx = callIdx;
        callIdx += 1;
        return [stateVals[idx], setters[idx]];
      });
      try {
        const tree = Timeline(props);
        return { tree, setActive: setters[0]!, setLockUntil: setters[1]! };
      } finally {
        spy.mockRestore();
      }
    };

    const onActState = vi.fn();
    const clickNext = (t: ReactNode) =>
      (
        findNodeByProp(t, (p) => p['data-testid'] === 'timeline-next')!
          .onClick as (e: { currentTarget: null }) => void
      )({ currentTarget: null });
    const getTrack = (t: ReactNode) =>
      findNodeByProp(t, (p) => p.className === 'tl_track')!;

    const { tree, setActive, setLockUntil } = runWithState(
      {
        entries: ENTRIES,
        orientation: 'horizontal',
        scrollMode: 'step',
        onActiveChange: onActState,
      },
      [0, 0]
    );
    clickNext(tree);
    expect(setActive).toHaveBeenCalledWith(1);
    expect(setLockUntil).toHaveBeenCalledWith(expect.any(Number));
    expect(scrollSpy).toHaveBeenCalledWith(null, 1);
    expect(onActState).toHaveBeenCalledWith(1, ENTRIES[1]);

    // When lockUntil === 0, unlock does nothing; when lockUntil > 0, unlock clears to 0
    setLockUntil.mockClear();
    (getTrack(tree).onWheel as () => void)();
    expect(setLockUntil).not.toHaveBeenCalled();

    const lockedRun = runWithState(
      {
        entries: ENTRIES,
        orientation: 'horizontal',
        scrollMode: 'step',
        onActiveChange: onActState,
      },
      [0, Date.now() + 5000]
    );
    const lockedTrack = getTrack(lockedRun.tree);
    onActState.mockClear();
    (lockedTrack.onScroll as (e: { currentTarget: unknown }) => void)({
      currentTarget: FAKE_TRACK,
    });
    expect(lockedRun.setActive).not.toHaveBeenCalled();
    expect(onActState).not.toHaveBeenCalled();
    (lockedTrack.onWheel as () => void)();
    expect(lockedRun.setLockUntil).toHaveBeenCalledWith(0);

    // When unlocked and scroll resolves to current active index (1), no emit
    const sameIdxRun = runWithState(
      {
        entries: ENTRIES,
        orientation: 'horizontal',
        scrollMode: 'step',
        onActiveChange: onActState,
      },
      [1, 0]
    );
    (
      getTrack(sameIdxRun.tree).onScroll as (e: {
        currentTarget: unknown;
      }) => void
    )({ currentTarget: FAKE_TRACK });
    expect(sameIdxRun.setActive).not.toHaveBeenCalled();
    expect(onActState).not.toHaveBeenCalled();

    // Empty entries with onActiveChange does not invoke onActiveChange
    const emptyCb = vi.fn();
    const emptyRun = runWithState(
      {
        entries: [],
        orientation: 'horizontal',
        scrollMode: 'step',
        onActiveChange: emptyCb,
      },
      [0, 0]
    );
    clickNext(emptyRun.tree);
    expect(emptyRun.setActive).toHaveBeenCalledWith(0);
    expect(emptyCb).not.toHaveBeenCalled();

    // Omitting onActiveChange with non-empty entries does not throw
    const noCbRun = runWithState(
      { entries: ENTRIES, orientation: 'horizontal', scrollMode: 'step' },
      [0, 0]
    );
    clickNext(noCbRun.tree);
    expect(noCbRun.setActive).toHaveBeenCalledWith(1);
    scrollSpy.mockRestore();
  });
});
