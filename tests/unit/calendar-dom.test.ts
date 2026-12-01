import { describe, expect, it } from 'vitest';
import { calendarDom } from '../../src/theme/calendar-dom.ts';
import { calendarMath } from '../../src/theme/calendar-math.ts';

type FakeCalNode = {
  readonly attrs: Record<string, string>;
  readonly state: { text: string };
  readonly children: Record<string, FakeCalNode>;
  readonly list: FakeCalNode[];
  readonly getAttribute: (name: string) => string | null;
  readonly setAttribute: (name: string, value: string) => void;
  readonly replaceChildren: (...parts: readonly string[]) => void;
  readonly querySelector: (sel: string) => FakeCalNode | null;
  readonly querySelectorAll: (sel: string) => FakeCalNode[];
};

function makeNode(initial = ''): FakeCalNode {
  const map = new Map<string, string>();
  const state = { text: initial };
  const children: Record<string, FakeCalNode> = {};
  const list: FakeCalNode[] = [];
  const attrs: Record<string, string> = {};
  return {
    attrs,
    state,
    children,
    list,
    getAttribute: (k) => map.get(k) ?? null,
    setAttribute: (k, v) => {
      map.set(k, v);
      attrs[k] = v;
    },
    replaceChildren: (...items) => {
      state.text = items.join('');
    },
    querySelector: (q) => children[q] ?? null,
    querySelectorAll: () => list,
  };
}

function makeCalendarDom() {
  const host = makeNode();
  const ghost = makeNode();
  ghost.children['.calendar_ghost_month'] = makeNode();
  ghost.children['.calendar_ghost_day'] = makeNode();
  ghost.children['.calendar_ghost_weekday'] = makeNode();

  const month = makeNode('December');
  const year = makeNode('2026');
  const dayNum = makeNode('1');
  const weekday = makeNode('Tuesday');
  const weekBadge = makeNode('W49');

  host.children['.calendar_tear_ghost'] = ghost;
  host.children['.calendar_month'] = month;
  host.children['.calendar_year'] = year;
  host.children['.calendar_day_num'] = dayNum;
  host.children['.calendar_weekday'] = weekday;
  host.children['.calendar_week_badge'] = weekBadge;

  for (let i = 0; i < 7; i += 1) {
    const cell = makeNode();
    cell.children['.calendar_cell_day'] = makeNode(String(i + 1));
    host.list.push(cell);
  }

  const target = {
    closest: (sel: string) => (sel === '.calendar' ? host : null),
  } as unknown as EventTarget;

  return { host, ghost, month, year, dayNum, weekday, weekBadge, target };
}

describe('calendar-dom live tear-off controller', () => {
  it('triggers flying tear-off ghost sheet and patches live DOM on next/prev & cell selection', () => {
    const initial = calendarMath.resolveState({
      view: 'week',
      value: { year: 2026, month: 12, day: 1 },
    });
    const dom = makeCalendarDom();
    calendarDom.bindHost(null, initial);
    calendarDom.bindHost(dom.host, initial);

    const emitted: unknown[] = [];
    calendarDom.makeStep(initial, 1, (d) => emitted.push(d))({
      currentTarget: dom.target,
    });
    expect(dom.dayNum.state.text).toBe('8');
    expect(dom.ghost.attrs['data-tear']).toBe('next-a');
    expect(dom.ghost.state.text).toBe('1');
    // Re-binding with the same initial prop preserves the live navigated date
    calendarDom.bindHost(dom.host, initial);
    calendarDom.makeStep(initial, 1, (d) => emitted.push(d))({
      currentTarget: dom.target,
    });
    expect(dom.dayNum.state.text).toBe('15');
    calendarDom.makeStep(initial, -1, (d) => emitted.push(d))({
      currentTarget: dom.target,
    });
    expect(dom.dayNum.state.text).toBe('8');

    calendarDom.makeStep(initial, -1, (d) => emitted.push(d))({
      currentTarget: dom.target,
    });
    expect(dom.dayNum.state.text).toBe('1');
    expect(dom.ghost.attrs['data-tear']).toBe('prev-b');

    calendarDom.makeSelectCell(initial, '2026-12-03', (d) => emitted.push(d))({
      currentTarget: dom.target,
    });
    expect(dom.dayNum.state.text).toBe('3');
    expect(dom.host.attrs['data-date']).toBe('2026-12-03');
    expect(emitted).toHaveLength(5);
    expect(typeof calendarDom.bindHost).toBe('function');
  });

  it('handles keyboard arrows, PageUp/PageDown, readonly guards, and invalid keys', () => {
    const initial = calendarMath.resolveState({
      view: 'month',
      value: { year: 2026, month: 12, day: 10 },
    });
    const dom = makeCalendarDom();
    calendarDom.bindHost(dom.host, initial);

    const emitted: unknown[] = [];
    const prevented: string[] = [];
    const fire = (key: string, target: EventTarget | null = dom.target) =>
      calendarDom.handleKeyDown(
        {
          key,
          currentTarget: target,
          preventDefault: () => prevented.push(key),
        },
        initial,
        (d) => emitted.push(d)
      );

    fire('ArrowRight');
    fire('ArrowDown');
    fire('PageDown');
    fire('PageUp');
    fire('Tab');
    expect(emitted).toEqual([
      { year: 2026, month: 12, day: 11 },
      { year: 2026, month: 12, day: 18 },
      { year: 2027, month: 1, day: 18 },
      { year: 2026, month: 12, day: 18 },
    ]);
    expect(prevented).toHaveLength(4);

    const ro = calendarMath.resolveState({ mode: 'readonly' });
    calendarDom.stepFromTarget(null, {
      state: ro,
      dir: 1,
      onChange: (d) => emitted.push(d),
    });
    calendarDom.selectDateKey(null, {
      state: ro,
      key: 'bad',
      onChange: (d) => emitted.push(d),
    });
    calendarDom.handleKeyDown(
      { key: 'ArrowRight', currentTarget: null, preventDefault: () => {} },
      ro,
      (d) => emitted.push(d)
    );
    expect(emitted).toHaveLength(4);
  });

  it('alternates tear tokens and safely ignores minimal hosts without optional DOM helpers', () => {
    const simple = calendarMath.resolveState({
      view: 'simple',
      value: { year: 2026, month: 12, day: 1 },
    });
    const dom = makeCalendarDom();
    calendarDom.bindHost(dom.host, simple);
    calendarDom.stepFromTarget(dom.target, { state: simple, dir: 1 });
    expect(dom.ghost.attrs['data-tear']).toBe('next-a');
    calendarDom.stepFromTarget(dom.target, { state: simple, dir: 1 });
    expect(dom.ghost.attrs['data-tear']).toBe('next-b');

    const minimalHost = {
      setAttribute: () => {},
    };
    const minimalTarget = {
      closest: () => minimalHost,
    } as unknown as EventTarget;
    calendarDom.bindHost(minimalHost, { ...simple, view: 'week' });
    calendarDom.stepFromTarget(minimalTarget, { state: simple, dir: 1 });
    calendarDom.selectDateKey(
      { closest: 'not-a-fn' } as unknown as EventTarget,
      {
        state: simple,
        key: 'bad-key',
      }
    );
    expect(dom.dayNum.state.text).toBe('3');
    expect(typeof calendarDom.stepFromTarget).toBe('function');
  });
});
