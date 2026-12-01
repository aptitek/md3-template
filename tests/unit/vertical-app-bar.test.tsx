import { isValidElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Box } from 'styled-system/jsx';
import { describe, expect, it, vi } from 'vitest';
import { VerticalAppBar } from '../../src/components/molecules/vertical-app-bar.tsx';
import type { VerticalAppBarHost } from '../../src/theme/vertical-app-bar-shadow.ts';
import type { VerticalAppBarItem } from '../../src/theme/vertical-app-bar-state.ts';

const ITEMS: readonly VerticalAppBarItem[] = [
  { id: 'home', label: 'Home', icon: 'home', selectedIcon: 'home_filled' },
  { id: 'courses', label: 'Classes', icon: 'school', badge: 3 },
  {
    id: 'custom',
    label: <Box>Custom Node</Box>,
    ariaLabel: 'Custom Item',
    customIcon: <Box data-testid="svg-mark" />,
    badge: 0,
    href: '/space',
    target: '_blank',
  },
  { id: 'plain', label: 'Plain', disabled: true },
];

function collectClickHandlers(node: ReactNode): Array<() => void> {
  if (!node) return [];
  if (Array.isArray(node)) return node.flatMap(collectClickHandlers);
  if (!isValidElement<{ onClick?: () => void; children?: ReactNode }>(node)) {
    return [];
  }
  const own =
    typeof node.props.onClick === 'function' ? [node.props.onClick] : [];
  return [...own, ...collectClickHandlers(node.props.children)];
}

describe('VerticalAppBar Molecule', () => {
  it('renders default compact left-docked M3eAppBar with banner landmark and localized aria-label', () => {
    const html = renderToStaticMarkup(<VerticalAppBar />);
    expect(html).toContain('<m3e-app-bar');
    expect(html).toContain('role="banner"');
    expect(html).toContain('aria-label="Application bar"');
    expect(html).toContain('data-side="left"');
    expect(html).toContain('data-mode="compact"');
    expect(html).toContain('data-elevated="false"');
    expect(html).toContain('data-has-header="false"');
    expect(html).toContain('data-has-footer="false"');
    expect(html).toContain('data-testid="vertical-app-bar"');
    expect(html).toContain('data-testid="vertical-app-bar-content"');
    expect(html).toContain('vertical-app-bar_root');
    expect(html).toContain('vertical-app-bar_left');
    expect(html).toContain('vertical-app-bar_compact');
    expect(html).not.toContain('vertical-app-bar-header');
    expect(html).not.toContain('vertical-app-bar-footer');
    expect(html).not.toContain('m3e-nav-rail');

    const emptyItemsHtml = renderToStaticMarkup(<VerticalAppBar items={[]} />);
    expect(emptyItemsHtml).not.toContain('m3e-nav-rail');
  });

  it('renders right-docked, expanded, elevated, French-localized, and custom ariaLabel variants', () => {
    const frHtml = renderToStaticMarkup(
      <VerticalAppBar
        id="fr-bar"
        for="main-scroll"
        side="right"
        mode="expanded"
        elevated={true}
        locale="fr"
        className="custom-bar"
        dataTestId="app-rail"
        items={ITEMS}
        selectedId="courses"
        header={<Box data-testid="brand">B</Box>}
        footer={<Box data-testid="foot">F</Box>}
      />
    );

    expect(frHtml).toContain('id="fr-bar"');
    expect(frHtml).toContain('aria-label="Barre latérale d’application"');
    expect(frHtml).toContain('aria-label="Navigation principale"');
    expect(frHtml).toContain('data-side="right"');
    expect(frHtml).toContain('data-mode="expanded"');
    expect(frHtml).toContain('data-elevated="true"');
    expect(frHtml).toContain('data-has-header="true"');
    expect(frHtml).toContain('data-has-footer="true"');
    expect(frHtml).toContain('vertical-app-bar_right');
    expect(frHtml).toContain('vertical-app-bar_expanded');
    expect(frHtml).toContain('vertical-app-bar_elevated');
    expect(frHtml).toContain('custom-bar');
    expect(frHtml).toContain('data-testid="app-rail-header"');
    expect(frHtml).toContain('vertical-app-bar_header');
    expect(frHtml).toContain('data-testid="app-rail-footer"');
    expect(frHtml).toContain('vertical-app-bar_footer');
    expect(frHtml).toContain('data-testid="app-rail-nav"');
    expect(frHtml).toContain('data-orientation="horizontal"');
    expect(frHtml).toContain('data-testid="app-rail-item-courses"');
    expect(frHtml).toContain('data-testid="app-rail-badge-courses"');
    expect(frHtml).toContain('vertical-app-bar_badge');
    expect(frHtml).toContain('data-testid="app-rail-badge-custom"');
    expect(frHtml).not.toContain('data-testid="app-rail-badge-home"');
    expect(frHtml).not.toContain('data-testid="app-rail-chip-home"');
    expect(frHtml).not.toContain('vertical-app-bar_chip');
    expect(frHtml).toContain('data-testid="app-rail-custom-icon-custom"');
    expect(frHtml).toContain('data-icon="home"');
    expect(frHtml).toContain('aria-label="Custom Item"');

    const customAriaHtml = renderToStaticMarkup(
      <VerticalAppBar
        ariaLabel="Workspace Rail"
        navAriaLabel="Workspace Destinations"
        items={ITEMS}
        selectedIndex={0}
      />
    );
    expect(customAriaHtml).toContain('aria-label="Workspace Rail"');
    expect(customAriaHtml).toContain('aria-label="Workspace Destinations"');
    expect(customAriaHtml).toContain('data-orientation="vertical"');
    expect(customAriaHtml).toContain('data-icon="home_filled"');
    expect(customAriaHtml).toContain('role="tooltip"');
    expect(customAriaHtml).toContain('vertical-app-bar_chip');
    expect(customAriaHtml).toContain('vertical-app-bar_caption');
    expect(customAriaHtml).toContain('vertical-app-bar_chip_badge');
    expect(customAriaHtml).toContain(
      'data-testid="vertical-app-bar-chip-home"'
    );
    expect(customAriaHtml).toContain(
      'data-testid="vertical-app-bar-chip-badge-courses"'
    );
    expect(customAriaHtml).not.toContain(
      'data-testid="vertical-app-bar-chip-badge-home"'
    );
    expect(customAriaHtml).not.toContain(
      'data-testid="vertical-app-bar-chip-plain"'
    );
    expect(customAriaHtml).toContain('data-disabled="true"');
    expect(customAriaHtml).toContain('data-disabled="false"');
  });

  it('prefers explicit compositional children over items and wires ref and item selection handlers', async () => {
    const compHtml = renderToStaticMarkup(
      <VerticalAppBar items={ITEMS} dataTestId="comp-bar">
        <Box data-testid="custom-middle">Custom Content</Box>
      </VerticalAppBar>
    );
    expect(compHtml).toContain('data-testid="custom-middle"');
    expect(compHtml).not.toContain('comp-bar-nav');

    const onSelect = vi.fn();
    const element = VerticalAppBar({ items: ITEMS, onSelect });
    const handlers = collectClickHandlers(element);
    // 4 M3eNavItem click handlers + 3 enabled compact hover chip click handlers
    expect(handlers).toHaveLength(7);
    handlers[0]?.();
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith(0, ITEMS[0]);

    // Clicking hover chip of second item (handlers[3]) also selects item 1
    handlers[3]?.();
    expect(onSelect).toHaveBeenCalledTimes(2);
    expect(onSelect).toHaveBeenCalledWith(1, ITEMS[1]);

    // Clicking disabled item (last handler, index 6) is ignored
    handlers[6]?.();
    expect(onSelect).toHaveBeenCalledTimes(2);

    // Ref callback upgrades host shadow root and handles null host
    expect(element.props.ref?.(null)).toBe(undefined);
    let replaced = 0;
    const baseAttrs = new Set<string>();
    const baseNode = {
      hasAttribute: (k: string) => baseAttrs.has(k),
      setAttribute: (k: string) => {
        baseAttrs.add(k);
      },
      replaceChildren: () => {
        replaced += 1;
      },
      insertAdjacentHTML: () => {},
    };
    const mockHost: VerticalAppBarHost = {
      shadowRoot: {
        querySelector: (sel: string) => (sel === '.base' ? baseNode : null),
      },
      updateComplete: Promise.resolve(true),
      setAttribute: () => {},
    };
    const cleanup = element.props.ref?.(mockHost);
    await mockHost.updateComplete;
    expect(replaced).toBe(1);
    cleanup?.();
  });
});
