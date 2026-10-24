import type { ReactElement, ReactNode } from 'react';
import { Box } from 'styled-system/jsx';
import { resolveA11yString } from '../../i18n/strings';

export interface AccordeonHost {
  readonly style: { readonly setProperty: (k: string, v: string) => void };
  readonly getAttribute: (name: string) => string | null;
  readonly setAttribute: (name: string, value: string) => void;
}

export interface AccordeonKeyEvent {
  readonly key: string;
  readonly currentTarget?: AccordeonHost | null;
  readonly preventDefault: () => void;
}

export interface AccordeonProps {
  readonly id?: string;
  readonly children: ReactNode;
  readonly folds?: number;
  readonly panels?: number;
  readonly isFolded?: boolean;
  readonly defaultFolded?: boolean;
  readonly onToggle?: (isFolded: boolean) => void;
  readonly maxAngle?: number;
  readonly perspective?: number;
  readonly ariaLabel?: string;
  readonly locale?: string;
  readonly dataTestId?: string;
}

type AccordeonElement = ReactElement<{
  readonly ref?: (el: AccordeonHost | null) => void;
  readonly onClick?: (e: {
    readonly currentTarget?: AccordeonHost | null;
  }) => void;
  readonly onKeyDown?: (e: AccordeonKeyEvent) => void;
}>;

function toEvenCount(n: number | undefined, mult: number): number | null {
  if (n === undefined || !(n > 0)) return null;
  const scaled = Math.floor(n) * mult;
  return Math.max(2, scaled + (scaled % 2));
}

function resolvePanelCount(panels?: number, folds?: number): number {
  return toEvenCount(folds, 2) ?? toEvenCount(panels, 1) ?? 4;
}

function buildPolygon(pts: readonly number[], d: number): string {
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
  h.style.setProperty('--accordeon-clip-unfolded', buildPolygon(pts, 0));
  h.style.setProperty('--accordeon-clip-folded', buildPolygon(pts, 4));
}

function readDomFolded(t?: AccordeonHost | null, fallback?: boolean): boolean {
  const attr = t?.getAttribute('data-folded');
  return attr ? attr === 'true' : Boolean(fallback);
}

function syncDom(ctrl: boolean, next: boolean, t?: AccordeonHost | null): void {
  if (ctrl || !t) return;
  t.setAttribute('data-folded', String(next));
  t.setAttribute('aria-expanded', String(!next));
}

function scheduleUnfoldResize(nextFolded: boolean): void {
  if (nextFolded || typeof window === 'undefined') return;
  setTimeout(() => window.dispatchEvent(new Event('resize')), 600);
}

function handleFoldToggle(
  p: AccordeonProps,
  t?: AccordeonHost | null
): boolean {
  const next = !(p.isFolded ?? readDomFolded(t, p.defaultFolded));
  syncDom(p.isFolded !== undefined, next, t);
  p.onToggle?.(next);
  scheduleUnfoldResize(next);
  return next;
}

function handleKeyDown(p: AccordeonProps, event: AccordeonKeyEvent): void {
  if (event.key !== 'Enter' && event.key !== ' ') return;
  event.preventDefault();
  handleFoldToggle(p, event.currentTarget);
}

function resolveAriaLabel(p: AccordeonProps): string {
  return p.ariaLabel || resolveA11yString(p.locale ?? 'en', 'accordeonLabel');
}

function renderOverlay(count: number, name: string, cls: string): ReactNode {
  return (
    <Box
      className={`accordeon_${name}`}
      aria-hidden="true"
      data-testid={`accordeon-${name}`}
    >
      {Array.from({ length: count }, (_, i) => (
        <Box
          key={i}
          className={cls}
          data-panel-index={i}
          data-crease-even={String(i % 2 === 0)}
        />
      ))}
    </Box>
  );
}

export function Accordeon(props: AccordeonProps): AccordeonElement {
  const isFolded = props.isFolded ?? Boolean(props.defaultFolded);
  const count = resolvePanelCount(props.panels, props.folds);
  return (
    <Box
      ref={(el) => void (el && applyAccordeonVars(el, count, props))}
      id={props.id}
      role="button"
      tabIndex={0}
      className="accordeon_root"
      aria-label={resolveAriaLabel(props)}
      aria-expanded={!isFolded}
      data-folded={String(isFolded)}
      data-panels={String(count)}
      data-testid={props.dataTestId ?? 'accordeon-root'}
      onClick={(e) => handleFoldToggle(props, e.currentTarget)}
      onKeyDown={(e) => handleKeyDown(props, e)}
    >
      <Box className="accordeon_viewport" data-testid="accordeon-viewport">
        <Box className="accordeon_content" data-testid="accordeon-content">
          {props.children}
        </Box>
        {renderOverlay(count, 'creases', 'accordeon_crease_panel')}
        {renderOverlay(count, 'elevation', 'accordeon_elevation_panel')}
      </Box>
    </Box>
  );
}
