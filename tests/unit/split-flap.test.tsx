import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { SplitFlap } from '../../src/components/atoms/split-flap.tsx';

describe('SplitFlap Atom', () => {
  it('renders two individual digit cards with active selection and fires onSelect', () => {
    const html = renderToStaticMarkup(
      <SplitFlap value="9" segment="hours" selected ariaLabel="Hours segment" />
    );
    expect(html).toContain('data-segment="hours"');
    expect(html).toContain('data-testid="digital-clock-hours"');
    expect(html).toContain('aria-label="09 Hours segment"');
    expect(html).toContain('data-selected="true"');
    expect(html).toContain('data-digit="0"');
    expect(html).toContain('data-digit="1"');
    expect(html).toContain('>0<');
    expect(html).toContain('>9<');

    const roHtml = renderToStaticMarkup(
      <SplitFlap value="45" segment="minutes" readonly />
    );
    expect(roHtml).not.toContain('digital_clock_flap_trigger');

    const clicks: unknown[] = [];
    const el = SplitFlap({
      value: '15',
      segment: 'minutes',
      onSelect: (t) => clicks.push(t),
    });
    (
      el.props as { onClick?: (e?: { currentTarget?: null }) => void }
    ).onClick?.({ currentTarget: null });
    (el.props as { onClick?: () => void }).onClick?.();
    const noCb = SplitFlap({ value: '15', segment: 'minutes' });
    (noCb.props as { onClick?: () => void }).onClick?.();
    expect(clicks).toEqual([null, undefined]);
  });
});
