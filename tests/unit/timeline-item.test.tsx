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

function fire(p: NodeProps) {
  p.onClick?.({ currentTarget: null });
  p.onKeyDown?.({
    key: 'ArrowRight',
    currentTarget: null,
    preventDefault: () => {},
  });
  p.onKeyDown?.({
    key: 'Enter',
    currentTarget: null,
    preventDefault: () => {},
  });
  p.onKeyDown?.({
    key: 'Escape',
    currentTarget: null,
    preventDefault: () => {},
  });
}

function walk(node: ReactNode) {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) {
    node.forEach(walk);
    return;
  }
  if (!isValidElement<NodeProps>(node)) return;
  fire(node.props);
  walk(node.props.children);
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
    expect(html).toContain('2026');
    expect(html).toContain('2027');
    expect(html).toContain('Alpha');
    expect(html).toContain('Beta');

    walk(TimelineItem(props));
    expect(onSelect).toHaveBeenCalledTimes(3);
  });
});
