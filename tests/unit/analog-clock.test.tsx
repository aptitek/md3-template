import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { AnalogClock } from '../../src/components/atoms/analog-clock.tsx';

describe('AnalogClock Atom', () => {
  it('renders default interactive single-time 24h slider clock with readout', () => {
    const html = renderToStaticMarkup(<AnalogClock />);
    expect(html).toContain('class="analog_clock"');
    expect(html).toContain('data-testid="analog-clock"');
    expect(html).toContain('data-mode="single"');
    expect(html).toContain('data-format="24h"');
    expect(html).toContain('data-period="false"');
    expect(html).toContain('role="slider"');
    expect(html).toContain('aria-label="Analog clock time selector"');
    expect(html).toContain('aria-valuenow="610"');
    expect(html).toContain('data-testid="analog-clock-readout"');
    expect(html).toContain('10:10');
  });

  it('renders period mode with duration readout, end endpoint, French locale, and custom className', () => {
    const html = renderToStaticMarkup(
      <AnalogClock
        id="schedule-clock"
        mode="period"
        format="12h"
        value={{ hours: 9, minutes: 30 }}
        endValue={{ hours: 12, minutes: 15 }}
        activeEndpoint="end"
        locale="fr"
        className="custom_clock"
        dataTestId="period-clock"
      />
    );
    expect(html).toContain('id="schedule-clock"');
    expect(html).toContain('class="analog_clock custom_clock"');
    expect(html).toContain('data-mode="period"');
    expect(html).toContain('data-endpoint="end"');
    expect(html).toContain('data-period="true"');
    expect(html).toContain('data-testid="period-clock"');
    expect(html).toContain(
      'aria-label="Horloge analogique de sélection horaire"'
    );
    expect(html).toContain('aria-valuenow="735"');
    expect(html).toContain('9:30 AM – 12:15 PM · 2h 45m');

    const durHtml = renderToStaticMarkup(
      <AnalogClock
        mode="period"
        readoutMode="duration"
        value={{ hours: 9, minutes: 30 }}
        endValue={{ hours: 12, minutes: 15 }}
      />
    );
    expect(durHtml).toContain('data-readout-mode="duration"');
    expect(durHtml).toContain('aria-valuenow="570"');
    expect(durHtml).toContain('>2h 45m<');
    const singleEndHtml = renderToStaticMarkup(
      <AnalogClock
        mode="single"
        activeEndpoint="end"
        value={{ hours: 8, minutes: 0 }}
        endValue={{ hours: 12, minutes: 0 }}
      />
    );
    expect(singleEndHtml).toContain('aria-valuenow="480"');
  });

  it('renders readonly mode as img without slider attributes and supports hiding readout', () => {
    const html = renderToStaticMarkup(
      <AnalogClock
        mode="readonly"
        ariaLabel="Meeting schedule"
        showReadout={false}
      />
    );
    expect(html).toContain('data-mode="readonly"');
    expect(html).toContain('role="img"');
    expect(html).toContain('data-readonly="true"');
    expect(html).toContain('aria-label="Meeting schedule"');
    expect(html).not.toContain('aria-valuenow');
    expect(html).not.toContain('analog-clock-readout');
  });

  it('mounts SVG stage via ref callback in both interactive and readonly modes', () => {
    const mountCheck = (mode: 'single' | 'readonly') => {
      const el = AnalogClock({ mode });
      const dial = el.props.children as {
        props: {
          children: [{ props: { ref?: (host: unknown) => void } }, unknown];
        };
      };
      let html = '';
      dial.props.children[0].props.ref?.({
        getAttribute: () => null,
        setAttribute: () => {},
        replaceChildren: () => {},
        insertAdjacentHTML: (_pos: InsertPosition, markup: string) => {
          html = markup;
        },
        getBoundingClientRect: () => ({
          left: 0,
          top: 0,
          width: 200,
          height: 200,
        }),
      });
      return html;
    };

    expect(mountCheck('single')).toContain('analog_clock_handle_hour');
    expect(mountCheck('readonly')).toContain('analog_clock_handle_hour');
  });
});
