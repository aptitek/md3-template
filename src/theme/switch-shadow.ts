import type { SwitchIcons } from '@m3e/react/switch';
import type { ReactNode } from 'react';

export type SwitchIconsMode = SwitchIcons;
export type SwitchInteraction = 'interactive' | 'disabled';
export type SwitchSize = 'medium' | 'large';

export type SwitchProps = {
  readonly id?: string;
  readonly name?: string;
  readonly value?: string;
  readonly checked?: boolean;
  readonly defaultChecked?: boolean;
  readonly interaction?: SwitchInteraction;
  readonly icons?: SwitchIconsMode;
  readonly size?: SwitchSize;
  readonly icon?: string | ReactNode;
  readonly offIcon?: string | ReactNode;
  readonly handleContent?: ReactNode;
  readonly background?: ReactNode;
  readonly ariaLabel?: string;
  readonly locale?: string;
  readonly dataTestId?: string;
  readonly onChange?: () => void;
};

export type SwitchHandleBase = {
  readonly hasAttribute: (name: string) => boolean;
  readonly setAttribute: (name: string, value: string) => void;
  readonly replaceChildren: () => void;
  readonly insertAdjacentHTML: (position: InsertPosition, html: string) => void;
};

export type SwitchShadowRoot = {
  readonly querySelector: (selector: string) => SwitchHandleBase | null;
};

export type SwitchAnimatedNode = {
  readonly setAttribute: (name: string, value: string) => void;
};

export type SwitchHost = {
  readonly shadowRoot: SwitchShadowRoot | null;
  readonly updateComplete: Promise<boolean>;
  readonly checked?: boolean;
  readonly hasAttribute?: (name: string) => boolean;
  readonly setAttribute?: (name: string, value: string) => void;
  readonly addEventListener?: (type: string, listener: () => void) => void;
  readonly querySelectorAll?: (
    selector: string
  ) => Iterable<SwitchAnimatedNode>;
};

const HANDLE_STYLE_RULES = [
  ':host{--m3e-switch-selected-track-color:var(--theme-primary);--m3e-switch-selected-handle-color:var(--theme-on-primary);--m3e-switch-selected-hover-handle-color:var(--theme-on-primary);--m3e-switch-selected-focus-handle-color:var(--theme-on-primary);--m3e-switch-selected-pressed-handle-color:var(--theme-on-primary);--m3e-switch-selected-icon-color:var(--theme-primary);--m3e-switch-selected-hover-icon-color:var(--theme-primary);--m3e-switch-selected-focus-icon-color:var(--theme-primary);--m3e-switch-selected-pressed-icon-color:var(--theme-primary);--m3e-switch-unselected-track-color:var(--theme-surface-container-highest);--m3e-switch-track-outline-color:var(--theme-on-surface-variant);--m3e-switch-unselected-handle-color:var(--theme-on-surface-variant);--m3e-switch-unselected-hover-handle-color:var(--theme-on-surface);--m3e-switch-unselected-focus-handle-color:var(--theme-on-surface);--m3e-switch-unselected-pressed-handle-color:var(--theme-on-surface);--m3e-switch-unselected-icon-color:var(--theme-surface-container-lowest);--m3e-switch-unselected-hover-icon-color:var(--theme-surface-container-lowest);--m3e-switch-unselected-focus-icon-color:var(--theme-surface-container-lowest);--m3e-switch-unselected-pressed-icon-color:var(--theme-surface-container-lowest)}',
  '.icon{display:inline-grid;place-items:center;width:1em;height:1em;line-height:1;transform-origin:center}',
  '.icon.selected{--m3e-icon-size:var(--m3e-switch-selected-icon-size,16px)}',
  '.icon.unselected{--m3e-icon-size:var(--m3e-switch-unselected-icon-size,16px)}',
  '::slotted([slot]){display:inline-flex;align-items:center;justify-content:center;line-height:1}',
  ':host(:is(:state(--icons-none),:--icons-none)) .icon,:host(:is(:state(--icons-selected),:--icons-selected)) .icon.unselected{display:none!important}',
  ':host(:is(:state(--icons-selected),:--icons-selected)) .icon.selected{display:inline-grid!important;opacity:1;transform:scale(1);transition:color var(--motion-fast,150ms) var(--motion-ease),opacity var(--motion-fast,150ms) var(--motion-ease),transform var(--_switch-handle-position-effect,var(--motion-normal,250ms) var(--motion-ease))}',
  ':host(:is(:state(--icons-selected),:--icons-selected):not([checked])) .icon.selected{opacity:0;transform:scale(0)}',
  ':host(:is(:state(--icons-both),:--icons-both)) .icon{display:inline-grid!important;opacity:0;transform:scale(0);transition:color var(--motion-fast,150ms) var(--motion-ease),opacity var(--motion-fast,150ms) var(--motion-ease),transform var(--_switch-handle-position-effect,var(--motion-normal,250ms) var(--motion-ease))}',
  ':host(:is(:state(--icons-both),:--icons-both):not([checked])) .icon.unselected,:host(:is(:state(--icons-both),:--icons-both)[checked]) .icon.selected{opacity:1;transform:scale(1)}',
  ':host([aria-disabled="true"]:not([checked]):is(:state(--icons-both),:--icons-both)) .handle{--_switch-handle-inline-start:var(--m3e-switch-track-outline-width,2px);--_switch-handle-inline-end:calc(var(--m3e-switch-track-width,52px) - calc(var(--m3e-switch-track-outline-width,2px) * 3) - var(--m3e-switch-with-icon-handle-width,24px));--_switch-handle-height:var(--m3e-switch-with-icon-handle-height,24px)}',
  '.track-bg{position:absolute;inset:0;border-radius:inherit;overflow:hidden;pointer-events:none;z-index:0}',
  '.track-bg ::slotted([slot="background"]){position:absolute;inset:0;width:100%;height:100%;display:block}',
  '.handle{z-index:1}',
  ':host([data-has-background="true"]) .track{overflow:hidden;background-color:transparent!important;border-color:color-mix(in srgb,var(--theme-outline) 42%,transparent)!important;box-shadow:inset 0 2px 6px color-mix(in srgb,var(--theme-shadow) 32%,transparent)}',
  '.handle-custom{display:none;grid-area:1/1;place-items:center}',
  ':host([data-has-handle-content="true"]) .handle-custom{display:inline-grid;width:var(--m3e-switch-selected-handle-width,24px);height:var(--m3e-switch-selected-handle-height,24px);border-radius:inherit}',
  ':host([data-has-handle-content="true"]) .base{contain:none}',
  ':host([data-has-handle-content="true"]) .handle::before{background-color:transparent!important}',
  ':host([data-has-handle-content="true"]) .handle-custom ::slotted([slot="handle"]){width:100%;height:100%;display:inline-flex;align-items:center;justify-content:center}',
].join('');

const HANDLE_SLOTS_HTML = `<style>${HANDLE_STYLE_RULES}</style><span class="icon unselected"><slot name="off-icon"></slot></span><span class="icon selected"><slot name="icon"></slot></span><span class="handle-custom"><slot name="handle"></slot></span>`;

const TRACK_BG_SLOT_HTML =
  '<div class="track-bg" aria-hidden="true"><slot name="background"></slot></div>';

function upgradeHandleBase(base: SwitchHandleBase | null): void {
  if (!base || base.hasAttribute('data-slotted')) return;
  base.setAttribute('data-slotted', 'true');
  base.replaceChildren();
  base.insertAdjacentHTML('afterbegin', HANDLE_SLOTS_HTML);
}

function upgradeTrackBackground(track: SwitchHandleBase | null): void {
  if (!track || track.hasAttribute('data-bg-slotted')) return;
  track.setAttribute('data-bg-slotted', 'true');
  track.insertAdjacentHTML('afterbegin', TRACK_BG_SLOT_HTML);
}

function syncShadowSwitch(root: SwitchShadowRoot | null): void {
  if (!root) return;
  upgradeHandleBase(root.querySelector('.handle .base'));
  upgradeTrackBackground(root.querySelector('.track'));
}

function syncDecoratorChildren(element: SwitchHost): void {
  const nodes = element.querySelectorAll?.('.anim_decorator');
  if (!nodes) return;
  const active = String(Boolean(element.checked));
  Array.from(nodes).map((node) => node.setAttribute('data-active', active));
}

function markSyncBound(element: SwitchHost): void {
  element.setAttribute?.('data-anim-sync', 'true');
}

function isSyncBound(element: SwitchHost): boolean {
  return Boolean(element.hasAttribute?.('data-anim-sync'));
}

function bindDecoratorSync(element: SwitchHost): void {
  if (!element.addEventListener || isSyncBound(element)) return;
  markSyncBound(element);
  element.addEventListener('change', () => syncDecoratorChildren(element));
}

function attachSwitchSlots(element: SwitchHost | null): void {
  if (!element) return;
  syncShadowSwitch(element.shadowRoot);
  bindDecoratorSync(element);
  void element.updateComplete.then(() => {
    syncShadowSwitch(element.shadowRoot);
  });
}

export const switchShadow = {
  attachSwitchSlots,
  syncShadowSwitch,
};
