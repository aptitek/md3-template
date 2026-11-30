const WIDTHS = { none: 0, thin: 1, medium: 2, thick: 3, heavy: 4 } as const;
const SHAPE_SELECTOR =
  ':host([data-shape="$1"]) .base,:host([data-shape="$1"]) .wrapper';
const PROP_CSS = `<style data-hold-property="true">@property --hold-angle{syntax:"<angle>";initial-value:0deg;inherits:true}</style>`;
const SHADOW_BORDER_CSS = `@property --hold-angle{syntax:"<angle>";initial-value:0deg;inherits:true}:host{--m3e-filled-button-container-color:var(--theme-primary);--m3e-filled-button-label-text-color:var(--theme-on-primary);--m3e-filled-button-icon-color:var(--theme-on-primary);--m3e-tonal-button-container-color:var(--theme-secondary-container);--m3e-tonal-button-label-text-color:var(--theme-on-secondary-container);--m3e-tonal-button-icon-color:var(--theme-on-secondary-container);--m3e-elevated-button-container-color:var(--theme-surface-container-low);--m3e-elevated-button-label-text-color:var(--theme-on-surface);--m3e-elevated-button-icon-color:var(--theme-on-surface);--m3e-outlined-button-label-text-color:var(--theme-on-surface);--m3e-outlined-button-icon-color:var(--theme-on-surface);--m3e-outlined-button-outline-color:var(--theme-outline);--m3e-text-button-label-text-color:var(--theme-on-surface);--m3e-text-button-icon-color:var(--theme-on-surface);--m3e-button-disabled-container-color:var(--theme-surface-variant);--m3e-button-disabled-label-text-color:var(--theme-on-surface);--m3e-button-disabled-icon-color:var(--theme-on-surface);--_hold-bg:var(--theme-primary);--_hold-rest:color-mix(in srgb,var(--theme-outline) 28%,transparent)}:host([variant="tonal"]){--_hold-bg:var(--theme-secondary-container)}:host([variant="elevated"]){--_hold-bg:var(--theme-surface-container-low)}:host([variant="outlined"]){--_hold-bg:var(--hold-surface-color,var(--theme-surface));--_hold-rest:var(--theme-outline)}:host([variant="text"]){--_hold-bg:var(--hold-surface-color,var(--theme-surface))}.elevation,.state-layer,.ripple{display:none!important}.base{position:relative;overflow:hidden!important;box-sizing:border-box!important;padding:var(--hold-border-width,3px)!important;outline:none!important;border-radius:9999px!important;background:transparent!important;transition:clip-path 350ms var(--motion-ease),border-radius 350ms var(--motion-ease)!important}.base::before{--hold-angle:0deg;content:"";position:absolute;top:50%;left:50%;width:500%;aspect-ratio:1/1;transform:translate(-50%,-50%) scaleY(0.22);pointer-events:none;background-image:conic-gradient(from 0deg,var(--hold-border-color,var(--theme-secondary)) var(--hold-angle,0deg),var(--_hold-rest,transparent) 0deg);transition:--hold-angle var(--hold-retract-duration,350ms) cubic-bezier(0.34,1.3,0.64,1)!important}:host(:not([data-shape="rounded"])) .base{padding:calc(var(--hold-border-width,3px) * 1.5) calc(var(--hold-border-width,3px) * 2.5)!important;border-radius:0px!important}:host([data-holding="true"]) .base::before{--hold-angle:360deg;transition:--hold-angle var(--hold-duration,1000ms) linear!important}:host([data-completed="true"]) .base::before{--hold-angle:360deg}.wrapper{position:relative;z-index:1;box-sizing:border-box;width:100%;height:100%;border-radius:inherit;background-color:var(--_hold-bg,var(--theme-primary));transition:clip-path 350ms var(--motion-ease),border-radius 350ms var(--motion-ease),background-color var(--motion-fast,150ms) var(--motion-ease)!important}`;

export type HoldButtonBorderWidth = keyof typeof WIDTHS | number;

export type HoldButtonBase = {
  readonly hasAttribute: (name: string) => boolean;
  readonly setAttribute: (name: string, value: string) => void;
  readonly insertAdjacentHTML: (position: InsertPosition, html: string) => void;
};

export type HoldButtonHost = {
  readonly getAttribute: (attrName: string) => string | null;
  readonly shadowRoot: {
    readonly querySelector: (selector: string) => HoldButtonBase | null;
  } | null;
  readonly setAttribute: (attrName: string, attrValue: string) => void;
  readonly updateComplete: Promise<boolean>;
  readonly style: { readonly setProperty: (prop: string, val: string) => void };
};

export type HoldButtonEvent = {
  readonly key?: string;
  readonly repeat?: boolean;
  readonly button?: number;
  readonly currentTarget?: HoldButtonHost | null;
  readonly preventDefault?: () => void;
};

export const resolveHoldBorderPx = (width?: HoldButtonBorderWidth): number =>
  typeof width === 'number' ? Math.max(0, width) : WIDTHS[width ?? 'thick'];

function buildShapeStyleTag(): string {
  globalThis.document?.head.insertAdjacentHTML('beforeend', PROP_CSS);
  const shapeCtor = globalThis.customElements?.get('m3e-shape');
  const styles = [
    Reflect.get(Object(Reflect.get(Object(shapeCtor), 'styles')), 1),
  ].flat();
  const shapeCss = styles
    .join('')
    .replaceAll(/:host\(\[name="([^"]+)"\]\) \.wrapper/g, SHAPE_SELECTOR);
  return `<style data-hold-border="true">${SHADOW_BORDER_CSS}${shapeCss}</style>`;
}

export function syncHoldButtonShadowBase(
  base: HoldButtonBase | null | undefined
): void {
  if (!base || base.hasAttribute('data-hold-border')) return;
  base.setAttribute('data-hold-border', 'true');
  base.insertAdjacentHTML('afterbegin', buildShapeStyleTag());
}
