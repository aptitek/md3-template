import { describe, expect, it } from 'vitest';
import {
  ANIMATION_PRESETS,
  animationDecorator,
  type AnimationDecoratorHost,
  type AnimationEventDetail,
  type AnimationStageHost,
} from '../../src/theme/animation-presets.ts';

function createMockStage(initialKey: string | null = null): {
  readonly stage: AnimationStageHost;
  readonly getReplacedCount: () => number;
  readonly getInsertedHtml: () => string;
  readonly getInsertPosition: () => string;
  readonly getKey: () => string | null;
} {
  const attrs = new Map<string, string>(
    initialKey === null ? [] : [['data-svg-key', initialKey]]
  );
  let replacedCount = 0;
  let insertedPosition = '';
  let insertedHtml = '';

  const stage: AnimationStageHost = {
    getAttribute: (name: string) => attrs.get(name) ?? null,
    setAttribute: (name: string, value: string) => {
      attrs.set(name, value);
    },
    replaceChildren: () => {
      replacedCount += 1;
    },
    insertAdjacentHTML: (position: InsertPosition, html: string) => {
      insertedPosition = position;
      insertedHtml = html;
    },
  };

  return {
    stage,
    getReplacedCount: () => replacedCount,
    getInsertedHtml: () => insertedHtml,
    getInsertPosition: () => insertedPosition,
    getKey: () => attrs.get('data-svg-key') ?? null,
  };
}

function createMockHost(): {
  readonly host: AnimationDecoratorHost;
  readonly getAttr: (name: string) => string | undefined;
} {
  const attrs = new Map<string, string>();
  return {
    host: {
      setAttribute: (name: string, value: string) => {
        attrs.set(name, value);
      },
      removeAttribute: (name: string) => {
        attrs.delete(name);
      },
    },
    getAttr: (name: string) => attrs.get(name),
  };
}

describe('animation-presets domain module', () => {
  it('defines all 16 themed SVG presets with semantic class hooks and no hardcoded hex colors', () => {
    const names = Object.keys(ANIMATION_PRESETS);
    expect(names).toEqual([
      'celestial-sky',
      'celestial-orb',
      'aurora-waves',
      'sparkle-burst',
      'radar-pulse',
      'orbital-compass',
      'channel-map',
      'channel-flags',
      'channel-plane',
      'locale-flag-orb',
      'commute-path',
      'commute-walker',
      'security-vault',
      'security-padlock',
      'time-dial',
      'time-clock',
      'ampm-dial',
      'ampm-orb',
    ]);
    for (const svg of Object.values(ANIMATION_PRESETS)) {
      expect(svg).toContain('<svg');
      expect(svg).toContain('aria-hidden="true"');
      expect(svg).not.toMatch(/#[0-9a-fA-F]{3,8}/);
    }
    expect(ANIMATION_PRESETS['celestial-sky']).toContain('anim_clouds_front');
    expect(ANIMATION_PRESETS['celestial-sky']).toContain('anim_shooting_star');
    expect(ANIMATION_PRESETS['celestial-orb']).toContain('anim_sun_rays');
    expect(ANIMATION_PRESETS['celestial-orb']).toContain('anim_moon_crater');
    expect(ANIMATION_PRESETS['aurora-waves']).toContain('anim_wave_a');
    expect(ANIMATION_PRESETS['sparkle-burst']).toContain('anim_sparkle_main');
    expect(ANIMATION_PRESETS['radar-pulse']).toContain('anim_radar_sweep');
    expect(ANIMATION_PRESETS['orbital-compass']).toContain(
      'anim_compass_needle'
    );
  });

  it('resolves SVG markup and stage keys across preset, custom svgMarkup, and empty states', () => {
    expect(animationDecorator.resolveMarkup('celestial-orb', undefined)).toBe(
      ANIMATION_PRESETS['celestial-orb']
    );
    expect(
      animationDecorator.resolveMarkup('celestial-orb', '<svg id="c"/>')
    ).toBe('<svg id="c"/>');
    expect(animationDecorator.resolveMarkup(undefined, undefined)).toBe('');

    expect(animationDecorator.resolveStageKey('celestial-orb', undefined)).toBe(
      'preset:celestial-orb'
    );
    expect(
      animationDecorator.resolveStageKey('celestial-orb', '<svg id="c"/>')
    ).toBe('custom:<svg id="c"/>');
    expect(animationDecorator.resolveStageKey(undefined, undefined)).toBe(
      'empty'
    );
  });

  it('mounts SVG markup into the stage host idempotently and clears when markup is empty', () => {
    animationDecorator.syncStage(null, '<svg/>', 'custom:<svg/>');

    const fresh = createMockStage();
    animationDecorator.syncStage(fresh.stage, '<svg id="a"/>', 'custom:a');
    expect(fresh.getKey()).toBe('custom:a');
    expect(fresh.getReplacedCount()).toBe(1);
    expect(fresh.getInsertPosition()).toBe('afterbegin');
    expect(fresh.getInsertedHtml()).toBe('<svg id="a"/>');

    // Repeating with the same key is a no-op
    animationDecorator.syncStage(fresh.stage, '<svg id="a"/>', 'custom:a');
    expect(fresh.getReplacedCount()).toBe(1);

    // Switching to empty clears children without inserting HTML
    animationDecorator.syncStage(fresh.stage, '', 'empty');
    expect(fresh.getKey()).toBe('empty');
    expect(fresh.getReplacedCount()).toBe(2);
    expect(fresh.getInsertedHtml()).toBe('<svg id="a"/>');
  });

  it('dispatches hover, press, and animation lifecycle events accurately', () => {
    const started: AnimationEventDetail[] = [];
    const ended: AnimationEventDetail[] = [];
    const states: boolean[] = [];

    const hoverHandlers = animationDecorator.createHandlers({
      preset: 'sparkle-burst',
      trigger: 'hover',
      onAnimationStart: (detail) => started.push(detail),
      onAnimationEnd: (detail) => ended.push(detail),
      onStateChange: (active) => states.push(active),
    });

    const mockHost = createMockHost();
    hoverHandlers.onPointerEnter({ currentTarget: mockHost.host });
    // Handlers without optional callbacks do not throw
    const quietHost = createMockHost();
    const quietHandlers = animationDecorator.createHandlers({
      preset: 'sparkle-burst',
      trigger: 'hover',
    });
    quietHandlers.onPointerEnter({ currentTarget: quietHost.host });
    quietHandlers.onAnimationStart();
    quietHandlers.onAnimationEnd();
    quietHandlers.onTransitionEnd();
    quietHandlers.onPointerLeave({ currentTarget: quietHost.host });
    expect(mockHost.getAttr('data-engaged')).toBe('true');
    expect(states).toEqual([true]);
    expect(started).toEqual([
      { preset: 'sparkle-burst', active: true, trigger: 'hover' },
    ]);

    hoverHandlers.onPointerLeave({ currentTarget: mockHost.host });
    expect(mockHost.getAttr('data-engaged')).toBe(undefined);
    expect(states).toEqual([true, false]);

    // Press events are ignored when trigger is 'hover'
    hoverHandlers.onPointerDown({ currentTarget: mockHost.host });
    hoverHandlers.onPointerUp({ currentTarget: mockHost.host });
    expect(states).toEqual([true, false]);

    // Native CSS animation/transition callbacks
    hoverHandlers.onAnimationStart();
    hoverHandlers.onAnimationEnd();
    hoverHandlers.onTransitionEnd();
    expect(started).toEqual([
      { preset: 'sparkle-burst', active: true, trigger: 'hover' },
      { preset: 'sparkle-burst', active: false, trigger: 'hover' },
    ]);
    expect(ended).toEqual([
      { preset: 'sparkle-burst', active: false, trigger: 'hover' },
      { preset: 'sparkle-burst', active: false, trigger: 'hover' },
    ]);

    // Press trigger with no currentTarget and always trigger active detail
    const pressStates: boolean[] = [];
    const pressHandlers = animationDecorator.createHandlers({
      preset: 'orbital-compass',
      trigger: 'press',
      onStateChange: (active) => pressStates.push(active),
    });
    pressHandlers.onPointerDown({});
    pressHandlers.onPointerUp({});
    expect(pressStates).toEqual([true, false]);

    const alwaysEnded: AnimationEventDetail[] = [];
    const alwaysHandlers = animationDecorator.createHandlers({
      preset: 'radar-pulse',
      trigger: 'always',
      onAnimationEnd: (detail) => alwaysEnded.push(detail),
    });
    alwaysHandlers.onAnimationEnd();
    expect(alwaysEnded).toEqual([
      { preset: 'radar-pulse', active: true, trigger: 'always' },
    ]);

    // Default state trigger detail
    expect(animationDecorator.buildDetail({}, false)).toEqual({
      preset: undefined,
      active: false,
      trigger: 'state',
    });
  });
});
