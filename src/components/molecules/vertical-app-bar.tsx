import { M3eAppBar } from '@m3e/react/app-bar';
import { M3eBadge } from '@m3e/react/badge';
import { M3eIcon } from '@m3e/react/icon';
import { M3eNavItem } from '@m3e/react/nav-bar';
import { M3eNavRail } from '@m3e/react/nav-rail';
import type { ReactElement, ReactNode } from 'react';
import { Box } from 'styled-system/jsx';
import { resolveA11yString } from '../../i18n/strings';
import {
  verticalAppBarShadow,
  type VerticalAppBarHost as Host,
} from '../../theme/vertical-app-bar-shadow';
import {
  verticalAppBarState,
  type VerticalAppBarItem as Item,
  type VerticalAppBarProps,
  type VerticalAppBarRailCtx as Ctx,
  type VerticalAppBarSpec as Spec,
} from '../../theme/vertical-app-bar-state';

export type { VerticalAppBarProps };
type Cleanup = (() => void) | undefined;
type AppBarEl = ReactElement<{ readonly ref?: (h: Host | null) => Cleanup }>;
type Entry = ReturnType<typeof verticalAppBarState.resolveEntrySpec>;

const barAria = (p: VerticalAppBarProps) =>
  p.ariaLabel || resolveA11yString(p.locale, 'verticalAppBarLabel');
const navAria = (p: VerticalAppBarProps) =>
  p.navAriaLabel || resolveA11yString(p.locale, 'verticalAppBarNavLabel');

function renderIcon(item: Item, sel: boolean, id: string) {
  if (item.customIcon) {
    const tid = `${id}-custom-icon-${item.id}`;
    return (
      <Box
        slot="icon"
        className="vertical-app-bar_custom_icon"
        data-testid={tid}
      >
        {item.customIcon}
      </Box>
    );
  }
  const name = verticalAppBarState.resolveIconName(item, sel);
  return name ? <M3eIcon slot="icon" name={name} data-icon={name} /> : null;
}

const renderBadge = (val: string | undefined, id: string, cls: string) =>
  val !== undefined ? (
    <M3eBadge className={cls} aria-hidden="true" data-testid={id}>
      {val}
    </M3eBadge>
  ) : null;

function renderHoverChip(e: Entry, item: Item, id: string) {
  if (!e.showChip) return null;
  const bId = `${id}-chip-badge-${item.id}`;
  return (
    <Box
      role="tooltip"
      aria-hidden="true"
      className="vertical-app-bar_chip"
      data-testid={`${id}-chip-${item.id}`}
      onClick={e.onClick}
    >
      <Box className="vertical-app-bar_caption">{item.label}</Box>
      {renderBadge(e.badge, bId, 'vertical-app-bar_chip_badge')}
    </Box>
  );
}

const renderItemBtn = (e: Entry, item: Item, id: string) => (
  <M3eNavItem
    selected={e.sel}
    disabled={e.disabled}
    href={item.href}
    target={item.target}
    orientation={e.orient}
    aria-label={e.aria}
    data-orientation={e.orient}
    onClick={e.onClick}
  >
    {renderIcon(item, e.sel, id)}
    <Box className="vertical-app-bar_label">{item.label}</Box>
  </M3eNavItem>
);

function renderNavEntry(ctx: Ctx, item: Item, idx: number) {
  const e = verticalAppBarState.resolveEntrySpec(ctx, item, idx);
  const id = ctx.s.testId;
  return (
    <Box
      key={item.id}
      className="vertical-app-bar_entry"
      data-selected={String(e.sel)}
      data-disabled={String(e.disabled)}
      data-testid={`${id}-item-${item.id}`}
    >
      {renderItemBtn(e, item, id)}
      {renderBadge(e.badge, `${id}-badge-${item.id}`, 'vertical-app-bar_badge')}
      {renderHoverChip(e, item, id)}
    </Box>
  );
}

function renderNavRail(p: VerticalAppBarProps, s: Spec) {
  const items = p.items ?? [];
  if (items.length === 0) return null;
  const active = verticalAppBarState.resolveActiveIndex(p);
  return (
    <M3eNavRail
      mode={s.mode}
      className="vertical-app-bar_nav"
      aria-label={navAria(p)}
      data-testid={`${s.testId}-nav`}
    >
      {items.map((item, idx) => renderNavEntry({ p, active, s }, item, idx))}
    </M3eNavRail>
  );
}

const renderSlot = (node: ReactNode, slot: 'header' | 'footer', id: string) =>
  node ? (
    <Box
      slot={slot}
      className={`vertical-app-bar_${slot}`}
      data-testid={`${id}-${slot}`}
    >
      {node}
    </Box>
  ) : null;

export function VerticalAppBar(props: VerticalAppBarProps): AppBarEl {
  const s = verticalAppBarState.resolveSpec(props);
  return (
    <M3eAppBar
      ref={(el) => verticalAppBarShadow.mount(el, props.for)}
      id={props.id}
      htmlFor={props.for}
      role="banner"
      className={s.rootClass}
      aria-label={barAria(props)}
      data-side={s.side}
      data-mode={s.mode}
      data-elevated={String(s.elevated)}
      data-has-header={String(s.hasHeader)}
      data-has-footer={String(s.hasFooter)}
      data-testid={s.testId}
    >
      {renderSlot(props.header, 'header', s.testId)}
      <Box
        className="vertical-app-bar_content"
        data-testid={`${s.testId}-content`}
      >
        {props.children ?? renderNavRail(props, s)}
      </Box>
      {renderSlot(props.footer, 'footer', s.testId)}
    </M3eAppBar>
  );
}
