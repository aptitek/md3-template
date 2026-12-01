import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Box } from 'styled-system/jsx';
import { AnimationDecorator } from '../../src/components/atoms/animation-decorator.tsx';
import {
  ANIMATION_PRESETS,
  type AnimationStageHost,
} from '../../src/theme/animation-presets.ts';

describe('AnimationDecorator Atom', () => {
  it('renders decorative preset decorator with default state, speed, and stage element', () => {
    const html = renderToStaticMarkup(
      <AnimationDecorator preset="celestial-sky" />
    );
    expect(html).toContain('class="anim_decorator"');
    expect(html).toContain('data-preset="celestial-sky"');
    expect(html).toContain('data-active="false"');
    expect(html).toContain('data-trigger="state"');
    expect(html).toContain('data-speed="normal"');
    expect(html).toContain('data-testid="animation-decorator"');
    expect(html).toContain('aria-hidden="true"');
    expect(html).not.toContain('role="img"');
    expect(html).toContain('data-testid="animation-decorator-stage"');
    expect(html).not.toContain('anim_decorator_content');

    const bareHtml = renderToStaticMarkup(<AnimationDecorator />);
    expect(bareHtml).toContain('aria-hidden="true"');
  });

  it('renders non-decorative accessible img role with localized English, French, and custom ariaLabel', () => {
    const enHtml = renderToStaticMarkup(
      <AnimationDecorator
        id="orb-en"
        preset="celestial-orb"
        active={true}
        speed="fast"
        trigger="hover"
        decorative={false}
        className="custom_extra"
        dataTestId="orb-decorator"
      />
    );
    expect(enHtml).toContain('id="orb-en"');
    expect(enHtml).toContain('class="anim_decorator custom_extra"');
    expect(enHtml).toContain('role="img"');
    expect(enHtml).toContain('aria-label="Animated vector decoration"');
    expect(enHtml).toContain('data-active="true"');
    expect(enHtml).toContain('data-speed="fast"');
    expect(enHtml).toContain('data-trigger="hover"');
    expect(enHtml).toContain('data-testid="orb-decorator"');

    const frHtml = renderToStaticMarkup(
      <AnimationDecorator preset="radar-pulse" decorative={false} locale="fr" />
    );
    expect(frHtml).toContain('aria-label="Décoration vectorielle animée"');

    const customLabelHtml = renderToStaticMarkup(
      <AnimationDecorator
        preset="aurora-waves"
        decorative={false}
        ariaLabel="Aurora wave backdrop"
      />
    );
    expect(customLabelHtml).toContain('aria-label="Aurora wave backdrop"');
  });

  it('supports custom svgMarkup, optional children content, and omits stage when neither preset nor svgMarkup is provided', () => {
    const childrenOnlyHtml = renderToStaticMarkup(
      <AnimationDecorator>
        <Box data-testid="child-badge" />
      </AnimationDecorator>
    );
    expect(childrenOnlyHtml).toContain('data-preset="custom"');
    expect(childrenOnlyHtml).not.toContain('animation-decorator-stage');
    expect(childrenOnlyHtml).toContain('anim_decorator_content');
    expect(childrenOnlyHtml).toContain('data-testid="child-badge"');

    const customSvgHtml = renderToStaticMarkup(
      <AnimationDecorator svgMarkup='<svg class="custom_vec"></svg>' />
    );
    expect(customSvgHtml).toContain('data-testid="animation-decorator-stage"');
  });

  it('mounts preset SVG markup via stage ref callback', () => {
    const element = AnimationDecorator({ preset: 'celestial-orb' });
    const fragment = element.props.children as {
      readonly props: {
        readonly children: [
          { props: { ref?: (host: AnimationStageHost | null) => void } } | null,
          unknown,
        ];
      };
    };
    const stageRef = fragment.props.children[0]?.props.ref;

    let inserted = '';
    let key = '';
    const mockStage: AnimationStageHost = {
      getAttribute: (name: string) => (name === 'data-svg-key' ? key : null),
      setAttribute: (_name: string, value: string) => {
        key = value;
      },
      replaceChildren: () => {},
      insertAdjacentHTML: (_pos: InsertPosition, html: string) => {
        inserted = html;
      },
    };

    stageRef?.(mockStage);
    expect(key).toBe('preset:celestial-orb');
    expect(inserted).toBe(ANIMATION_PRESETS['celestial-orb']);
  });
});
