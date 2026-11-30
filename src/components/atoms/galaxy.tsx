import type { ReactElement, ReactNode } from 'react';
import { Box } from 'styled-system/jsx';
import { resolveA11yString } from '../../i18n/strings';
import {
  galaxyRuntime,
  type GalaxyPointerEvent,
} from '../../theme/galaxy-runtime';
import { galaxyShaders, type GalaxyProps } from '../../theme/galaxy-shaders';

export type GalaxyMode = 'webgl' | 'fallback';

type GalaxyElement = ReactElement<{
  readonly ref?: (el: object | null) => void;
  readonly onPointerMove?: (e: GalaxyPointerEvent) => void;
  readonly onPointerLeave?: (e: {
    readonly currentTarget?: object | null;
  }) => void;
}>;

const resolveAriaLabel = (p: GalaxyProps): string =>
  p.ariaLabel || resolveA11yString(p.locale, 'galaxyLabel');

const resolveGalaxyMode = (forceFallback?: boolean): GalaxyMode =>
  !forceFallback && galaxyShaders.isGalaxyWebGLSupported()
    ? 'webgl'
    : 'fallback';

const resolveRootClass = (extra?: string): string =>
  extra ? `galaxy_root ${extra}` : 'galaxy_root';

function renderCanvas(mode: GalaxyMode, testId: string): ReactNode {
  if (mode !== 'webgl') return null;
  return (
    <Box
      as="canvas"
      ref={galaxyRuntime.mountCanvas}
      className="galaxy_canvas"
      aria-hidden="true"
      data-testid={`${testId}-canvas`}
    />
  );
}

function renderContent(children: ReactNode, testId: string): ReactNode {
  if (children === undefined || children === null) return null;
  return (
    <Box className="galaxy_content" data-testid={`${testId}-content`}>
      {children}
    </Box>
  );
}

const forwardPtrMove = (on: boolean, e: GalaxyPointerEvent): void =>
  galaxyRuntime.handlePointerMove(e.currentTarget, on, e);

export function Galaxy(props: GalaxyProps): GalaxyElement {
  const cfg = galaxyShaders.resolveGalaxyConfig(props);
  const mode = resolveGalaxyMode(props.forceFallback);
  const testId = props.dataTestId ?? 'galaxy-root';
  return (
    <Box
      ref={(el) => galaxyRuntime.syncRoot(el, cfg)}
      id={props.id}
      role="region"
      className={resolveRootClass(props.className)}
      aria-label={resolveAriaLabel(props)}
      data-mode={mode}
      data-force-mode={cfg.repulsionMode}
      data-transparent={String(cfg.transparent)}
      data-spikes={String(cfg.spikeCount)}
      data-testid={testId}
      onPointerMove={(e) => forwardPtrMove(cfg.mouseInteraction, e)}
      onPointerLeave={(e) => galaxyRuntime.handlePointerLeave(e.currentTarget)}
    >
      {renderCanvas(mode, testId)}
      {renderContent(props.children, testId)}
    </Box>
  );
}
