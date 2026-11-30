import { createElement } from 'react';
import { describe, expect, it, vi } from 'vitest';
import {
  verticalAppBarState,
  type VerticalAppBarItem,
} from '../../src/theme/vertical-app-bar-state.ts';

const ITEMS: readonly VerticalAppBarItem[] = [
  { id: 'home', label: 'Home', icon: 'home', selectedIcon: 'home_filled' },
  { id: 'courses', label: 'Classes', icon: 'school' },
  {
    id: 'space',
    label: createElement('strong', null, 'Space'),
    ariaLabel: 'Workspace',
    badge: 0,
  },
  {
    id: 'raw-node',
    label: createElement('em', null, 'Raw'),
    disabled: true,
  },
];

describe('verticalAppBarState pure resolvers', () => {
  it('resolves side, mode, class tokens, and full component spec', () => {
    expect(verticalAppBarState.resolveSide()).toBe('left');
    expect(verticalAppBarState.resolveSide('left')).toBe('left');
    expect(verticalAppBarState.resolveSide('right')).toBe('right');

    expect(verticalAppBarState.resolveMode()).toBe('compact');
    expect(verticalAppBarState.resolveMode('compact')).toBe('compact');
    expect(verticalAppBarState.resolveMode('expanded')).toBe('expanded');

    expect(
      verticalAppBarState.resolveClasses({
        side: 'left',
        mode: 'compact',
        elevated: false,
      })
    ).toBe(
      'vertical-app-bar_root override-vertical-app-bar vertical-app-bar_left vertical-app-bar_compact'
    );

    expect(
      verticalAppBarState.resolveClasses({
        side: 'right',
        mode: 'expanded',
        elevated: true,
        className: 'custom-rail',
      })
    ).toBe(
      'vertical-app-bar_root override-vertical-app-bar vertical-app-bar_right vertical-app-bar_expanded vertical-app-bar_elevated custom-rail'
    );

    expect(verticalAppBarState.resolveSpec({})).toEqual({
      side: 'left',
      mode: 'compact',
      elevated: false,
      testId: 'vertical-app-bar',
      rootClass:
        'vertical-app-bar_root override-vertical-app-bar vertical-app-bar_left vertical-app-bar_compact',
      hasHeader: false,
      hasFooter: false,
    });

    expect(
      verticalAppBarState.resolveSpec({
        side: 'right',
        mode: 'expanded',
        elevated: true,
        dataTestId: 'dock-bar',
        className: 'extra-cls',
        header: 'Brand',
        footer: 'Actions',
      })
    ).toEqual({
      side: 'right',
      mode: 'expanded',
      elevated: true,
      testId: 'dock-bar',
      rootClass:
        'vertical-app-bar_root override-vertical-app-bar vertical-app-bar_right vertical-app-bar_expanded vertical-app-bar_elevated extra-cls',
      hasHeader: true,
      hasFooter: true,
    });
  });

  it('resolves active item index across selectedIndex, selectedId, and defaultIndex fallbacks', () => {
    expect(verticalAppBarState.resolveActiveIndex({})).toBe(0);
    expect(verticalAppBarState.resolveActiveIndex({ defaultIndex: 2 })).toBe(2);
    expect(
      verticalAppBarState.resolveActiveIndex({
        selectedIndex: 1,
        selectedId: 'space',
        defaultIndex: 3,
        items: ITEMS,
      })
    ).toBe(1);
    expect(
      verticalAppBarState.resolveActiveIndex({
        selectedIndex: 0,
        selectedId: 'space',
        defaultIndex: 2,
        items: ITEMS,
      })
    ).toBe(0);
    expect(
      verticalAppBarState.resolveActiveIndex({
        selectedId: 'home',
        defaultIndex: 3,
        items: ITEMS,
      })
    ).toBe(0);
    expect(
      verticalAppBarState.resolveActiveIndex({
        selectedId: 'space',
        items: ITEMS,
      })
    ).toBe(2);
    expect(
      verticalAppBarState.resolveActiveIndex({
        selectedId: 'missing',
        defaultIndex: 1,
        items: ITEMS,
      })
    ).toBe(1);
    expect(
      verticalAppBarState.resolveActiveIndex({
        selectedId: '',
        defaultIndex: 2,
        items: ITEMS,
      })
    ).toBe(2);
    expect(
      verticalAppBarState.resolveActiveIndex({
        selectedId: 'space',
        defaultIndex: 1,
      })
    ).toBe(1);
  });

  it('resolves item icons, aria labels, badges, selection callbacks, and entry specs', () => {
    expect(verticalAppBarState.resolveIconName(ITEMS[0]!, true)).toBe(
      'home_filled'
    );
    expect(verticalAppBarState.resolveIconName(ITEMS[0]!, false)).toBe('home');
    expect(verticalAppBarState.resolveIconName(ITEMS[1]!, true)).toBe('school');
    expect(verticalAppBarState.resolveIconName(ITEMS[3]!, true)).toBe(
      undefined
    );

    expect(verticalAppBarState.resolveItemAria(ITEMS[0]!)).toBe('Home');
    expect(verticalAppBarState.resolveItemAria(ITEMS[2]!)).toBe('Workspace');
    expect(verticalAppBarState.resolveItemAria(ITEMS[3]!)).toBe(undefined);
    expect(
      verticalAppBarState.resolveItemAria({
        id: 'override',
        label: 'Visible Text',
        ariaLabel: 'Screen Reader Label',
      })
    ).toBe('Screen Reader Label');

    expect(verticalAppBarState.resolveBadge(undefined)).toBe(undefined);
    expect(verticalAppBarState.resolveBadge(0)).toBe('0');
    expect(verticalAppBarState.resolveBadge(12)).toBe('12');
    expect(verticalAppBarState.resolveBadge('99+')).toBe('99+');
    expect(verticalAppBarState.resolveBadge('')).toBe('');

    const onSelect = vi.fn();
    verticalAppBarState.invokeSelect(onSelect, 1, ITEMS[1]!);
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith(1, ITEMS[1]);

    verticalAppBarState.invokeSelect(onSelect, 3, ITEMS[3]!);
    expect(onSelect).toHaveBeenCalledTimes(1);

    expect(() =>
      verticalAppBarState.invokeSelect(undefined, 0, ITEMS[0]!)
    ).not.toThrow();

    const compactSpec = verticalAppBarState.resolveSpec({ mode: 'compact' });
    const expandedSpec = verticalAppBarState.resolveSpec({ mode: 'expanded' });
    const entryCompact = verticalAppBarState.resolveEntrySpec(
      { p: { onSelect }, active: 0, s: compactSpec },
      ITEMS[0]!,
      0
    );
    expect(entryCompact.sel).toBe(true);
    expect(entryCompact.disabled).toBe(false);
    expect(entryCompact.isCompact).toBe(true);
    expect(entryCompact.showChip).toBe(true);
    expect(entryCompact.badge).toBe(undefined);
    expect(entryCompact.orient).toBe('vertical');
    expect(entryCompact.aria).toBe('Home');
    entryCompact.onClick();
    expect(onSelect).toHaveBeenCalledWith(0, ITEMS[0]);

    const entryCompactDisabled = verticalAppBarState.resolveEntrySpec(
      { p: { onSelect }, active: 0, s: compactSpec },
      ITEMS[3]!,
      3
    );
    expect(entryCompactDisabled.disabled).toBe(true);
    expect(entryCompactDisabled.isCompact).toBe(true);
    expect(entryCompactDisabled.showChip).toBe(false);

    const entryExpanded = verticalAppBarState.resolveEntrySpec(
      { p: { onSelect }, active: 0, s: expandedSpec },
      ITEMS[2]!,
      2
    );
    expect(entryExpanded.sel).toBe(false);
    expect(entryExpanded.disabled).toBe(false);
    expect(entryExpanded.isCompact).toBe(false);
    expect(entryExpanded.showChip).toBe(false);
    expect(entryExpanded.badge).toBe('0');
    expect(entryExpanded.orient).toBe('horizontal');
    expect(entryExpanded.aria).toBe('Workspace');
  });
});
