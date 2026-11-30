import type { ReactNode } from 'react';
import { type AccordeonMode, syncAccordeonMeshHost } from './accordeon-mesh';

export type AccordeonHost = {
  readonly style: { readonly setProperty: (k: string, v: string) => void };
  readonly getAttribute: (name: string) => string | null;
  readonly setAttribute: (name: string, value: string) => void;
};

export type AccordeonKeyEvent = {
  readonly key: string;
  readonly currentTarget?: AccordeonHost | null;
  readonly preventDefault: () => void;
};

export type AccordeonProps = {
  readonly id?: string;
  readonly children?: ReactNode;
  readonly mode?: AccordeonMode;
  readonly forceFallback?: boolean;
  readonly folds?: number;
  readonly panels?: number;
  readonly isFolded?: boolean;
  readonly defaultFolded?: boolean;
  readonly onToggle?: (isFolded: boolean) => void;
  readonly maxAngle?: number;
  readonly perspective?: number;
  readonly depth?: number;
  readonly radius?: number;
  readonly segments?: number;
  readonly ariaLabel?: string;
  readonly locale?: string;
  readonly dataTestId?: string;
};

function toEvenCount(mult: number, n?: number): number | null {
  const val = n ?? 0;
  if (!(val > 0)) return null;
  const scaled = Math.floor(val) * mult;
  return Math.max(2, scaled + (scaled % 2));
}

function resolveAccordeonPanelCount(panels?: number, folds?: number): number {
  return toEvenCount(2, folds) ?? toEvenCount(1, panels) ?? 4;
}

function buildAccordeonPolygon(pts: readonly number[], d: number): string {
  const top = pts.map((x, i) => `${x}% ${(i % 2) * d}%`);
  const bot = pts.map((x, i) => `${x}% ${100 - (i % 2) * d}%`).toReversed();
  return `polygon(${top.concat(bot).join(', ')})`;
}

function applyAccordeonVars(
  h: AccordeonHost,
  count: number,
  p: AccordeonProps
): void {
  const pts = Array.from(
    { length: count + 1 },
    (_, i) => Math.round((i * 10000) / count) / 100
  );
  h.style.setProperty('--accordeon-panels', String(count));
  h.style.setProperty('--accordeon-perspective', `${p.perspective ?? 1200}px`);
  h.style.setProperty('--accordeon-max-angle', `${p.maxAngle ?? 0}deg`);
  h.style.setProperty(
    '--accordeon-clip-unfolded',
    buildAccordeonPolygon(pts, 0)
  );
  h.style.setProperty('--accordeon-clip-folded', buildAccordeonPolygon(pts, 4));
}

function syncAccordeonRoot(
  el: AccordeonHost | null,
  count: number,
  p: AccordeonProps
): void {
  if (!el) return;
  applyAccordeonVars(el, count, p);
  if (p.isFolded !== undefined) syncAccordeonMeshHost(el, p.isFolded);
}

function readDomFolded(t?: AccordeonHost | null, fallback?: boolean): boolean {
  const attr = t?.getAttribute('data-folded');
  return attr ? attr === 'true' : Boolean(fallback);
}

function syncUncontrolledDom(
  controlled: boolean,
  next: boolean,
  t?: AccordeonHost | null
): void {
  if (controlled || !t) return;
  t.setAttribute('data-folded', String(next));
  t.setAttribute('aria-expanded', String(!next));
  syncAccordeonMeshHost(t, next);
}

function scheduleUnfoldResize(nextFolded: boolean): void {
  if (nextFolded || typeof window === 'undefined') return;
  setTimeout(() => window.dispatchEvent(new Event('resize')), 600);
}

function handleAccordeonToggle(
  p: AccordeonProps,
  t?: AccordeonHost | null
): boolean {
  const next = !(p.isFolded ?? readDomFolded(t, p.defaultFolded));
  syncUncontrolledDom(p.isFolded !== undefined, next, t);
  p.onToggle?.(next);
  scheduleUnfoldResize(next);
  return next;
}

function handleAccordeonKeyDown(
  p: AccordeonProps,
  event: AccordeonKeyEvent
): void {
  if (event.key !== 'Enter' && event.key !== ' ') return;
  event.preventDefault();
  handleAccordeonToggle(p, event.currentTarget);
}

const numStr = (val: number | undefined, fallback: number): string =>
  String(val ?? fallback);

function resolveMeshCanvasAttrs(
  spec: { readonly isFolded: boolean; readonly count: number },
  p: AccordeonProps
) {
  const segments = numStr(p.segments, 64);
  return {
    key: `mesh-${spec.count}-${segments}`,
    folded: String(spec.isFolded),
    folds: String(spec.count / 2),
    depth: numStr(p.depth, 0.42),
    radius: numStr(p.radius, 0.05),
    segments,
  };
}

export const accordeonSpatial = {
  resolvePanelCount: resolveAccordeonPanelCount,
  resolveCanvasAttrs: resolveMeshCanvasAttrs,
  syncRoot: syncAccordeonRoot,
  handleToggle: handleAccordeonToggle,
  handleKeyDown: handleAccordeonKeyDown,
} as const;
