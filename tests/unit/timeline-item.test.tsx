import { isValidElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Box } from 'styled-system/jsx';
import { describe, expect, it, vi } from 'vitest';
import {
  TimelineItem,
  type TimelineItemProps,
} from '../../src/components/atoms/timeline-item.tsx';

type NodeProps = {
  onClick?: (e: { currentTarget: null }) => void;
  onKeyDown?: (e: {
    key: string;
    currentTarget: null;
    preventDefault: () => void;
  }) => void;
  children?: ReactNode;
};

function fire(p: NodeProps, pd: () => void) {
  p.onClick?.({ currentTarget: null });
  p.onKeyDown?.({
    key: 'ArrowRight',
    currentTarget: null,
    preventDefault: pd,
  });
  p.onKeyDown?.({
    key: 'Enter',
    currentTarget: null,
    preventDefault: pd,
  });
  p.onKeyDown?.({
    key: ' ',
    currentTarget: null,
    preventDefault: pd,
  });
  p.onKeyDown?.({
    key: 'Escape',
    currentTarget: null,
    preventDefault: pd,
  });
}

function walk(node: ReactNode, pd: () => void, keys: string[] = []) {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) {
    node.forEach((c) => walk(c, pd, keys));
    return;
  }
  if (!isValidElement<NodeProps>(node)) return;
  if (node.key != null) keys.push(String(node.key));
  fire(node.props, pd);
  walk(node.props.children, pd, keys);
}

describe('TimelineItem Atom', () => {
  it('renders node, labels, stacked children, and fires click and keyboard selection', () => {
    const onSelect = vi.fn();
    const props: TimelineItemProps = {
      entry: {
        id: 'y2026',
        label: '2026',
        endLabel: '2027',
        tone: 'secondary',
        icon: 'groups',
        children: [<Box key="a">{'Alpha'}</Box>, <Box key="b">{'Beta'}</Box>],
      },
      index: 1,
      active: true,
      between: true,
      orientation: 'horizontal',
      onSelect,
    };
    const html = renderToStaticMarkup(<TimelineItem {...props} />);
    expect(html).toContain('data-tone="secondary"');
    expect(html).toContain('data-active="true"');
    expect(html).toContain('data-index="1"');
    expect(html).toContain('aria-label="2026"');
    expect(html).toContain('aria-current="step"');
    expect(html).toContain('tl_bound');
    expect(html).toContain('data-end="true"');
    expect(html).toContain('2026');
    expect(html).toContain('2027');
    expect(html).toContain('Alpha');
    expect(html).toContain('Beta');

    const onNodeHtml = renderToStaticMarkup(
      <TimelineItem
        entry={{ id: 'id-only' }}
        index={0}
        active={false}
        between={false}
        orientation="vertical"
        onSelect={onSelect}
      />
    );
    expect(onNodeHtml).toContain('aria-label="id-only"');
    expect(onNodeHtml).toContain('data-tone="primary"');
    expect(onNodeHtml).not.toContain('aria-current="step"');
    expect(onNodeHtml).not.toContain('tl_bound');
    expect(onNodeHtml).not.toContain('tl_lbl');

    const withLabelOnNode = renderToStaticMarkup(
      <TimelineItem
        entry={{ id: 'labeled', label: 'Q1' }}
        index={0}
        active={false}
        between={false}
        orientation="vertical"
        onSelect={onSelect}
      />
    );
    expect(withLabelOnNode).toContain('class="tl_lbl">Q1<');
    expect(withLabelOnNode).not.toContain('tl_bound');

    const betweenNoLabel = renderToStaticMarkup(
      <TimelineItem
        entry={{ id: 'empty-b' }}
        index={0}
        active={false}
        between={true}
        orientation="vertical"
        onSelect={onSelect}
      />
    );
    expect(betweenNoLabel).not.toContain('tl_bound');
    expect(betweenNoLabel).not.toContain('tl_lbl');

    const pd = vi.fn();
    const keys: string[] = [];
    walk(TimelineItem(props), pd, keys);
    expect(keys).toContain('y2026-0');
    expect(keys).toContain('y2026-1');
    expect(pd).toHaveBeenCalledTimes(3);
    expect(onSelect).toHaveBeenCalledTimes(4);
    expect(onSelect).toHaveBeenNthCalledWith(1, 1, null);
    expect(onSelect).toHaveBeenNthCalledWith(2, 2, null);
    expect(onSelect).toHaveBeenNthCalledWith(3, 1, null);
    expect(onSelect).toHaveBeenNthCalledWith(4, 1, null);

    // Individual key checks prevent !== mutations from matching by count
    const singleSelect = vi.fn();
    const findKeyDown = (
      n: ReactNode
    ):
      | ((e: {
          key: string;
          currentTarget: null;
          preventDefault: () => void;
        }) => void)
      | null => {
      if (!n || typeof n !== 'object') return null;
      if (Array.isArray(n)) {
        for (const c of n) {
          const hit = findKeyDown(c);
          if (hit) return hit;
        }
        return null;
      }
      if (!isValidElement<NodeProps>(n)) return null;
      if (n.props.onKeyDown) return n.props.onKeyDown;
      return findKeyDown(n.props.children);
    };
    const kd = findKeyDown(TimelineItem({ ...props, onSelect: singleSelect }));
    kd?.({ key: 'Escape', currentTarget: null, preventDefault: () => {} });
    expect(singleSelect).toHaveBeenCalledTimes(0);
    kd?.({ key: 'Enter', currentTarget: null, preventDefault: () => {} });
    expect(singleSelect).toHaveBeenCalledTimes(1);
    kd?.({ key: ' ', currentTarget: null, preventDefault: () => {} });
    expect(singleSelect).toHaveBeenCalledTimes(2);
  });
});
