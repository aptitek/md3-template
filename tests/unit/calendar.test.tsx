import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
  Calendar,
  CalendarSheet,
} from '../../src/components/molecules/calendar.tsx';

describe('Calendar Atom', () => {
  it('renders simple and complete tear-off paper sheets with big day number and binder header', () => {
    const simpleHtml = renderToStaticMarkup(
      <Calendar value={{ year: 2026, month: 12, day: 1 }} />
    );
    expect(simpleHtml).toContain('data-view="simple"');
    expect(simpleHtml).toContain('data-mode="edit"');
    expect(simpleHtml).toContain('data-date="2026-12-01"');
    expect(simpleHtml).toContain('December');
    expect(simpleHtml).toContain('2026');
    expect(simpleHtml).toContain('>1<');
    expect(simpleHtml).toContain('Tuesday');
    expect(simpleHtml).toContain('data-testid="calendar-tear-btn"');
    expect(simpleHtml).toContain('calendar_tear_ghost');
    expect(typeof CalendarSheet).toBe('function');

    const completeHtml = renderToStaticMarkup(
      <Calendar
        id="desk-cal"
        view="complete"
        value={{ year: 2026, month: 12, day: 1 }}
        className="custom_cal"
        dataTestId="desk-calendar"
      />
    );
    expect(completeHtml).toContain('id="desk-cal"');
    expect(completeHtml).toContain('class="calendar custom_cal"');
    expect(completeHtml).toContain('data-testid="desk-calendar"');
    expect(completeHtml).toContain('W49');
  });

  it('renders weekly and monthly grids with localized French headers and readonly mode', () => {
    const weekHtml = renderToStaticMarkup(
      <Calendar view="week" value={{ year: 2026, month: 12, day: 1 }} />
    );
    expect(weekHtml).toContain('role="grid"');
    expect(weekHtml).toContain('calendar_selector_pill');
    expect(weekHtml).toContain('role="gridcell"');
    expect(weekHtml).toContain('data-date="2026-12-01"');
    expect(weekHtml).toContain('aria-selected="true"');

    const monthHtml = renderToStaticMarkup(
      <Calendar
        view="month"
        locale="fr"
        value={{ year: 2026, month: 12, day: 1 }}
      />
    );
    expect(monthHtml).toContain('Décembre');
    expect(monthHtml).toContain('Lun');
    expect(monthHtml).toContain('Dim');

    const roHtml = renderToStaticMarkup(
      <Calendar
        view="month"
        mode="readonly"
        ariaLabel="Holiday calendar"
        value={{ year: 2026, month: 12, day: 25 }}
      />
    );
    expect(roHtml).toContain('data-mode="readonly"');
    expect(roHtml).toContain('aria-label="Holiday calendar"');
    expect(roHtml).not.toContain('data-testid="calendar-prev"');
    expect(roHtml).not.toContain('data-testid="calendar-next"');

    const roSimple = renderToStaticMarkup(
      <Calendar view="simple" mode="readonly" />
    );
    expect(roSimple).not.toContain('data-testid="calendar-tear-btn"');
  });

  it('wires keyboard handler on the calendar pad', () => {
    const dates: unknown[] = [];
    const el = Calendar({
      value: { year: 2026, month: 12, day: 1 },
      onChange: (d) => dates.push(d),
    });
    const pad = (
      el.props as {
        readonly children: {
          props: {
            onKeyDown?: (e: {
              key: string;
              preventDefault: () => void;
            }) => void;
          };
        };
      }
    ).children;
    (el.props as { readonly ref?: (n: null) => void }).ref?.(null);
    pad.props.onKeyDown?.({ key: 'ArrowRight', preventDefault: () => {} });
    expect(dates).toEqual([{ year: 2026, month: 12, day: 2 }]);
  });
});
