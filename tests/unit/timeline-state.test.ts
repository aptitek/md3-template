import { describe, expect, it, vi } from 'vitest';
import { timelineState } from '../../src/theme/timeline-state.ts';

describe('timeline-state pure helpers', () => {
  it('clamps, normalizes children, resolves arrow keys, and resolves config', () => {
    expect(timelineState.clampIndex(-2, 4)).toBe(0);
    expect(timelineState.clampIndex(9, 4)).toBe(3);
    expect(timelineState.clampIndex(2, 0)).toBe(0);

    expect(timelineState.toChildren(undefined)).toEqual([]);
    expect(timelineState.toChildren('one')).toEqual(['one']);
    expect(timelineState.toChildren(['a', 'b'])).toEqual(['a', 'b']);

    expect(timelineState.resolveDir('ArrowLeft', 'horizontal')).toBe(-1);
    expect(timelineState.resolveDir('ArrowRight', 'horizontal')).toBe(1);
    expect(timelineState.resolveDir('ArrowUp', 'vertical')).toBe(-1);
    expect(timelineState.resolveDir('ArrowDown', 'vertical')).toBe(1);
    expect(timelineState.resolveDir('Escape', 'horizontal')).toBe(0);
    expect(timelineState.resolveConfig({ entries: [] })).toEqual({
      orientation: 'vertical',
      horiz: false,
      step: false,
      between: false,
      initial: 0,
    });
    expect(
      timelineState.resolveConfig({
        orientation: 'horizontal',
        scrollMode: 'step',
        labelPlacement: 'between',
        entries: [],
      })
    ).toEqual({
      orientation: 'horizontal',
      horiz: true,
      step: true,
      between: true,
      initial: 0,
    });
  });

  it('scrolls active item into view safely', () => {
    const scrollIntoView = vi.fn();
    const host = {
      closest: (sel: string) =>
        sel === '.tl'
          ? {
              querySelector: (q: string) =>
                q === '[data-index="2"]' ? { scrollIntoView } : null,
            }
          : null,
    };
    timelineState.scrollToEntry(host, 2);
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    expect(scrollIntoView).toHaveBeenCalledWith({
      behavior: 'smooth',
      inline: 'center',
    });
    expect(timelineState.isLocked(timelineState.lockMs(500))).toBe(true);
    expect(timelineState.isLocked(timelineState.lockMs(-10))).toBe(false);
    const nowSpy = vi.spyOn(Date, 'now').mockReturnValue(1000);
    expect(timelineState.isLocked(1000)).toBe(false);
    nowSpy.mockRestore();
    timelineState.scrollToEntry(host, 5);
    timelineState.scrollToEntry(null, 0);
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
  });

  it('resolves the entry closest to the horizontal track center on scroll', () => {
    const mk = (left: number, width: number) => ({
      getBoundingClientRect: () => ({ left, width }),
    });
    const track = {
      getBoundingClientRect: () => ({ left: 100, width: 400 }),
      querySelectorAll: (sel: string) =>
        sel === '[data-index]' ? [mk(100, 20), mk(200, 200), mk(450, 200)] : [],
    };
    expect(timelineState.resolveScrolledIndex(track, 0)).toBe(1);
    const tieTrack = {
      getBoundingClientRect: () => ({ left: 0, width: 400 }),
      querySelectorAll: () => [mk(100, 100), mk(200, 100)],
    };
    expect(timelineState.resolveScrolledIndex(tieTrack)).toBe(0);
    expect(timelineState.resolveScrolledIndex(null)).toBe(-1);
    expect(timelineState.resolveScrolledIndex(null, 2)).toBe(2);
    expect(timelineState.resolveScrolledIndex({}, -1)).toBe(-1);
  });
});
