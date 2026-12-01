import { M3eButton } from '@m3e/react/button';
import type { ReactElement } from 'react';
import { Box } from 'styled-system/jsx';

export type SplitFlapProps = {
  readonly value: string;
  readonly segment: string;
  readonly selected?: boolean;
  readonly readonly?: boolean;
  readonly ariaLabel?: string;
  readonly onSelect?: (target?: EventTarget | null) => void;
};

function renderCards(props: SplitFlapProps): ReactElement {
  const p = props.value.padStart(2, '0');
  return (
    <Box
      className="digital_clock_segment"
      data-segment={props.segment}
      data-selected={String(Boolean(props.selected))}
      data-testid={`digital-clock-${props.segment}`}
    >
      <Box className="digital_clock_flap" data-digit="0">
        <Box className="digital_clock_flap_value">{p.charAt(0)}</Box>
      </Box>
      <Box className="digital_clock_flap" data-digit="1">
        <Box className="digital_clock_flap_value">{p.charAt(1)}</Box>
      </Box>
    </Box>
  );
}

function notifySelect(
  props: SplitFlapProps,
  event?: { readonly currentTarget?: EventTarget | null }
): void {
  props.onSelect?.(event?.currentTarget);
}

const buildFlapLabel = (props: SplitFlapProps): string | undefined =>
  props.ariaLabel
    ? `${props.value.padStart(2, '0')} ${props.ariaLabel}`
    : undefined;

export function SplitFlap(props: SplitFlapProps): ReactElement {
  const cards = renderCards(props);
  if (props.readonly) return cards;
  return (
    <M3eButton
      variant="text"
      className="digital_clock_flap_trigger"
      aria-label={buildFlapLabel(props)}
      aria-pressed={Boolean(props.selected)}
      onClick={(e) => notifySelect(props, e)}
    >
      {cards}
    </M3eButton>
  );
}
