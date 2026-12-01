import type { ReactElement, ReactNode } from 'react';
import { Box } from 'styled-system/jsx';
import { DEFAULT_LOCALE } from '../../i18n/locales';
import { resolveA11yString } from '../../i18n/strings';
import {
  analogClockMath,
  type AnalogClockProps,
} from '../../theme/analog-clock-math';
import { analogClockRuntime } from '../../theme/analog-clock-svg';

type AnalogClockRenderState = ReturnType<
  typeof analogClockMath.resolveClockState
>;
type AnalogClockHost = NonNullable<
  Parameters<typeof analogClockRuntime.syncStage>[0]
>;

type AnalogClockElement = ReactElement<{
  readonly className?: string;
  readonly children?: ReactNode;
}>;

function resolveAriaLabel(props: AnalogClockProps): string {
  return (
    props.ariaLabel ??
    resolveA11yString(props.locale ?? DEFAULT_LOCALE, 'analogClockLabel')
  );
}

function resolveClockClass(className: string | undefined): string {
  return className ? `analog_clock ${className}` : 'analog_clock';
}

function resolveActiveMinutes(state: AnalogClockRenderState): number {
  const active =
    state.mode === 'period' && state.activeEndpoint === 'end'
      ? state.end
      : state.start;
  return active.hours * 60 + active.minutes;
}

function renderReadonlyStage(
  state: AnalogClockRenderState,
  label: string
): ReactElement {
  return (
    <Box
      ref={(el: AnalogClockHost | null) =>
        analogClockRuntime.syncStage(el, state)
      }
      className="analog_clock_stage"
      role="img"
      aria-label={label}
      data-readonly="true"
      data-testid="analog-clock-stage"
    />
  );
}

function renderInteractiveStage(
  state: AnalogClockRenderState,
  props: AnalogClockProps,
  readout: string
): ReactElement {
  const h = analogClockRuntime.createClockHandlers(state, props.onChange);
  return (
    <Box
      ref={(el: AnalogClockHost | null) =>
        analogClockRuntime.syncStage(el, state)
      }
      className="analog_clock_stage"
      role="slider"
      tabIndex={0}
      aria-label={resolveAriaLabel(props)}
      aria-valuemin={0}
      aria-valuemax={1439}
      aria-valuenow={resolveActiveMinutes(state)}
      aria-valuetext={readout}
      data-testid="analog-clock-stage"
      onPointerDown={h.onPointerDown}
      onPointerMove={h.onPointerMove}
      onPointerUp={h.onPointerUp}
      onKeyDown={h.onKeyDown}
    />
  );
}

function renderStage(
  state: AnalogClockRenderState,
  props: AnalogClockProps,
  readout: string
): ReactElement {
  if (state.mode === 'readonly') {
    return renderReadonlyStage(state, resolveAriaLabel(props));
  }
  return renderInteractiveStage(state, props, readout);
}

function renderReadout(
  state: AnalogClockRenderState,
  readout: string
): ReactElement | null {
  if (state.readoutMode === 'none') return null;
  return (
    <Box
      className="analog_clock_readout"
      data-readout-mode={state.readoutMode}
      data-testid="analog-clock-readout"
    >
      {readout}
    </Box>
  );
}

export function AnalogClock(props: AnalogClockProps): AnalogClockElement {
  const state = analogClockMath.resolveClockState(props);
  const readout = analogClockMath.formatReadout(state);
  return (
    <Box
      id={props.id}
      className={resolveClockClass(props.className)}
      data-mode={state.mode}
      data-format={state.format}
      data-endpoint={state.activeEndpoint}
      data-period={String(state.hasPeriod)}
      data-testid={props.dataTestId ?? 'analog-clock'}
    >
      <Box className="analog_clock_dial">
        {renderStage(state, props, readout)}
        {renderReadout(state, readout)}
      </Box>
    </Box>
  );
}
