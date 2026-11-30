import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  flipCardMotion,
  type FlipCardHost,
  type FlipCardProps,
} from '../../src/theme/flip-card-motion.ts';

const SAVED_EL = globalThis.Element;

afterEach(() => {
  if (SAVED_EL === undefined) {
    Reflect.deleteProperty(globalThis, 'Element');
    return;
  }
  Object.defineProperty(globalThis, 'Element', {
    value: SAVED_EL,
    configurable: true,
    writable: true,
  });
});

function createFakeCardHost() {
  const vars = new Map<string, string>();
  const attrs = new Map<string, string>();
  const frontClasses = new Map<string, boolean>();
  const backClasses = new Map<string, boolean>();
  const host: FlipCardHost = {
    getBoundingClientRect: () => ({
      left: 100,
      top: 50,
      width: 200,
      height: 400,
    }),
    getAttribute: (k) => attrs.get(k) ?? null,
    setAttribute: (k, v) => void attrs.set(k, v),
    querySelector: (sel) => {
      if (sel === '.flip_card_front') {
        return {
          classList: {
            toggle: (t, f) => {
              frontClasses.set(t, Boolean(f));
              return Boolean(f);
            },
          },
        };
      }
      if (sel === '.flip_card_back') {
        return {
          classList: {
            toggle: (t, f) => {
              backClasses.set(t, Boolean(f));
              return Boolean(f);
            },
          },
        };
      }
      return null;
    },
    style: {
      setProperty: (k, v) => void vars.set(k, v),
      removeProperty: (k) => {
        const prev = vars.get(k) ?? '';
        vars.delete(k);
        return prev;
      },
    },
  };
  return { host, vars, attrs, frontClasses, backClasses };
}

describe('FlipCard Motion & Optical Physics Engine', () => {
  it('resolves interactive, tilt, flip, and sheen flags accurately', () => {
    expect(flipCardMotion.resolveCardFlags({ frontContent: 'F' })).toEqual({
      isInteractive: true,
      canFlip: false,
      canTilt: true,
      tiltStrength: 1,
      showSheen: true,
    });
    expect(
      flipCardMotion.resolveCardFlags({
        frontContent: 'F',
        backContent: 'B',
        tiltStrength: 0,
      })
    ).toEqual({
      isInteractive: true,
      canFlip: true,
      canTilt: false,
      tiltStrength: 0,
      showSheen: false,
    });
    expect(
      flipCardMotion.resolveCardFlags({
        frontContent: 'F',
        backContent: 'B',
        interactive: false,
        tiltStrength: -2,
        showSheen: false,
      })
    ).toEqual({
      isInteractive: false,
      canFlip: false,
      canTilt: false,
      tiltStrength: 0,
      showSheen: false,
    });
  });

  it('formats mask CSS values for gradients, url() expressions, and raw asset paths', () => {
    expect(flipCardMotion.formatMaskValue('/holo/crest.svg')).toBe(
      'url("/holo/crest.svg")'
    );
    expect(flipCardMotion.formatMaskValue('url("/mask.png")')).toBe(
      'url("/mask.png")'
    );
    expect(
      flipCardMotion.formatMaskValue(
        'radial-gradient(circle, black, transparent)'
      )
    ).toBe('radial-gradient(circle, black, transparent)');
  });

  it('computes clamped 3D tilt angles, cursor coords, mirrored sheen, foil shift, and intensity', () => {
    const rect = { left: 100, top: 50, width: 200, height: 400 };
    expect(flipCardMotion.calculateOpticalState([200, 250], rect, 1)).toEqual({
      rotateX: -0,
      rotateY: 0,
      mouseX: 50,
      mouseY: 50,
      sheenX: 50,
      sheenY: 50,
      foilX: 50,
      foilY: 50,
      intensity: 0,
    });
    expect(flipCardMotion.calculateOpticalState([300, 50], rect, 1)).toEqual({
      rotateX: 15,
      rotateY: 15,
      mouseX: 100,
      mouseY: 0,
      sheenX: 0,
      sheenY: 100,
      foilX: 88,
      foilY: 12,
      intensity: 1,
    });
    expect(
      flipCardMotion.calculateOpticalState(
        [-50, 900],
        { left: 0, top: 0, width: 0, height: 0 },
        0.5
      )
    ).toEqual({
      rotateX: -7.5,
      rotateY: -7.5,
      mouseX: 0,
      mouseY: 100,
      sheenX: 100,
      sheenY: 0,
      foilX: 12,
      foilY: 88,
      intensity: 1,
    });
  });

  it('syncs static host ratio, front/back holo masks, flip angle, and facing-away classes', () => {
    const { host, vars, attrs, frontClasses, backClasses } =
      createFakeCardHost();
    flipCardMotion.syncCardHost(null, { frontContent: 'F' }, false);
    flipCardMotion.syncCardHost({}, { frontContent: 'F' }, false);

    const props: FlipCardProps = {
      frontContent: 'F',
      backContent: 'B',
      ratio: '63/88',
      holoMaskImage: '/front.svg',
      holoMaskImageBack: 'linear-gradient(black, transparent)',
    };
    flipCardMotion.syncCardHost(host, props, false);
    expect(attrs.get('data-flipped')).toBe('false');
    expect(attrs.get('aria-expanded')).toBe('false');
    expect(vars.get('--flip-card-flip-angle')).toBe('0deg');
    expect(vars.get('--flip-card-ratio')).toBe('63/88');
    expect(vars.get('--holo-mask-image')).toBe('url("/front.svg")');
    expect(vars.get('--holo-mask-image-back')).toBe(
      'linear-gradient(black, transparent)'
    );
    expect(frontClasses.get('is-facing-away')).toBe(false);
    expect(backClasses.get('is-facing-away')).toBe(true);

    flipCardMotion.syncCardHost(host, { frontContent: 'F' }, true);
    expect(vars.get('--flip-card-flip-angle')).toBe('180deg');
    expect(vars.has('--holo-mask-image')).toBe(false);
    expect(vars.has('--holo-mask-image-back')).toBe(false);
    expect(frontClasses.get('is-facing-away')).toBe(true);
    expect(backClasses.get('is-facing-away')).toBe(false);
  });

  it('guards nested interactive controls while allowing card clicks, keyboard flips, and pointer motion', () => {
    class FakeEl {
      readonly matched: unknown;
      constructor(matched: unknown) {
        this.matched = matched;
      }
      closest(): unknown {
        return this.matched;
      }
    }
    Object.defineProperty(globalThis, 'Element', {
      value: FakeEl,
      configurable: true,
      writable: true,
    });

    const { host, vars, attrs } = createFakeCardHost();
    const innerBtn = new FakeEl({ tag: 'button' });
    const cardSelf = new FakeEl(host);
    const plainChild = new FakeEl(null);

    expect(flipCardMotion.isInteractiveTarget(null, host)).toBe(false);
    expect(flipCardMotion.isInteractiveTarget(innerBtn, host)).toBe(true);
    expect(flipCardMotion.isInteractiveTarget(cardSelf, host)).toBe(false);
    expect(flipCardMotion.isInteractiveTarget(plainChild, host)).toBe(false);

    const onFlip = vi.fn();
    const props: FlipCardProps = {
      frontContent: 'F',
      backContent: 'B',
      defaultFlipped: false,
      onFlip,
    };

    flipCardMotion.handleClick(props, {
      target: innerBtn,
      currentTarget: host,
    });
    expect(onFlip).not.toHaveBeenCalled();

    flipCardMotion.handleClick(props, {
      target: cardSelf,
      currentTarget: host,
    });
    expect(onFlip).toHaveBeenLastCalledWith(true);
    expect(attrs.get('data-flipped')).toBe('true');
    expect(vars.get('--flip-card-flip-angle')).toBe('180deg');

    const preventDefault = vi.fn();
    flipCardMotion.handleKeyDown(props, {
      key: 'Escape',
      preventDefault,
      currentTarget: host,
    });
    expect(preventDefault).not.toHaveBeenCalled();

    flipCardMotion.handleKeyDown(props, {
      key: 'Enter',
      preventDefault,
      currentTarget: host,
    });
    expect(preventDefault).toHaveBeenCalledTimes(1);
    expect(onFlip).toHaveBeenLastCalledWith(false);
    expect(attrs.get('data-flipped')).toBe('false');

    flipCardMotion.handleKeyDown(props, {
      key: ' ',
      preventDefault,
      currentTarget: host,
    });
    expect(preventDefault).toHaveBeenCalledTimes(2);
    expect(onFlip).toHaveBeenLastCalledWith(true);

    const controlledFlip = vi.fn();
    flipCardMotion.toggleFlip(
      {
        frontContent: 'F',
        backContent: 'B',
        isFlipped: true,
        onFlip: controlledFlip,
      },
      host
    );
    expect(controlledFlip).toHaveBeenCalledWith(false);
    expect(attrs.get('data-flipped')).toBe('true');

    flipCardMotion.toggleFlip({ frontContent: 'F' }, host);
    flipCardMotion.toggleFlip(
      { frontContent: 'F', backContent: 'B', defaultFlipped: true },
      {}
    );

    flipCardMotion.handlePointerMove(props, {
      clientX: 300,
      clientY: 50,
      currentTarget: host,
    });
    expect(vars.get('--flip-card-rotate-x')).toBe('15.00deg');
    expect(vars.get('--flip-card-rotate-y')).toBe('15.00deg');
    expect(vars.get('--mouse-x')).toBe('100%');
    expect(vars.get('--sheen-x')).toBe('0%');
    expect(vars.get('--holo-foil-x')).toBe('88%');
    expect(vars.get('--holo-intensity')).toBe('1');
    expect(attrs.get('data-hovering')).toBe('true');

    flipCardMotion.handlePointerLeave(props, host);
    expect(vars.get('--flip-card-rotate-x')).toBe('0.00deg');
    expect(vars.get('--mouse-x')).toBe('50%');
    expect(vars.get('--holo-intensity')).toBe('0');
    expect(attrs.get('data-hovering')).toBe('false');

    flipCardMotion.handlePointerMove(
      { frontContent: 'F', tiltStrength: 0 },
      {
        clientX: 300,
        clientY: 50,
        currentTarget: host,
      }
    );
    flipCardMotion.handlePointerMove(props, {
      clientX: 10,
      clientY: 10,
      currentTarget: {},
    });
    flipCardMotion.handlePointerLeave(
      { frontContent: 'F', tiltStrength: 0 },
      host
    );
    flipCardMotion.handlePointerLeave(props, {});
  });
});
