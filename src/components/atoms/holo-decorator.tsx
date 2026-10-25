import type { ReactElement, ReactNode } from 'react';
import { Box } from 'styled-system/jsx';

export type HoloDecoratorType = 'text' | 'image';

export interface HoloRect {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

export interface HoloCardHost {
  readonly getBoundingClientRect: () => HoloRect;
}

export interface HoloHost extends HoloCardHost {
  readonly style: { readonly setProperty: (k: string, v: string) => void };
  readonly closest: (selector: string) => HoloCardHost | null;
}

declare global {
  interface ResizeObserver {
    observe(target: HoloCardHost): void;
  }
}

export interface HoloDecoratorProps {
  readonly id?: string;
  readonly children: ReactNode;
  readonly active?: boolean;
  readonly type?: HoloDecoratorType;
  readonly maskUrl?: string;
  readonly maskSize?: 'contain' | 'cover' | string;
  readonly className?: string;
  readonly dataTestId?: string;
}

type HoloDecoratorElement = ReactElement<{
  readonly ref?: (el: HoloHost | null) => (() => void) | undefined;
}>;

const CARD_SELECTOR = '.physics-card,.physic-card,.flip-card';

function formatMaskUrl(maskUrl: string): string {
  if (maskUrl.includes('url(') || maskUrl.includes('-gradient')) return maskUrl;
  return `url("${maskUrl}")`;
}

function applyMaskVars(el: HoloHost, p: HoloDecoratorProps): void {
  el.style.setProperty('--holo-mask-size', p.maskSize ?? 'contain');
  if (!p.maskUrl) return;
  el.style.setProperty('--holo-mask-url', formatMaskUrl(p.maskUrl));
}

function syncCardOffsets(el: HoloHost, card: HoloCardHost): void {
  const er = el.getBoundingClientRect();
  const cr = card.getBoundingClientRect();
  el.style.setProperty('--holo-bg-size-x', `${cr.width}px`);
  el.style.setProperty('--holo-bg-size-y', `${cr.height}px`);
  el.style.setProperty('--holo-offset-x', `${er.left - cr.left}px`);
  el.style.setProperty('--holo-offset-y', `${er.top - cr.top}px`);
}

function observeCard(
  el: HoloHost,
  card: HoloCardHost
): (() => void) | undefined {
  syncCardOffsets(el, card);
  if (typeof ResizeObserver === 'undefined') return undefined;
  const obs = new ResizeObserver(() => syncCardOffsets(el, card));
  obs.observe(card);
  obs.observe(el);
  return () => obs.disconnect();
}

function initHoloDecorator(
  el: HoloHost | null,
  p: HoloDecoratorProps
): (() => void) | undefined {
  if (!el) return undefined;
  applyMaskVars(el, p);
  const card = el.closest(CARD_SELECTOR);
  return card ? observeCard(el, card) : undefined;
}

function resolveHoloClass(
  type?: HoloDecoratorType,
  className?: string
): string {
  const mode =
    type === 'image' ? 'holo-decorator_image' : 'holo-decorator_text';
  return className ? `${mode} ${className}` : mode;
}

export function HoloDecorator(props: HoloDecoratorProps): HoloDecoratorElement {
  if (props.active === false) return <>{props.children}</>;
  return (
    <Box
      ref={(el) => initHoloDecorator(el, props)}
      id={props.id}
      className={resolveHoloClass(props.type, props.className)}
      data-testid={props.dataTestId ?? 'holo-decorator'}
    >
      {props.children}
    </Box>
  );
}
