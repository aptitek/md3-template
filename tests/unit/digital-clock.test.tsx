import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import {
  DigitalClock,
  Switch,
} from '../../src/components/molecules/digital-clock.tsx';
import { digitalClockDom } from '../../src/theme/digital-clock-dom.ts';

describe('DigitalClock Atom', () => {
  it('renders split-flap 24h time clock with + on left, - on right, and selected minutes flap', () => {
    const html = renderToStaticMarkup(<DigitalClock />);
    expect(html).toContain('class="digital_clock"');
    expect(html).toContain(
      'role="spinbutton" tabindex="0" aria-label="Digital flip clock time selector"'
    );
    expect(html).not.toContain('digital-clock-span');
    expect(html).not.toContain('digital_clock_arrow');
    expect(html).toContain('data-mode="time"');
    expect(html).not.toContain('digital-clock-ampm-start');
    expect(html).toContain('data-format="24h"');
    expect(html).toContain('data-segment="minutes"');
    expect(html).toContain('data-testid="digital-clock"');
    expect(html).toContain('data-testid="digital-clock-plus"');
    expect(html).toContain('data-testid="digital-clock-minus"');
    expect(html).toContain('aria-label="10 Hours segment"');
    expect(html).toContain('aria-label="15 Minutes segment"');
    expect(html).toContain('aria-label="Increase selected time unit"');
    expect(html).toContain('aria-label="Decrease selected time unit"');
    expect(html).toContain('>1<');
    expect(html).toContain('>0<');
    expect(html).toContain('>5<');
    expect(html.indexOf('digital-clock-plus')).toBeLessThan(
      html.indexOf('digital-clock-display')
    );
    expect(html.indexOf('digital-clock-display')).toBeLessThan(
      html.indexOf('digital-clock-minus')
    );
    expect(typeof Switch).toBe('function');
  });

  it('renders 15-minute duration mode, 12h AM/PM suffix, period start/end mode, and French labels', () => {
    const durationHtml = renderToStaticMarkup(
      <DigitalClock
        id="dur-clock"
        mode="duration"
        value={{ hours: 1, minutes: 45 }}
        className="custom_digital"
        dataTestId="duration-clock"
      />
    );
    expect(durationHtml).toContain('id="dur-clock"');
    expect(durationHtml).toContain('class="digital_clock custom_digital"');
    expect(durationHtml).toContain('data-step="15"');
    expect(durationHtml).toContain('data-testid="duration-clock"');
    expect(durationHtml).toContain('>0<');
    expect(durationHtml).toContain('>1<');
    expect(durationHtml).toContain('>4<');
    expect(durationHtml).toContain('>5<');

    const periodHtml = renderToStaticMarkup(
      <DigitalClock
        mode="period"
        format="12h"
        value={{ hours: 9, minutes: 30 }}
        endValue={{ hours: 13, minutes: 15 }}
        activeEndpoint="end"
        locale="fr"
      />
    );
    expect(periodHtml).toContain('data-mode="period"');
    expect(periodHtml).toContain('data-testid="digital-clock-span"');
    expect(periodHtml).toContain('3h 45m');
    expect(periodHtml).toContain('data-meridiem="AM"');
    expect(periodHtml).toContain('data-meridiem="PM"');
    expect(periodHtml).toContain('data-testid="digital-clock-ampm-start"');
    expect(periodHtml).toContain('data-testid="digital-clock-ampm-end"');
    expect(periodHtml).toContain('Horloge numérique à volets basculants');
  });

  it('omits +/- buttons and active selection in readonly mode and wires handlers', () => {
    const roHtml = renderToStaticMarkup(
      <DigitalClock mode="readonly" format="12h" ariaLabel="Read only time" />
    );
    expect(roHtml).not.toContain('digital-clock-plus');
    expect(roHtml).not.toContain('digital-clock-minus');
    expect(roHtml).not.toContain('role="spinbutton"');
    expect(roHtml).not.toContain('data-selected="true"');
    expect(roHtml).toContain('aria-label="Read only time"');
    expect(roHtml).toContain('data-endpoint-group="start"');
    expect(roHtml).toContain('aria-label="Digital flip clock time selector"');
    expect(roHtml).toContain('data-disabled="true"');

    const updated: unknown[] = [];
    const segments: string[] = [];
    const el = DigitalClock({
      value: { hours: 10, minutes: 0 },
      onChange: (v) => updated.push(v),
      onSegmentChange: (s) => segments.push(s),
    });
    const children = (
      el.props as {
        readonly children: [
          { props: { onClick?: () => void } },
          {
            props: {
              onKeyDown?: (e: {
                key: string;
                preventDefault: () => void;
              }) => void;
              children: [
                {
                  props: {
                    children: [
                      { props: { onSelect?: (t: EventTarget | null) => void } },
                      unknown,
                      { props: { onSelect?: (t: EventTarget | null) => void } },
                    ];
                  };
                },
              ];
            };
          },
          { props: { onClick?: () => void } },
        ];
      }
    ).children;
    const bindSpy = vi.spyOn(digitalClockDom, 'bindHost');
    (el.props as { readonly ref?: (n: null) => void }).ref?.(null);
    expect(bindSpy).toHaveBeenCalledTimes(1);
    bindSpy.mockRestore();
    children[0].props.onClick?.();
    children[2].props.onClick?.();
    children[1].props.onKeyDown?.({ key: 'ArrowUp', preventDefault: () => {} });
    const startGroup = children[1].props.children[0];
    startGroup.props.children[0].props.onSelect?.(null);
    startGroup.props.children[2].props.onSelect?.(null);
    expect(updated).toEqual([
      { hours: 10, minutes: 1 },
      { hours: 9, minutes: 59 },
      { hours: 10, minutes: 1 },
    ]);
    expect(segments).toEqual(['hours', 'minutes']);
  });
});
