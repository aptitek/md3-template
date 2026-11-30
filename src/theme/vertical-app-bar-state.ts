import type { ReactNode } from 'react';

export type VerticalAppBarSide = 'left' | 'right';
export type VerticalAppBarMode = 'compact' | 'expanded';

export interface VerticalAppBarItem {
  readonly id: string;
  readonly label: ReactNode;
  readonly icon?: string;
  readonly selectedIcon?: string;
  readonly customIcon?: ReactNode;
  readonly ariaLabel?: string;
  readonly badge?: string | number;
  readonly disabled?: boolean;
  readonly href?: string;
  readonly target?: string;
}

export interface VerticalAppBarProps {
  readonly id?: string;
  readonly side?: VerticalAppBarSide;
  readonly mode?: VerticalAppBarMode;
  readonly elevated?: boolean;
  readonly for?: string;
  readonly header?: ReactNode;
  readonly footer?: ReactNode;
  readonly children?: ReactNode;
  readonly items?: readonly VerticalAppBarItem[];
  readonly selectedIndex?: number;
  readonly selectedId?: string;
  readonly defaultIndex?: number;
  readonly onSelect?: (index: number, item: VerticalAppBarItem) => void;
  readonly ariaLabel?: string;
  readonly navAriaLabel?: string;
  readonly locale?: string;
  readonly className?: string;
  readonly dataTestId?: string;
}

export interface VerticalAppBarSpec {
  readonly side: VerticalAppBarSide;
  readonly mode: VerticalAppBarMode;
  readonly elevated: boolean;
  readonly testId: string;
  readonly rootClass: string;
  readonly hasHeader: boolean;
  readonly hasFooter: boolean;
}

export interface VerticalAppBarRailCtx {
  readonly p: VerticalAppBarProps;
  readonly active: number;
  readonly s: VerticalAppBarSpec;
}

const resolveSide = (side?: VerticalAppBarSide): VerticalAppBarSide =>
  side === 'right' ? 'right' : 'left';

const resolveMode = (mode?: VerticalAppBarMode): VerticalAppBarMode =>
  mode === 'expanded' ? 'expanded' : 'compact';

function resolveClasses(spec: {
  readonly side: VerticalAppBarSide;
  readonly mode: VerticalAppBarMode;
  readonly elevated: boolean;
  readonly className?: string;
}): string {
  return [
    'vertical-app-bar_root',
    'override-vertical-app-bar',
    `vertical-app-bar_${spec.side}`,
    `vertical-app-bar_${spec.mode}`,
    spec.elevated ? 'vertical-app-bar_elevated' : '',
    spec.className ?? '',
  ]
    .filter(Boolean)
    .join(' ');
}

function resolveSpec(props: VerticalAppBarProps): VerticalAppBarSpec {
  const side = resolveSide(props.side);
  const mode = resolveMode(props.mode);
  const elevated = Boolean(props.elevated);
  return {
    side,
    mode,
    elevated,
    testId: props.dataTestId ?? 'vertical-app-bar',
    rootClass: resolveClasses({
      side,
      mode,
      elevated,
      className: props.className,
    }),
    hasHeader: Boolean(props.header),
    hasFooter: Boolean(props.footer),
  };
}

const resolveFallbackIndex = (defaultIndex?: number): number =>
  defaultIndex ?? 0;

function findSelectedIdIndex(
  items: readonly VerticalAppBarItem[] | undefined,
  selectedId: string | undefined
): number {
  if (!selectedId || !items) return -1;
  return items.findIndex((item) => item.id === selectedId);
}

function resolveActiveIndex(
  props: Pick<
    VerticalAppBarProps,
    'selectedIndex' | 'selectedId' | 'defaultIndex' | 'items'
  >
): number {
  if (props.selectedIndex !== undefined) return props.selectedIndex;
  const byId = findSelectedIdIndex(props.items, props.selectedId);
  return byId >= 0 ? byId : resolveFallbackIndex(props.defaultIndex);
}

const resolveIconName = (
  item: VerticalAppBarItem,
  isSelected: boolean
): string | undefined =>
  isSelected && item.selectedIcon ? item.selectedIcon : item.icon;

function resolveItemAria(item: VerticalAppBarItem): string | undefined {
  if (item.ariaLabel) return item.ariaLabel;
  return typeof item.label === 'string' ? item.label : undefined;
}

const resolveBadge = (
  badge: string | number | undefined
): string | undefined => (badge !== undefined ? String(badge) : undefined);

function invokeSelect(
  onSelect: VerticalAppBarProps['onSelect'],
  index: number,
  item: VerticalAppBarItem
): void {
  if (item.disabled || !onSelect) return;
  onSelect(index, item);
}

function resolveEntrySpec(
  ctx: VerticalAppBarRailCtx,
  item: VerticalAppBarItem,
  idx: number
) {
  const sel = ctx.active === idx;
  const disabled = Boolean(item.disabled);
  const isCompact = ctx.s.mode === 'compact';
  const orient: 'vertical' | 'horizontal' = isCompact
    ? 'vertical'
    : 'horizontal';
  return {
    sel,
    disabled,
    isCompact,
    showChip: isCompact && !disabled,
    orient,
    aria: resolveItemAria(item),
    badge: resolveBadge(item.badge),
    onClick: () => invokeSelect(ctx.p.onSelect, idx, item),
  };
}

export const verticalAppBarState = {
  resolveSide,
  resolveMode,
  resolveClasses,
  resolveSpec,
  resolveActiveIndex,
  resolveIconName,
  resolveItemAria,
  resolveBadge,
  invokeSelect,
  resolveEntrySpec,
} as const;
