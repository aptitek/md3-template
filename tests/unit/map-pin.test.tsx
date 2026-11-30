import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Box } from 'styled-system/jsx';
import { describe, expect, it, vi } from 'vitest';
import {
  MapPin,
  type MapPinEvent,
} from '../../src/components/atoms/map-pin.tsx';

type SlotChildProps = {
  readonly name?: string;
  readonly variant?: string;
  readonly onClick?: (e: MapPinEvent) => void;
};

function getPinSlotProps(
  el: ReactElement<{ readonly children?: unknown }>,
  index: number
): SlotChildProps | undefined {
  const body = el.props.children as ReactElement<{
    readonly children: readonly ReactElement<{
      readonly children: ReactElement<SlotChildProps>;
    }>[];
  }>;
  const wrapper = body.props.children[index];
  const inner = wrapper?.props.children;
  return inner?.props;
}

describe('MapPin Atom (Standalone MD3 Map Marker & Accessibility)', () => {
  it('renders standalone non-interactive pin with default classes, icon, ground effects, and localized aria-label', () => {
    const defaultEl = MapPin({});
    const defaultHtml = renderToStaticMarkup(defaultEl);

    expect(defaultHtml).toContain('role="img"');
    expect(defaultHtml).toContain('aria-label="Location map pin"');
    expect(defaultHtml).toContain('data-testid="map-pin"');
    expect(defaultHtml).toContain(
      'class="reapti_pin override-reapti_pin reapti_pin--billboard"'
    );
    expect(defaultHtml).toContain('data-testid="map-pin-shadow"');
    expect(defaultHtml).toContain('data-testid="map-pin-radar"');
    expect(defaultHtml).toContain('class="reapti_pin_icon"');
    expect(defaultHtml).not.toContain('m3e-chip');

    const defaultIcon = getPinSlotProps(defaultEl, 2);
    expect(defaultIcon?.name).toBe('location_on');
    expect(defaultIcon?.variant).toBe('rounded');

    const frEl = MapPin({
      locale: 'fr',
      orientation: 'flat',
      className: 'extra-pin',
      dataTestId: 'custom-pin',
      label: <Box data-testid="jsx-label">JSX</Box>,
      chipVariant: 'outlined',
      icon: 'explore',
      iconVariant: 'sharp',
      children: <Box data-testid="pin-child">Child</Box>,
    });
    const frHtml = renderToStaticMarkup(frEl);

    expect(frHtml).toContain('aria-label="Repère géographique sur carte"');
    expect(frHtml).toContain(
      'class="reapti_pin override-reapti_pin extra-pin"'
    );
    expect(frHtml).toContain('class="reapti_pin_chip_container"');
    expect(frHtml).toContain('data-testid="custom-pin-chip"');
    expect(frHtml).toContain('data-testid="jsx-label"');
    expect(frHtml).toContain('data-testid="pin-child"');

    const frChip = getPinSlotProps(frEl, 0);
    const frIcon = getPinSlotProps(frEl, 2);
    expect(frChip?.variant).toBe('outlined');
    expect(frIcon?.name).toBe('explore');
    expect(frIcon?.variant).toBe('sharp');
  });

  it('resolves aria-label priority from ariaLabel, string label, or i18n dictionary and toggles shadow/radar independently', () => {
    const stringLabelEl = MapPin({
      label: 'Paris Campus',
      groundEffects: 'radar',
    });
    const stringLabelHtml = renderToStaticMarkup(stringLabelEl);
    expect(stringLabelHtml).toContain('aria-label="Paris Campus"');
    expect(stringLabelHtml).not.toContain('reapti_pin_shadow');
    expect(stringLabelHtml).toContain('reapti_pin_radar');

    const chipProps = getPinSlotProps(stringLabelEl, 0);
    expect(chipProps?.variant).toBe('elevated');

    const explicitAriaHtml = renderToStaticMarkup(
      <MapPin
        label="Paris Campus"
        ariaLabel="Explicit Override"
        groundEffects="shadow"
      />
    );
    expect(explicitAriaHtml).toContain('aria-label="Explicit Override"');
    expect(explicitAriaHtml).toContain('reapti_pin_shadow');
    expect(explicitAriaHtml).not.toContain('reapti_pin_radar');

    const noFxHtml = renderToStaticMarkup(<MapPin groundEffects="none" />);
    expect(noFxHtml).not.toContain('reapti_pin_shadow');
    expect(noFxHtml).not.toContain('reapti_pin_radar');
  });

  it('toggles interactive button role vs static img role based on actions and interaction mode', () => {
    const onClick = vi.fn();
    const onChipClick = vi.fn();

    const clickPinHtml = renderToStaticMarkup(
      <MapPin onClick={onClick} dataTestId="click-pin" />
    );
    expect(clickPinHtml).toContain('role="button"');
    expect(clickPinHtml).toContain('tabindex="0"');
    expect(clickPinHtml).toContain(
      'class="reapti_pin override-reapti_pin reapti_pin--billboard reapti_pin--interactive"'
    );

    const chipClickPinHtml = renderToStaticMarkup(
      <MapPin onChipClick={onChipClick} dataTestId="chip-action-pin" />
    );
    expect(chipClickPinHtml).toContain('role="button"');
    expect(chipClickPinHtml).toContain('reapti_pin--interactive');

    const nonInteractiveEl = MapPin({ onClick, interaction: 'static' });
    const nonInteractiveHtml = renderToStaticMarkup(nonInteractiveEl);
    expect(nonInteractiveHtml).toContain('role="img"');
    expect(nonInteractiveHtml).not.toContain('tabindex="0"');
    expect(nonInteractiveHtml).not.toContain('reapti_pin--interactive');
    expect(nonInteractiveEl.props.onClick).toBeUndefined();

    const disabledHtml = renderToStaticMarkup(
      <MapPin onClick={onClick} interaction="disabled" />
    );
    expect(disabledHtml).toContain('role="img"');
    expect(disabledHtml).not.toContain('reapti_pin--interactive');
    expect(disabledHtml).toContain(
      'class="reapti_pin override-reapti_pin reapti_pin--billboard reapti_pin--disabled"'
    );
  });

  it('handles keyboard Enter/Space activation and chip click propagation stop', () => {
    let clicked = 0;
    let chipClicked = 0;
    let prevented = 0;
    let stopped = 0;
    const noop = () => undefined;

    const el = MapPin({
      label: 'Station',
      onClick: () => {
        clicked += 1;
      },
      onChipClick: () => {
        chipClicked += 1;
      },
    });

    const keyDownFn = el.props.onKeyDown as (e: MapPinEvent) => void;
    keyDownFn({
      key: 'Enter',
      preventDefault: () => {
        prevented += 1;
      },
      stopPropagation: noop,
    });
    expect(prevented).toBe(1);
    expect(clicked).toBe(1);

    keyDownFn({
      key: ' ',
      preventDefault: () => {
        prevented += 1;
      },
      stopPropagation: noop,
    });
    expect(prevented).toBe(2);
    expect(clicked).toBe(2);

    keyDownFn({
      key: 'Escape',
      preventDefault: () => {
        prevented += 1;
      },
      stopPropagation: noop,
    });
    expect(prevented).toBe(2);
    expect(clicked).toBe(2);

    const chipSlot = getPinSlotProps(el, 0);
    chipSlot?.onClick?.({
      preventDefault: noop,
      stopPropagation: () => {
        stopped += 1;
      },
    });
    expect(stopped).toBe(1);
    expect(chipClicked).toBe(1);

    const chipOnlyEl = MapPin({
      label: 'Chip Only',
      onChipClick: () => {
        chipClicked += 1;
      },
    });
    const chipOnlyKeyDown = chipOnlyEl.props.onKeyDown as (
      e: MapPinEvent
    ) => void;
    chipOnlyKeyDown({
      key: 'Enter',
      preventDefault: () => {
        prevented += 1;
      },
      stopPropagation: noop,
    });
    expect(prevented).toBe(3);

    const noChipHandlerEl = MapPin({ label: 'Passive Chip' });
    const passiveChipSlot = getPinSlotProps(noChipHandlerEl, 0);
    passiveChipSlot?.onClick?.({
      preventDefault: noop,
      stopPropagation: () => {
        stopped += 1;
      },
    });
    expect(stopped).toBe(2);
  });
});
