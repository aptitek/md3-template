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
  const qAllCalls: string[] = [];
  const host: FakeCalNode & { readonly qAllCalls: string[] } = {
    ...makeNode(),
    qAllCalls,
    querySelectorAll: (sel: string) => {
      qAllCalls.push(sel);
      return host.list;
    },
  };
  const ghost = makeNode();
  ghost.children['.calendar_ghost_month'] = makeNode();
  ghost.children['.calendar_ghost_day'] = makeNode();
  ghost.children['.calendar_ghost_weekday'] = makeNode();

  const gridVars: Record<string, string> = {};
  const grid = {
    ...makeNode(),
    style: {
      setProperty: (k: string, v: string) => {
        gridVars[k] = v;
      },
    },
  };
  const month = makeNode('December');
  const year = makeNode('2026');
  const dayNum = makeNode('1');
  const weekday = makeNode('Tuesday');
  const weekBadge = makeNode('W49');

  host.children['.calendar_grid'] = grid;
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

  return {
    host,
    ghost,
    gridVars,
    month,
    year,
    dayNum,
    weekday,
    weekBadge,
    target,
  };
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
    expect(dom.gridVars['--cal-sel-col']).toBe('1');
    expect(dom.gridVars['--cal-sel-row']).toBe('0');

    const emitted: unknown[] = [];
    calendarDom.makeStep(initial, 1, (d) => emitted.push(d))({
      currentTarget: dom.target,
    });
    expect(dom.host.qAllCalls).toContain('[data-cal-cell]');
    expect(dom.dayNum.state.text).toBe('8');
    expect(dom.month.state.text).toBe('December');
    expect(dom.year.state.text).toBe('2026');
    expect(dom.weekday.state.text).toBe('Tuesday');
    expect(dom.weekBadge.state.text).toBe('W50');
    expect(dom.host.list[1]?.attrs['data-date']).toBe('2026-12-08');
    expect(dom.host.list[1]?.attrs['data-selected']).toBe('true');
    expect(dom.host.list[1]?.attrs['aria-selected']).toBe('true');
    expect(dom.host.list[1]?.attrs['data-outside']).toBe('false');
    expect(dom.host.list[1]?.state.text).toBe('8');
    expect(dom.host.list[0]?.attrs['data-selected']).toBe('false');
    expect(dom.gridVars['--cal-sel-col']).toBe('1');
    expect(dom.gridVars['--cal-sel-row']).toBe('0');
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
    expect(dom.gridVars['--cal-sel-col']).toBe('3');
    expect(dom.host.attrs['data-date']).toBe('2026-12-03');
    expect(dom.ghost.attrs['data-tear']).toBe('prev-b');
    // Extra DOM cell beyond cells.length is ignored safely, and primitive closest() result is ignored
    dom.host.list.push(makeNode());
    calendarDom.makeSelectCell(initial, '2026-12-04', (d) => emitted.push(d))({
      currentTarget: dom.target,
    });
    expect(dom.dayNum.state.text).toBe('4');
    calendarDom.makeStep(
      initial,
      1
    )({
      currentTarget: { closest: () => 'primitive' } as unknown as EventTarget,
    });
    // Non-grid view does not patch grid cells
    const simpleDom = makeCalendarDom();
    const simpleState = calendarMath.resolveState({
      view: 'simple',
      value: { year: 2026, month: 12, day: 1 },
    });
    calendarDom.bindHost(simpleDom.host, simpleState);
    calendarDom.makeStep(
      simpleState,
      1
    )({
      currentTarget: simpleDom.target,
    });
    expect(simpleDom.host.qAllCalls).toEqual([]);
    expect(
      calendarDom.resolveDir(
        { year: 2026, month: 12, day: 1 },
        { year: 2026, month: 12, day: 1 }
      )
    ).toBe(-1);
    const bareGhostAttrs: Record<string, string> = {};
    const bareGhostHost = {
      setAttribute: () => {},
      replaceChildren: () => {},
      querySelector: (sel: string) =>
        sel === '.calendar_tear_ghost'
          ? {
              setAttribute: (k: string, v: string) => {
                bareGhostAttrs[k] = v;
              },
              replaceChildren: () => {},
            }
          : null,
    };
    calendarDom.makeStep(
      simpleState,
      1
    )({
      currentTarget: {
        closest: () => bareGhostHost,
      } as unknown as EventTarget,
    });
    expect(bareGhostAttrs['data-tear']).toBe('next-a');
    calendarDom.makeSelectCell(initial, '2026-11-29', (d) => emitted.push(d))({
      currentTarget: dom.target,
    });
    expect(dom.host.attrs['data-date']).toBe('2026-11-29');
    expect(dom.ghost.attrs['data-tear']).toBe('prev-a');
    const liveCellTarget = {
      closest: (sel: string) => (sel === '.calendar' ? dom.host : null),
      querySelector: (sel: string) =>
        sel === '[data-cal-cell]'
          ? {
              getAttribute: (n: string) =>
                n === 'data-date' ? '2026-12-05' : null,
            }
          : null,
    } as unknown as EventTarget;
    calendarDom.makeSelectCell(initial, '2026-12-01', (d) => emitted.push(d))({
      currentTarget: liveCellTarget,
    });
    expect(dom.host.attrs['data-date']).toBe('2026-12-05');
    expect(emitted).toHaveLength(8);

    // Non-readonly invalid key is ignored; undefined event args are safe
    calendarDom.selectDateKey(dom.target, {
      state: initial,
      key: 'invalid-date',
      onChange: (d) => emitted.push(d),
    });
    calendarDom.makeStep(initial, 1)();
    calendarDom.makeSelectCell(initial, '2026-12-03')();
    expect(emitted).toHaveLength(8);

    // Cross-year step verifies month/year/weekday text updates and propKey re-bind
    const dec31 = calendarMath.resolveState({
      view: 'month',
      value: { year: 2026, month: 12, day: 31 },
    });
    const dom2 = makeCalendarDom();
    calendarDom.bindHost(dom2.host, dec31);
    expect(dom2.gridVars['--cal-sel-row']).toBe('4');
    calendarDom.makeStep(dec31, 1)({ currentTarget: dom2.target });
    expect(dom2.month.state.text).toBe('January');
    expect(dom2.year.state.text).toBe('2027');
    expect(dom2.weekday.state.text).toBe('Sunday');
    calendarDom.bindHost(dom2.host, { ...dec31, locale: 'fr' });
    calendarDom.makeStep(
      { ...dec31, locale: 'fr' },
      1
    )({
      currentTarget: dom2.target,
    });
    expect(dom2.month.state.text).toBe('Janvier');

    // Simple view bindHost does not touch grid selector pill
    const domSimple = makeCalendarDom();
    calendarDom.bindHost(
      domSimple.host,
      calendarMath.resolveState({ view: 'simple' })
    );
    expect(domSimple.gridVars['--cal-sel-col']).toBe(undefined);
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
