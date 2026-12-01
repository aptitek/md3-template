import { renderToStaticMarkup } from 'react-dom/server';
import { Box } from 'styled-system/jsx';
import { describe, expect, it, vi } from 'vitest';
import { FlipCard } from '../../src/components/molecules/flip-card.tsx';
import type { FlipCardHost } from '../../src/theme/flip-card-motion.ts';

describe('FlipCard Molecule (3D Holographic Trading Card)', () => {
  it('renders interactive double-sided card with front/back holo masks, sheen, and localized ARIA', () => {
    const html = renderToStaticMarkup(
      <FlipCard
        id="solaris-card"
        className="collector_foil"
        dataTestId="trading-card"
        frontContent={<Box data-testid="front-slot" />}
        backContent={<Box data-testid="back-slot" />}
        showHolo={true}
        holoMaskImage="/front-mask.svg"
        showHoloBack={true}
        holoMaskImageBack="/back-mask.svg"
        elevation={4}
        isTransparent={true}
      />
    );

    expect(html).toContain('id="solaris-card"');
    expect(html).toContain('class="flip-card flip_card_root collector_foil"');
    expect(html).toContain('role="button"');
    expect(html).toContain('tabindex="0"');
    expect(html).toContain('aria-label="Interactive flippable card"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('data-interactive="true"');
    expect(html).toContain('data-flipped="false"');
    expect(html).toContain('data-transparent="true"');
    expect(html).toContain('data-hovering="false"');
    expect(html).toContain('data-testid="trading-card"');
    expect(html).toContain('data-testid="trading-card-tilt"');
    expect(html).toContain('data-testid="trading-card-flip"');
    expect(html).toContain('data-testid="trading-card-front"');
    expect(html).toContain('data-testid="trading-card-back"');
    expect(html).toContain(
      'data-elevation="4" data-testid="trading-card-front"'
    );
    expect(html).toContain(
      'data-elevation="4" data-testid="trading-card-back"'
    );
    expect(html).toContain('data-testid="trading-card-front-holo"');
    expect(html).toContain('data-testid="trading-card-back-holo"');
    expect(html).toContain('data-has-mask="true"');
    expect(html).toContain('data-testid="trading-card-front-sheen"');
    expect(html).toContain('data-testid="trading-card-back-sheen"');
    expect(html).toContain('class="flip_card_face flip_card_front"');
    expect(html).toContain('flip_card_back is-facing-away');
    expect(html).not.toContain('flip_card_front is-facing-away');
  });

  it('renders static region when non-interactive or single-sided and supports French flipped state', () => {
    const staticHtml = renderToStaticMarkup(
      <FlipCard
        frontContent={<Box />}
        interactive={false}
        tiltStrength={0}
        ariaLabel="Static Showcase"
      />
    );
    expect(staticHtml).toContain('class="flip-card flip_card_root"');
    expect(staticHtml).toContain('role="region"');
    expect(staticHtml).toContain('aria-label="Static Showcase"');
    expect(staticHtml).toContain('data-interactive="false"');
    expect(staticHtml).toContain('data-testid="flip-card"');
    expect(staticHtml).not.toContain('tabindex="0"');
    expect(staticHtml).not.toContain('flip-card-back');
    expect(staticHtml).not.toContain('flip-card-front-holo');
    expect(staticHtml).not.toContain('flip-card-front-sheen');

    const frFlippedHtml = renderToStaticMarkup(
      <FlipCard
        frontContent={<Box />}
        backContent={<Box />}
        defaultFlipped={true}
        elevation={0}
        locale="fr"
        showHolo={true}
      />
    );
    expect(frFlippedHtml).toContain(
      'aria-label="Carte recto-verso interactive"'
    );
    expect(frFlippedHtml).toContain('aria-expanded="true"');
    expect(frFlippedHtml).toContain('data-flipped="true"');
    expect(frFlippedHtml).toContain('flip_card_front is-facing-away');
    expect(frFlippedHtml).toContain('data-has-mask="false"');
    expect(frFlippedHtml).toContain(
      'data-elevation="0" data-testid="flip-card-front"'
    );
    expect(frFlippedHtml).toContain(
      'data-elevation="0" data-testid="flip-card-back"'
    );
    expect(frFlippedHtml).not.toContain('elevation="2"');
  });

  it('wires ref, click, keyboard, pointer move, and pointer leave handlers on both interactive and static cards', () => {
    const vars = new Map<string, string>();
    const attrs = new Map<string, string>();
    const host: FlipCardHost = {
      getBoundingClientRect: () => ({
        left: 0,
        top: 0,
        width: 200,
        height: 200,
      }),
      getAttribute: (k) => attrs.get(k) ?? null,
      setAttribute: (k, v) => void attrs.set(k, v),
      style: { setProperty: (k, v) => void vars.set(k, v) },
    };

    const onFlip = vi.fn();
    const interactiveEl = FlipCard({
      frontContent: <Box />,
      backContent: <Box />,
      ratio: '63/88',
      onFlip,
    });
    interactiveEl.props.ref?.(host);
    expect(vars.get('--flip-card-ratio')).toBe('63/88');
    expect(attrs.get('data-flipped')).toBe('false');

    interactiveEl.props.onClick?.({ target: null, currentTarget: host });
    expect(onFlip).toHaveBeenCalledWith(true);

    interactiveEl.props.onKeyDown?.({ key: 'Enter', currentTarget: host });
    expect(onFlip).toHaveBeenCalledWith(false);

    interactiveEl.props.onPointerMove?.({
      clientX: 200,
      clientY: 0,
      currentTarget: host,
    });
    expect(vars.get('--mouse-x')).toBe('100%');
    expect(vars.get('--mouse-y')).toBe('0%');

    interactiveEl.props.onPointerLeave?.({ currentTarget: host });
    expect(vars.get('--mouse-x')).toBe('50%');
  });

  it('wires pointer tilt handlers on static single-sided cards', () => {
    const vars = new Map<string, string>();
    const host: FlipCardHost = {
      getBoundingClientRect: () => ({
        left: 0,
        top: 0,
        width: 200,
        height: 200,
      }),
      style: { setProperty: (k, v) => void vars.set(k, v) },
    };
    const staticEl = FlipCard({
      frontContent: <Box />,
      tiltStrength: 1,
      ratio: '3/4',
    });
    staticEl.props.ref?.(host);
    expect(vars.get('--flip-card-ratio')).toBe('3/4');
    staticEl.props.onPointerMove?.({
      clientX: 0,
      clientY: 200,
      currentTarget: host,
    });
    expect(vars.get('--mouse-x')).toBe('0%');
    expect(vars.get('--mouse-y')).toBe('100%');
    staticEl.props.onPointerLeave?.({ currentTarget: host });
    expect(vars.get('--mouse-x')).toBe('50%');
  });
});
