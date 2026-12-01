import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { CalendarSheet } from '../../src/components/atoms/calendar-sheet.tsx';

describe('CalendarSheet Atom', () => {
  it('renders bold day, weekday, optional ISO week badge, and readonly mode', () => {
    const html = renderToStaticMarkup(
      <CalendarSheet
        model={{ day: 1, weekday: 'Tuesday', weekBadge: 'W49' }}
        tearAriaLabel="Tear off"
      />
    );
    expect(html).toContain('calendar_day_num');
    expect(html).toContain('>1<');
    expect(html).toContain('Tuesday');
    expect(html).toContain('W49');
    expect(html).toContain('title="Tear off"');
    expect(html).toContain('data-testid="calendar-tear-btn"');

    const roHtml = renderToStaticMarkup(
      <CalendarSheet model={{ day: 25, weekday: 'Friday' }} readonly />
    );
    expect(roHtml).not.toContain('calendar-tear-btn');
    expect(roHtml).not.toContain('data-testid="calendar-week"');
  });
});
