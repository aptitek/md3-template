import type { ReactElement, ReactNode } from 'react';
import { Box } from 'styled-system/jsx';
import { resolveA11yString } from '../../i18n/strings';
import {
  type AccordeonMode,
  mountAccordeonMeshCanvas,
  resolveEffectiveAccordeonMode,
} from '../../theme/accordeon-mesh';
import {
  type AccordeonHost,
  type AccordeonKeyEvent,
  type AccordeonProps,
  accordeonSpatial,
} from '../../theme/accordeon-spatial';

export type { AccordeonHost, AccordeonKeyEvent, AccordeonMode, AccordeonProps };

type AccordeonElement = ReactElement<{
  readonly ref?: (el: AccordeonHost | null) => void;
  readonly onClick?: (e: {
    readonly currentTarget?: AccordeonHost | null;
  }) => void;
  readonly onKeyDown?: (e: AccordeonKeyEvent) => void;
}>;

const resolveAriaLabel = (p: AccordeonProps): string =>
  p.ariaLabel || resolveA11yString(p.locale, 'accordeonLabel');

function renderOverlay(count: number, name: string, cls: string): ReactNode {
  const ids = Array.from({ length: count }, (_, idx) => `${name}-panel-${idx}`);
  return (
    <Box
      className={`accordeon_${name}`}
      aria-hidden="true"
      data-testid={`accordeon-${name}`}
    >
      {ids.map((id, idx) => (
        <Box
          key={id}
          className={cls}
          data-panel-index={idx}
          data-crease-even={String(idx % 2 === 0)}
        />
      ))}
    </Box>
  );
}

function renderMeshCanvas(
  mode: AccordeonMode,
  spec: { readonly isFolded: boolean; readonly count: number },
  p: AccordeonProps
): ReactNode {
  if (mode !== 'mesh') return null;
  const attrs = accordeonSpatial.resolveCanvasAttrs(spec, p);
  return (
    <Box
      key={attrs.key}
      as="canvas"
      ref={mountAccordeonMeshCanvas}
      className="accordeon_mesh_canvas"
      aria-hidden="true"
      data-testid="accordeon-mesh-canvas"
      data-folded={attrs.folded}
      data-folds={attrs.folds}
      data-depth={attrs.depth}
      data-radius={attrs.radius}
      data-segments={attrs.segments}
    />
  );
}

function renderViewport(
  mode: AccordeonMode,
  spec: { readonly isFolded: boolean; readonly count: number },
  props: AccordeonProps
): ReactNode {
  return (
    <Box className="accordeon_viewport" data-testid="accordeon-viewport">
      <Box className="accordeon_content" data-testid="accordeon-content">
        {props.children}
      </Box>
      {renderOverlay(spec.count, 'creases', 'accordeon_crease_panel')}
      {renderOverlay(spec.count, 'elevation', 'accordeon_elevation_panel')}
      {renderMeshCanvas(mode, spec, props)}
    </Box>
  );
}

export function Accordeon(props: AccordeonProps): AccordeonElement {
  const isFolded = props.isFolded ?? Boolean(props.defaultFolded);
  const count = accordeonSpatial.resolvePanelCount(props.panels, props.folds);
  const mode = resolveEffectiveAccordeonMode({
    mode: props.mode,
    forceFallback: props.forceFallback,
  });
  return (
    <Box
      ref={(el) => accordeonSpatial.syncRoot(el, count, props)}
      id={props.id}
      role="button"
      tabIndex={0}
      className="accordeon_root"
      aria-label={resolveAriaLabel(props)}
      aria-expanded={!isFolded}
      data-mode={mode}
      data-folded={String(isFolded)}
      data-panels={String(count)}
      data-testid={props.dataTestId ?? 'accordeon-root'}
      onClick={(e) => accordeonSpatial.handleToggle(props, e.currentTarget)}
      onKeyDown={(e) => accordeonSpatial.handleKeyDown(props, e)}
    >
      {renderViewport(mode, { isFolded, count }, props)}
    </Box>
  );
}
