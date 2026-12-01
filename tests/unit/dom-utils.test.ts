import { describe, expect, it } from 'vitest';
import { domUtils } from '../../src/theme/dom-utils.ts';

describe('dom-utils shared helpers', () => {
  it('safely reads properties, numbers, calls methods, clamps, and pads', () => {
    expect(domUtils.prop({ a: 1 }, 'a')).toBe(1);
    expect(domUtils.prop(null, 'a')).toBeNull();
    expect(domUtils.num({ x: 42, y: 'no' }, 'x')).toBe(42);
    expect(domUtils.num({ y: 'no' }, 'y')).toBe(0);
    expect(domUtils.call({ fn: (n: number) => n + 1 }, 'fn', 4)).toBe(5);
    expect(domUtils.call({ fn: 123 }, 'fn', 4)).toBeNull();
    expect(domUtils.closest({ closest: (s: string) => s }, '.x')).toBe('.x');
    expect(domUtils.closest(null, '.x')).toBeNull();
    expect(domUtils.clamp(15, 0, 10)).toBe(10);
    expect(domUtils.clamp(-3, 0, 10)).toBe(0);
    expect(domUtils.pad2(7)).toBe('07');
    expect(domUtils.pad2(-2)).toBe('00');
    expect(domUtils.asElement(null)).toBeNull();
    expect(domUtils.getDocRoot()).toBeNull();
    expect(domUtils.readCssVars(null)).toBeUndefined();
    const prevCs = globalThis.getComputedStyle;
    Reflect.set(globalThis, 'getComputedStyle', () => ({
      getPropertyValue: () => 'ok',
    }));
    try {
      expect(domUtils.readCssVars(null)).toBeUndefined();
    } finally {
      Reflect.set(globalThis, 'getComputedStyle', prevCs);
    }
    const id = domUtils.requestTick(() => {});
    domUtils.cancelTick(id);
    expect(typeof domUtils.watchResize(null, () => {})).toBe('function');
    expect(typeof domUtils.watchTheme(() => {})).toBe('function');
  });
});
