import { M3eIcon } from '@m3e/react/icon';
import { M3eSwitch } from '@m3e/react/switch';
import type { ReactElement, ReactNode } from 'react';
import { cva } from 'styled-system/css';
import { Box } from 'styled-system/jsx';
import { DEFAULT_LOCALE } from '../../i18n/locales';
import { resolveA11yString } from '../../i18n/strings';
import {
  switchShadow,
  type SwitchHost,
  type SwitchIconsMode,
  type SwitchInteraction,
  type SwitchProps,
  type SwitchSize,
} from '../../theme/switch-shadow';

export type { SwitchIconsMode, SwitchInteraction, SwitchProps, SwitchSize };

type SwitchElement = ReactElement<{
  readonly ref?: (element: SwitchHost | null) => void;
}>;

const switchRecipe = cva({
  base: {
    position: 'relative',
    display: 'inline-flex',
    '--m3e-icon-size': 'var(--spacing-md)',
  },
  variants: {
    fullHandle: {
      true: {
        '--m3e-switch-unselected-handle-width': 'var(--spacing-lg)',
        '--m3e-switch-unselected-handle-height': 'var(--spacing-lg)',
        '--m3e-switch-pressed-handle-width': 'var(--spacing-lg)',
      },
    },
  },
  defaultVariants: { fullHandle: false },
});

function attachSwitchRef(element: SwitchHost | null): void {
  switchShadow.attachSwitchSlots(element);
}

function resolveFallbackIcons(props: SwitchProps): SwitchIconsMode {
  return props.icon ? 'selected' : 'none';
}

function resolveNativeIconsMode(props: SwitchProps): SwitchIconsMode {
  if (props.offIcon) return 'both';
  return props.icons ?? resolveFallbackIcons(props);
}

function resolveIconsMode(props: SwitchProps): SwitchIconsMode {
  return props.handleContent ? 'none' : resolveNativeIconsMode(props);
}

function resolveSwitchAriaLabel(props: SwitchProps): string {
  return (
    props.ariaLabel ??
    resolveA11yString(props.locale ?? DEFAULT_LOCALE, 'switchLabel')
  );
}

function resolveSwitchDefaults(props: SwitchProps): {
  readonly isChecked: boolean;
  readonly size: SwitchSize;
} {
  return {
    isChecked: props.checked ?? Boolean(props.defaultChecked),
    size: props.size ?? 'medium',
  };
}

function resolveSwitchClass(fullHandle: boolean, size: SwitchSize): string {
  const base = switchRecipe({ fullHandle });
  return size === 'large' ? `${base} switch_large` : base;
}

function resolveSwitchState(props: SwitchProps) {
  const iconsMode = resolveIconsMode(props);
  const hasHandleContent = Boolean(props.handleContent);
  const fullHandle = iconsMode === 'both' || hasHandleContent;
  const { isChecked, size } = resolveSwitchDefaults(props);
  return {
    isChecked,
    isDisabled: props.interaction === 'disabled',
    iconsMode,
    fullHandle,
    size,
    className: resolveSwitchClass(fullHandle, size),
    hasBackground: Boolean(props.background),
    hasHandleContent,
    testId: props.dataTestId ?? 'me3-switch',
  };
}

function renderSlot(
  content: ReactNode | undefined,
  slotName: 'icon' | 'off-icon' | 'background' | 'handle',
  testId: string
): ReactNode {
  if (!content) return null;
  const child =
    typeof content === 'string' ? (
      <M3eIcon name={content} aria-hidden="true" data-icon={content} />
    ) : (
      content
    );
  return (
    <Box
      slot={slotName}
      aria-hidden="true"
      data-slot={slotName}
      data-testid={testId}
    >
      {child}
    </Box>
  );
}

function renderSwitchSlots(props: SwitchProps): ReactNode {
  return (
    <>
      {renderSlot(props.background, 'background', 'switch-background')}
      {renderSlot(props.handleContent, 'handle', 'switch-handle-content')}
      {renderSlot(props.icon, 'icon', 'switch-handle-icon')}
      {renderSlot(props.offIcon, 'off-icon', 'switch-handle-off-icon')}
    </>
  );
}

export function Switch(props: SwitchProps): SwitchElement {
  const s = resolveSwitchState(props);
  return (
    <M3eSwitch
      ref={attachSwitchRef}
      id={props.id}
      name={props.name}
      value={props.value}
      checked={s.isChecked}
      disabled={s.isDisabled}
      icons={s.iconsMode}
      className={s.className}
      aria-label={resolveSwitchAriaLabel(props)}
      data-checked={String(s.isChecked)}
      data-disabled={String(s.isDisabled)}
      data-icons={s.iconsMode}
      data-size={s.size}
      data-full-handle={String(s.fullHandle)}
      data-has-background={String(s.hasBackground)}
      data-has-handle-content={String(s.hasHandleContent)}
      data-testid={s.testId}
      onChange={props.onChange}
    >
      {renderSwitchSlots(props)}
    </M3eSwitch>
  );
}
