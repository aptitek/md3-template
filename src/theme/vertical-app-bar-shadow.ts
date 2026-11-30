export interface VerticalAppBarBaseNode {
  readonly assignedElements?: (opts?: {
    readonly flatten?: boolean;
  }) => readonly unknown[];
  readonly classList?: {
    readonly toggle: (token: string, force?: boolean) => boolean | void;
  };
  readonly hasAttribute: (name: string) => boolean;
  readonly setAttribute: (name: string, value: string) => void;
  readonly replaceChildren: () => void;
  readonly insertAdjacentHTML: (position: InsertPosition, html: string) => void;
}

export interface VerticalAppBarShadowRoot {
  readonly querySelector: (selector: string) => VerticalAppBarBaseNode | null;
  readonly addEventListener?: (type: string, listener: () => void) => void;
  readonly removeEventListener?: (type: string, listener: () => void) => void;
}

export interface VerticalAppBarChildHost {
  readonly shadowRoot: VerticalAppBarShadowRoot | null;
  readonly updateComplete?: Promise<boolean>;
}

export interface VerticalAppBarHost {
  readonly shadowRoot: VerticalAppBarShadowRoot | null;
  readonly updateComplete: Promise<boolean>;
  readonly setAttribute: (name: string, value: string) => void;
  readonly querySelectorAll?: (
    selector: string
  ) => Iterable<VerticalAppBarChildHost>;
}

export interface ScrollEnvironment {
  readonly getScrollY?: () => number;
  readonly getDocScrollTop?: () => number;
  readonly addEventListener?: (
    type: string,
    listener: () => void,
    options?: { readonly passive?: boolean }
  ) => void;
  readonly removeEventListener?: (type: string, listener: () => void) => void;
}

const SHADOW_HTML = `<style data-vertical-app-bar="true">:host{display:block;position:sticky;inset-block-start:0;z-index:50;overflow:visible;block-size:var(--vertical-app-bar-height,100%);min-block-size:100%;box-sizing:border-box;flex:none;--m3e-app-bar-container-color:var(--theme-surface);--m3e-app-bar-container-color-on-scroll:var(--theme-surface-container-lowest);--m3e-nav-bar-container-color:transparent;--m3e-nav-item-active-container-color:var(--theme-primary);--m3e-nav-item-active-icon-color:var(--theme-on-primary);--m3e-nav-item-active-label-text-color:var(--theme-on-surface);--m3e-nav-item-active-hover-state-layer-color:var(--theme-on-primary);--m3e-nav-item-active-focus-state-layer-color:var(--theme-on-primary);--m3e-nav-item-active-pressed-state-layer-color:var(--theme-on-primary);--m3e-nav-item-inactive-icon-color:var(--theme-on-surface-variant);--m3e-nav-item-inactive-label-text-color:var(--theme-on-surface-variant);--m3e-nav-item-inactive-hover-state-layer-color:var(--theme-on-surface);--m3e-nav-item-inactive-focus-state-layer-color:var(--theme-on-surface);--m3e-nav-item-inactive-pressed-state-layer-color:var(--theme-on-surface);--m3e-icon-button-standard-unselected-icon-color:var(--theme-on-surface-variant);--m3e-icon-button-standard-hover-state-layer-color:var(--theme-on-surface);--m3e-badge-container-color:var(--theme-error);--m3e-badge-color:var(--theme-on-error)}:host([data-mode="compact"]){inline-size:var(--vertical-app-bar-compact-width,80px)}:host([data-mode="expanded"]){inline-size:var(--vertical-app-bar-expanded-width,236px)}:host([data-side="left"]){inset-inline-start:0;inset-inline-end:auto}:host([data-side="right"]){inset-inline-start:auto;inset-inline-end:0}.base{block-size:100%;min-block-size:100%;inline-size:100%;overflow:visible}.wrapper{box-sizing:border-box;display:flex;flex-direction:column;align-items:stretch!important;justify-content:space-between;block-size:100%;min-block-size:100%;inline-size:100%;padding:0!important;overflow:visible;background-color:var(--m3e-app-bar-container-color,var(--theme-surface));color:var(--theme-on-surface);border-inline-end:1px solid transparent;border-inline-start:1px solid transparent;transition:background-color var(--motion-fast,150ms) var(--motion-ease),box-shadow var(--motion-fast,150ms) var(--motion-ease),border-color var(--motion-fast,150ms) var(--motion-ease)}:host([data-side="left"]) .wrapper{border-inline-end-color:var(--theme-outline-variant)}:host([data-side="right"]) .wrapper{border-inline-start-color:var(--theme-outline-variant)}.wrapper.on-scroll,:host([data-elevated="true"]) .wrapper,:host([data-scrolled="true"]) .wrapper{background-color:var(--m3e-app-bar-container-color-on-scroll,var(--theme-surface-container-lowest));box-shadow:0 8px 22px -4px color-mix(in srgb,var(--theme-scrim) 28%,transparent),0 2px 8px -2px color-mix(in srgb,var(--theme-scrim) 16%,transparent)}.top-section{box-sizing:border-box;inline-size:100%;flex:none;display:none;flex-direction:column;align-items:stretch;justify-content:center;padding-block-start:var(--vertical-app-bar-top-padding,16px);padding-block-end:8px;padding-inline:var(--vertical-app-bar-padding-inline,12px)}.top-section.has-content,:host([data-has-header="true"]) .top-section{display:flex}.middle-section{box-sizing:border-box;inline-size:100%;flex:1 1 auto;display:flex;flex-direction:column;align-items:stretch;justify-content:flex-start;min-block-size:0;overflow:visible}.bottom-section{box-sizing:border-box;inline-size:100%;flex:none;display:none;flex-direction:column;align-items:stretch;justify-content:flex-end;padding-block-start:8px;padding-block-end:var(--vertical-app-bar-bottom-padding,16px);padding-inline:var(--vertical-app-bar-padding-inline,12px);gap:var(--vertical-app-bar-bottom-gap,10px)}.bottom-section.has-content,:host([data-has-footer="true"]) .bottom-section{display:flex}@media (max-width:599px){:host,:host([data-mode="compact"]),:host([data-mode="expanded"]){inline-size:100%;block-size:auto;min-block-size:64px}.wrapper{flex-direction:row;align-items:center!important;min-block-size:64px;padding-inline:12px!important;border-inline-start:none;border-inline-end:none;border-block-end:1px solid var(--theme-outline-variant)}.top-section,.bottom-section{inline-size:auto;flex-direction:row;padding-block:0;padding-inline:4px}.middle-section{inline-size:auto;flex-direction:row;align-items:center;block-size:100%}}@media (prefers-reduced-motion:reduce){.wrapper{transition:none}}</style><div class="wrapper" part="base"><div class="top-section" part="top"><slot name="header"></slot><slot name="leading"></slot></div><div class="middle-section" part="middle"><slot></slot></div><div class="bottom-section" part="bottom"><slot name="footer"></slot><slot name="trailing"></slot></div></div>`;

const NAV_ITEM_STYLE_HTML = `<style data-vertical-nav-item="true">:host(:is(:state(--vertical),:--vertical)) .label{display:none}:host(:is(:state(--vertical),:--vertical)) .base{row-gap:0}:host(:is(:state(--horizontal),:--horizontal)){inline-size:100%!important;max-inline-size:100%!important}:host(:is(:state(--horizontal),:--horizontal)) .outer,:host(:is(:state(--horizontal),:--horizontal)) .inner{inline-size:100%!important;margin-inline:0!important}:host(:is(:state(--horizontal),:--horizontal)) m3e-collapsible{flex:1 1 auto;min-inline-size:0}</style>`;

const readAssignedList = (
  slot: VerticalAppBarBaseNode
): readonly unknown[] | undefined =>
  slot.assignedElements ? slot.assignedElements({ flatten: true }) : undefined;

const countSlotElements = (slot: VerticalAppBarBaseNode | null): number => {
  const list = slot ? readAssignedList(slot) : undefined;
  return list ? list.length : 0;
};

function toggleClassToken(
  node: VerticalAppBarBaseNode | null,
  token: string,
  active: boolean
): void {
  if (!node || !node.classList) return;
  node.classList.toggle(token, active);
}

function syncSlots(root: VerticalAppBarShadowRoot | null): void {
  if (!root) return;
  const top =
    countSlotElements(root.querySelector('slot[name="header"]')) +
    countSlotElements(root.querySelector('slot[name="leading"]'));
  const bottom =
    countSlotElements(root.querySelector('slot[name="footer"]')) +
    countSlotElements(root.querySelector('slot[name="trailing"]'));
  toggleClassToken(root.querySelector('.top-section'), 'has-content', top > 0);
  toggleClassToken(
    root.querySelector('.bottom-section'),
    'has-content',
    bottom > 0
  );
}

function upgradeBase(base: VerticalAppBarBaseNode | null): boolean {
  if (!base || base.hasAttribute('data-vertical-slotted')) return false;
  base.setAttribute('data-vertical-slotted', 'true');
  base.replaceChildren();
  base.insertAdjacentHTML('afterbegin', SHADOW_HTML);
  return true;
}

function upgradeNavItemOuter(outer: VerticalAppBarBaseNode | null): void {
  if (!outer || outer.hasAttribute('data-vertical-item-styled')) return;
  outer.setAttribute('data-vertical-item-styled', 'true');
  outer.insertAdjacentHTML('beforebegin', NAV_ITEM_STYLE_HTML);
}

function syncSingleNavItem(item: VerticalAppBarChildHost): void {
  const apply = () =>
    upgradeNavItemOuter(
      item.shadowRoot ? item.shadowRoot.querySelector('.outer') : null
    );
  apply();
  if (item.updateComplete) void item.updateComplete.then(apply);
}

function syncNavItems(host: VerticalAppBarHost): void {
  if (!host.querySelectorAll) return;
  Array.from(host.querySelectorAll('m3e-nav-item')).forEach(syncSingleNavItem);
}

function bindSlotChange(
  root: VerticalAppBarShadowRoot,
  listener: () => void
): void {
  if (!root.addEventListener) return;
  root.addEventListener('slotchange', listener);
}

function syncShadow(root: VerticalAppBarShadowRoot | null): void {
  if (!root) return;
  const upgraded = upgradeBase(root.querySelector('.base'));
  syncSlots(root);
  if (upgraded) bindSlotChange(root, () => syncSlots(root));
}

const readBrowserScrollY = (): number =>
  globalThis.window ? globalThis.window.scrollY : 0;

const readBrowserDocTop = (): number =>
  globalThis.document ? globalThis.document.documentElement.scrollTop : 0;

function getDefaultScrollEnv(): ScrollEnvironment {
  const win = globalThis.window;
  return {
    getScrollY: readBrowserScrollY,
    getDocScrollTop: readBrowserDocTop,
    addEventListener: win ? win.addEventListener.bind(win) : undefined,
    removeEventListener: win ? win.removeEventListener.bind(win) : undefined,
  };
}

const callOffsetReader = (reader?: () => number): number =>
  reader ? reader() : 0;

function resolveScrollOffset(env?: ScrollEnvironment): number {
  const target = env ?? getDefaultScrollEnv();
  const winY = callOffsetReader(target.getScrollY);
  return winY > 0 ? winY : callOffsetReader(target.getDocScrollTop);
}

function applyScrollElevation(
  host: VerticalAppBarHost,
  isScrolled: boolean
): void {
  host.setAttribute('data-scrolled', String(isScrolled));
  const wrapper = host.shadowRoot
    ? host.shadowRoot.querySelector('.wrapper')
    : null;
  toggleClassToken(wrapper, 'on-scroll', isScrolled);
}

function subscribeWindowScroll(
  target: ScrollEnvironment,
  sync: () => void
): (() => void) | undefined {
  if (!target.addEventListener) return undefined;
  target.addEventListener('scroll', sync, { passive: true });
  return () => {
    if (target.removeEventListener) target.removeEventListener('scroll', sync);
  };
}

function bindHostScrollSync(
  host: VerticalAppBarHost,
  env?: ScrollEnvironment
): (() => void) | undefined {
  const target = env ?? getDefaultScrollEnv();
  const sync = () =>
    applyScrollElevation(host, resolveScrollOffset(target) > 0);
  sync();
  return subscribeWindowScroll(target, sync);
}

function attachScroll(
  host: VerticalAppBarHost | null,
  htmlFor?: string,
  env?: ScrollEnvironment
): (() => void) | undefined {
  if (!host || Boolean(htmlFor)) return undefined;
  return bindHostScrollSync(host, env);
}

function mount(
  host: VerticalAppBarHost | null,
  htmlFor?: string,
  env?: ScrollEnvironment
): (() => void) | undefined {
  if (!host) return undefined;
  syncShadow(host.shadowRoot);
  syncNavItems(host);
  const cleanup = attachScroll(host, htmlFor, env);
  void host.updateComplete.then(() => {
    syncShadow(host.shadowRoot);
    syncNavItems(host);
    if (!htmlFor) applyScrollElevation(host, resolveScrollOffset(env) > 0);
  });
  return cleanup;
}

export const verticalAppBarShadow = {
  SHADOW_HTML,
  NAV_ITEM_STYLE_HTML,
  syncSlots,
  upgradeBase,
  syncNavItems,
  syncShadow,
  resolveScrollOffset,
  applyScrollElevation,
  attachScroll,
  mount,
} as const;
