import { M3eButton } from '@m3e/react/button';
import { M3eIcon } from '@m3e/react/icon';
import type { ReactElement } from 'react';
import { Box } from 'styled-system/jsx';
import { DEFAULT_LOCALE } from '../../i18n/locales';
import { resolveA11yString, type A11yStringKey } from '../../i18n/strings';
import { analogClockMath } from '../../theme/analog-clock-math';
import { digitalClockDom } from '../../theme/digital-clock-dom';
import {
  digitalClockState,
  type DigitalClockProps,
} from '../../theme/digital-clock-state';
import { AnimationDecorator } from '../atoms/animation-decorator';
import { SplitFlap } from '../atoms/split-flap';
import { Switch } from '../atoms/switch';

type Resolved = ReturnType<typeof digitalClockState.resolveState>;
type GroupView = ReturnType<typeof digitalClockState.buildGroupView>;
type Seg = GroupView['hoursSpec' | 'minutesSpec'];

const label = (p: DigitalClockProps, k: A11yStringKey): string =>
  resolveA11yString(p.locale ?? DEFAULT_LOCALE, k);

const renderFlap = (s: Seg, st: Resolved, p: DigitalClockProps) => (
  <SplitFlap
    value={s.text}
    segment={s.segment}
    selected={s.selected}
    readonly={st.isReadonly}
    ariaLabel={label(
      p,
      s.segment === 'hours' ? 'digitalClockHours' : 'digitalClockMinutes'
    )}
    onSelect={digitalClockDom.makeSelect(st, s, p.onSegmentChange)}
  />
);

const renderMeridiem = (v: GroupView, st: Resolved, p: DigitalClockProps) => {
  if (!v.suffixText) return null;
  const ep = v.hoursSpec.endpoint;
  return (
    <Box className="digital_clock_ampm" data-meridiem={v.suffixText}>
      <Switch
        checked={v.isPm}
        interaction={st.isReadonly ? 'disabled' : undefined}
        ariaLabel={label(p, 'digitalClockLabel')}
        dataTestId={`digital-clock-ampm-${ep}`}
        background={<AnimationDecorator preset="ampm-dial" active={v.isPm} />}
        handleContent={<AnimationDecorator preset="ampm-orb" active={v.isPm} />}
        onChange={digitalClockDom.makeMeridiemToggle(st, ep, p.onChange)}
      />
    </Box>
  );
};

const renderPair = (
  ep: 'start' | 'end',
  st: Resolved,
  p: DigitalClockProps
) => {
  const v = digitalClockState.buildGroupView(st, ep);
  return (
    <Box
      className="digital_clock_group"
      data-endpoint-group={ep}
      data-active-group={String(v.isActive)}
    >
      {renderFlap(v.hoursSpec, st, p)}
      <Box className="digital_clock_sep" aria-hidden="true">
        {v.sep}
      </Box>
      {renderFlap(v.minutesSpec, st, p)}
      {renderMeridiem(v, st, p)}
    </Box>
  );
};

const renderStep = (dir: 1 | -1, state: Resolved, p: DigitalClockProps) => {
  if (state.isReadonly) return null;
  const s = digitalClockState.getStepMeta(dir);
  return (
    <M3eButton
      variant="tonal"
      className="digital_clock_step_btn"
      aria-label={label(p, s.key)}
      data-testid={s.testId}
      onClick={digitalClockDom.makeStepClick(state, dir, p.onChange)}
    >
      <M3eIcon name={s.icon} aria-hidden="true" />
    </M3eButton>
  );
};

const renderPeriod = (state: Resolved, p: DigitalClockProps) => {
  if (!state.isPeriod) return null;
  const mins = analogClockMath.computeDurationMinutes(state.start, state.end);
  return (
    <>
      <Box className="digital_clock_arrow" aria-hidden="true">
        <M3eIcon name="arrow_forward" aria-hidden="true" />
      </Box>
      {renderPair('end', state, p)}
      <Box className="digital_clock_duration" data-testid="digital-clock-span">
        {analogClockMath.formatDuration(mins)}
      </Box>
    </>
  );
};

const renderDisplay = (st: Resolved, p: DigitalClockProps): ReactElement => {
  const aria = p.ariaLabel ?? label(p, 'digitalClockLabel');
  if (st.isReadonly)
    return (
      <Box className="digital_clock_display" role="group" aria-label={aria}>
        {renderPair('start', st, p)}
        {renderPeriod(st, p)}
      </Box>
    );
  return (
    <Box
      className="digital_clock_display"
      role="spinbutton"
      tabIndex={0}
      aria-label={aria}
      aria-valuemin={0}
      aria-valuemax={1439}
      aria-valuenow={digitalClockState.activeMinutes(st)}
      data-testid="digital-clock-display"
      onKeyDown={(e) => digitalClockDom.handleKeyDown(e, st, p)}
    >
      {renderPair('start', st, p)}
      {renderPeriod(st, p)}
    </Box>
  );
};

export function DigitalClock(props: DigitalClockProps): ReactElement {
  const state = digitalClockState.resolveState(props);
  return (
    <Box
      id={props.id}
      ref={(el) => digitalClockDom.bindHost(el, state)}
      className={
        props.className ? `digital_clock ${props.className}` : 'digital_clock'
      }
      data-mode={state.mode}
      data-format={state.format}
      data-segment={state.activeSegment}
      data-endpoint={state.activeEndpoint}
      data-step={String(state.minuteStep)}
      data-testid={props.dataTestId ?? 'digital-clock'}
    >
      {renderStep(1, state, props)}
      {renderDisplay(state, props)}
      {renderStep(-1, state, props)}
    </Box>
  );
}
export { Switch };
