import type { ReactElement, ReactNode } from 'react';
import { Box } from 'styled-system/jsx';
import { resolveA11yString } from '../../i18n/strings';
import {
  flipCardMotion,
  type FlipCardProps,
} from '../../theme/flip-card-motion';
import type {
  FlipCardClickEvent,
  FlipCardHost,
} from '../../theme/flip-card-motion';
import type {
  FlipCardKeyEvent,
  FlipCardPointerEvent,
} from '../../theme/flip-card-motion';

type FlipCardElement = ReactElement<{
  readonly ref?: (el: FlipCardHost | null) => void;
  readonly onClick?: (e: FlipCardClickEvent) => void;
  readonly onKeyDown?: (e: FlipCardKeyEvent) => void;
  readonly onPointerMove?: (e: FlipCardPointerEvent) => void;
  readonly onPointerLeave?: (e: {
    readonly currentTarget?: FlipCardHost | null;
  }) => void;
}>;

const resolveAria = (p: FlipCardProps) =>
  p.ariaLabel || resolveA11yString(p.locale, 'flipCardLabel');
const resolveRootCls = (x?: string) =>
  x ? `flip-card flip_card_root ${x}` : 'flip-card flip_card_root';
const resolveFaceCls = (s: 'front' | 'back', away: boolean) =>
  `flip_card_face flip_card_${s}${away ? ' is-facing-away' : ''}`;
const resolveTestId = (p: FlipCardProps) => p.dataTestId ?? 'flip-card';
const leave = (
  p: FlipCardProps,
  e: { readonly currentTarget?: FlipCardHost | null }
) => flipCardMotion.handlePointerLeave(p, e.currentTarget);

const frontSpec = (p: FlipCardProps, flipped: boolean) => ({
  side: 'front' as const,
  content: p.frontContent,
  facingAway: flipped,
  elevation: p.elevation ?? 2,
  showSheen: flipCardMotion.resolveCardFlags(p).showSheen,
  showHolo: Boolean(p.showHolo),
  hasMask: Boolean(p.holoMaskImage),
  testId: resolveTestId(p),
});

const backSpec = (p: FlipCardProps, flipped: boolean) => ({
  side: 'back' as const,
  content: p.backContent,
  facingAway: !flipped,
  elevation: p.elevation ?? 2,
  showSheen: flipCardMotion.resolveCardFlags(p).showSheen,
  showHolo: Boolean(p.showHoloBack),
  hasMask: Boolean(p.holoMaskImageBack),
  testId: resolveTestId(p),
});

function renderCardFace(
  s: ReturnType<typeof frontSpec> | ReturnType<typeof backSpec>
): ReactNode {
  return (
    <Box
      className={resolveFaceCls(s.side, s.facingAway)}
      data-elevation={s.elevation}
      data-testid={`${s.testId}-${s.side}`}
    >
      {s.content}
      {s.showHolo ? (
        <Box
          className="flip_card_holo"
          data-has-mask={String(s.hasMask)}
          data-testid={`${s.testId}-${s.side}-holo`}
          aria-hidden="true"
        />
      ) : null}
      {s.showSheen ? (
        <Box
          className="flip_card_sheen"
          data-testid={`${s.testId}-${s.side}-sheen`}
          aria-hidden="true"
        />
      ) : null}
    </Box>
  );
}

function renderBody(props: FlipCardProps, flipped: boolean): ReactNode {
  const id = resolveTestId(props);
  return (
    <Box className="flip_card_tilt" data-testid={`${id}-tilt`}>
      <Box className="flip_card_flip" data-testid={`${id}-flip`}>
        {renderCardFace(frontSpec(props, flipped))}
        {props.backContent ? renderCardFace(backSpec(props, flipped)) : null}
      </Box>
    </Box>
  );
}

function renderInteractive(
  props: FlipCardProps,
  flipped: boolean
): FlipCardElement {
  return (
    <Box
      ref={(el) => flipCardMotion.syncCardHost(el, props, flipped)}
      id={props.id}
      role="button"
      tabIndex={0}
      className={resolveRootCls(props.className)}
      aria-label={resolveAria(props)}
      aria-expanded={flipped}
      data-interactive="true"
      data-flipped={String(flipped)}
      data-transparent={String(Boolean(props.isTransparent))}
      data-hovering="false"
      data-testid={resolveTestId(props)}
      onClick={(e) => flipCardMotion.handleClick(props, e)}
      onKeyDown={(e) => flipCardMotion.handleKeyDown(props, e)}
      onPointerMove={(e) => flipCardMotion.handlePointerMove(props, e)}
      onPointerLeave={(e) => leave(props, e)}
    >
      {renderBody(props, flipped)}
    </Box>
  );
}

function renderStatic(props: FlipCardProps, flipped: boolean): FlipCardElement {
  const testId = resolveTestId(props);
  return (
    <Box
      role="region"
      data-testid={testId}
      id={props.id}
      aria-label={resolveAria(props)}
      className={resolveRootCls(props.className)}
      data-hovering="false"
      data-interactive="false"
      data-transparent={String(Boolean(props.isTransparent))}
      data-flipped={String(flipped)}
      ref={(el) => flipCardMotion.syncCardHost(el, props, flipped)}
      onPointerLeave={(e) => leave(props, e)}
      onPointerMove={(e) => flipCardMotion.handlePointerMove(props, e)}
    >
      {renderBody(props, flipped)}
    </Box>
  );
}

export function FlipCard(props: FlipCardProps): FlipCardElement {
  const flipped = props.isFlipped ?? Boolean(props.defaultFlipped);
  return flipCardMotion.resolveCardFlags(props).canFlip
    ? renderInteractive(props, flipped)
    : renderStatic(props, flipped);
}
