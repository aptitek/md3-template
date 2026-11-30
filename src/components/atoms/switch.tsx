import { M3eIcon } from '@m3e/react/icon';
import { M3eSwitch, type SwitchIcons } from '@m3e/react/switch';
import type { ReactElement, ReactNode } from 'react';
import { cva } from 'styled-system/css';
import { Box } from 'styled-system/jsx';
import { DEFAULT_LOCALE } from '../../i18n/locales';
import { resolveA11yString } from '../../i18n/strings';

export type SwitchIconsMode = SwitchIcons;
export type SwitchInteraction = 'interactive' | 'disabled';

export type SwitchHandleBase = {
  readonly hasAttribute: (name: string) => boolean;
  readonly setAttribute: (name: string, value: string) => void;
  readonly replaceChildren: () => void;
  readonly insertAdjacentHTML: (position: InsertPosition, html: string) => void;
};

export type SwitchShadowRoot = {
  readonly querySelector: (selector: string) => SwitchHandleBase | null;
};

export type SwitchHost = {
  readonly shadowRoot: SwitchShadowRoot | null;
  readonly updateComplete: Promise<boolean>;
};

export type SwitchProps = {
  readonly id?: string;
  readonly name?: string;
  readonly value?: string;
  readonly checked?: boolean;
  readonly defaultChecked?: boolean;
  readonly interaction?: SwitchInteraction;
  readonly icons?: SwitchIconsMode;
  readonly icon?: string | ReactNode;
  readonly offIcon?: string | ReactNode;
  readonly ariaLabel?: string;
  readonly locale?: string;
  readonly dataTestId?: string;
  readonly onChange?: () => void;
};

type SwitchElement = ReactElement<{
  readonly ref?: (element: SwitchHost | null) => void;
}>;

const HANDLE_SLOTS_HTML = `<style>:host{--m3e-switch-selected-track-color:var(--theme-primary);--m3e-switch-selected-handle-color:var(--theme-on-primary);--m3e-switch-selected-hover-handle-color:var(--theme-on-primary);--m3e-switch-selected-focus-handle-color:var(--theme-on-primary);--m3e-switch-selected-pressed-handle-color:var(--theme-on-primary);--m3e-switch-selected-icon-color:var(--theme-primary);--m3e-switch-selected-hover-icon-color:var(--theme-primary);--m3e-switch-selected-focus-icon-color:var(--theme-primary);--m3e-switch-selected-pressed-icon-color:var(--theme-primary);--m3e-switch-unselected-track-color:var(--theme-surface-container-highest);--m3e-switch-track-outline-color:var(--theme-on-surface-variant);--m3e-switch-unselected-handle-color:var(--theme-on-surface-variant);--m3e-switch-unselected-hover-handle-color:var(--theme-on-surface);--m3e-switch-unselected-focus-handle-color:var(--theme-on-surface);--m3e-switch-unselected-pressed-handle-color:var(--theme-on-surface);--m3e-switch-unselected-icon-color:var(--theme-surface-container-lowest);--m3e-switch-unselected-hover-icon-color:var(--theme-surface-container-lowest);--m3e-switch-unselected-focus-icon-color:var(--theme-surface-container-lowest);--m3e-switch-unselected-pressed-icon-color:var(--theme-surface-container-lowest)}.icon{display:inline-grid;place-items:center;width:1em;height:1em;line-height:1;transform-origin:center}.icon.selected{--m3e-icon-size:var(--m3e-switch-selected-icon-size,16px)}.icon.unselected{--m3e-icon-size:var(--m3e-switch-unselected-icon-size,16px)}::slotted([slot]){display:inline-flex;align-items:center;justify-content:center;line-height:1}:host(:is(:state(--icons-none),:--icons-none)) .icon,:host(:is(:state(--icons-selected),:--icons-selected)) .icon.unselected{display:none!important}:host(:is(:state(--icons-selected),:--icons-selected)) .icon.selected{display:inline-grid!important;opacity:1;transform:scale(1);transition:color var(--motion-fast,150ms) var(--motion-ease),opacity var(--motion-fast,150ms) var(--motion-ease),transform var(--_switch-handle-position-effect,var(--motion-normal,250ms) var(--motion-ease))}:host(:is(:state(--icons-selected),:--icons-selected):not([checked])) .icon.selected{opacity:0;transform:scale(0)}:host(:is(:state(--icons-both),:--icons-both)) .icon{display:inline-grid!important;opacity:0;transform:scale(0);transition:color var(--motion-fast,150ms) var(--motion-ease),opacity var(--motion-fast,150ms) var(--motion-ease),transform var(--_switch-handle-position-effect,var(--motion-normal,250ms) var(--motion-ease))}:host(:is(:state(--icons-both),:--icons-both):not([checked])) .icon.unselected,:host(:is(:state(--icons-both),:--icons-both)[checked]) .icon.selected{opacity:1;transform:scale(1)}:host([aria-disabled="true"]:not([checked]):is(:state(--icons-both),:--icons-both)) .handle{--_switch-handle-inline-start:var(--m3e-switch-track-outline-width,2px);--_switch-handle-inline-end:calc(var(--m3e-switch-track-width,52px) - calc(var(--m3e-switch-track-outline-width,2px) * 3) - var(--m3e-switch-with-icon-handle-width,24px));--_switch-handle-height:var(--m3e-switch-with-icon-handle-height,24px)}</style><span class="icon unselected"><slot name="off-icon"></slot></span><span class="icon selected"><slot name="icon"></slot></span>`;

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

function upgradeHandleBase(base: SwitchHandleBase | null): void {
  if (!base || base.hasAttribute('data-slotted')) return;
  base.setAttribute('data-slotted', 'true');
  base.replaceChildren();
  base.insertAdjacentHTML('afterbegin', HANDLE_SLOTS_HTML);
}

function syncShadowHandle(root: SwitchShadowRoot | null): void {
  if (!root) return;
  upgradeHandleBase(root.querySelector('.handle .base'));
}

function attachSwitchSlots(element: SwitchHost | null): void {
  if (!element) return;
  syncShadowHandle(element.shadowRoot);
  void element.updateComplete.then(() => {
    syncShadowHandle(element.shadowRoot);
  });
}

function resolveDefaultIcons(hasOnIcon: boolean): SwitchIconsMode {
  return hasOnIcon ? 'selected' : 'none';
}

function resolveIconsMode(props: SwitchProps): SwitchIconsMode {
  if (props.offIcon) return 'both';
  return props.icons ?? resolveDefaultIcons(Boolean(props.icon));
}

function resolveSwitchAriaLabel(props: SwitchProps): string {
  if (props.ariaLabel) return props.ariaLabel;
  return resolveA11yString(props.locale ?? DEFAULT_LOCALE, 'switchLabel');
}

function renderHandleIcon(icon: string | ReactNode): ReactNode {
  if (typeof icon === 'string') {
    return <M3eIcon name={icon} aria-hidden="true" data-icon={icon} />;
  }
  return icon;
}

function renderHandleSlot(
  icon: string | ReactNode | undefined,
  slotName: 'icon' | 'off-icon'
): ReactNode {
  if (!icon) return null;
  return (
    <Box
      slot={slotName}
      display="inline-flex"
      aria-hidden="true"
      data-slot={slotName}
      data-testid={`switch-handle-${slotName}`}
    >
      {renderHandleIcon(icon)}
    </Box>
  );
}

export function Switch(props: SwitchProps): SwitchElement {
  const isChecked = props.checked ?? Boolean(props.defaultChecked);
  const isDisabled = props.interaction === 'disabled';
  const iconsMode = resolveIconsMode(props);
  const fullHandle = iconsMode === 'both';
  return (
    <M3eSwitch
      ref={attachSwitchSlots}
      id={props.id}
      name={props.name}
      value={props.value}
      checked={isChecked}
      disabled={isDisabled}
      icons={iconsMode}
      className={switchRecipe({ fullHandle })}
      aria-label={resolveSwitchAriaLabel(props)}
      data-checked={String(isChecked)}
      data-disabled={String(isDisabled)}
      data-icons={iconsMode}
      data-full-handle={String(fullHandle)}
      data-testid={props.dataTestId ?? 'me3-switch'}
      onChange={props.onChange}
    >
      {renderHandleSlot(props.icon, 'icon')}
      {renderHandleSlot(props.offIcon, 'off-icon')}
    </M3eSwitch>
  );
}
