import { M3eButton } from '@m3e/react/button';
import { M3eIcon } from '@m3e/react/icon';
import type { ReactElement } from 'react';
import { Box } from 'styled-system/jsx';
import { DEFAULT_LOCALE } from '../../i18n/locales';
import { resolveA11yString, type A11yStringKey } from '../../i18n/strings';
import { calendarDom } from '../../theme/calendar-dom';
import { calendarMath, type CalendarProps } from '../../theme/calendar-math';
import { CalendarSheet } from '../atoms/calendar-sheet';

type Resolved = ReturnType<typeof calendarMath.resolveState>;

const label = (p: CalendarProps, k: A11yStringKey): string =>
  resolveA11yString(p.locale ?? DEFAULT_LOCALE, k);
const isGrid = (v: Resolved['view']): boolean => v === 'week' || v === 'month';

const renderNav = (dir: 1 | -1, s: Resolved, p: CalendarProps) => {
  if (s.isReadonly) return null;
  const m = calendarMath.getNavMeta(dir);
  return (
    <M3eButton
      variant="text"
      className="calendar_nav_btn"
      aria-label={label(p, m.key)}
      data-testid={m.testId}
      onClick={calendarDom.makeStep(s, dir, p.onChange)}
    >
      <M3eIcon name={m.icon} aria-hidden="true" />
    </M3eButton>
  );
};

type Cell = ReturnType<typeof calendarMath.buildWeekCells>[number];

const renderCellFace = (c: Cell): ReactElement => (
  <Box
    className="calendar_cell"
    data-cal-cell="true"
    data-date={c.key}
    data-selected={String(c.isSelected)}
    data-outside={String(!c.isCurrentMonth)}
    role="gridcell"
    aria-selected={c.isSelected}
  >
    {String(c.day)}
  </Box>
);

function renderCell(c: Cell, s: Resolved, p: CalendarProps): ReactElement {
  if (s.isReadonly) return <Box key={c.key}>{renderCellFace(c)}</Box>;
  return (
    <M3eButton
      key={c.key}
      variant="text"
      className="calendar_cell_btn"
      aria-label={c.key}
      onClick={calendarDom.makeSelectCell(s, c.key, p.onChange)}
    >
      {renderCellFace(c)}
    </M3eButton>
  );
}

function renderGrid(s: Resolved, p: CalendarProps): ReactElement {
  return (
    <Box
      className="calendar_grid_wrap"
      role="grid"
      aria-label={label(p, 'calendarLabel')}
    >
      <Box className="calendar_grid_head" role="row">
        {calendarMath.getWeekdayHeaders(s.locale).map((h) => (
          <Box key={h} className="calendar_weekday_col" role="columnheader">
            {h}
          </Box>
        ))}
      </Box>
      <Box className="calendar_grid" role="row">
        <Box className="calendar_selector_pill" aria-hidden="true" />
        {calendarMath.buildGridCells(s).map((c) => renderCell(c, s, p))}
      </Box>
    </Box>
  );
}

const renderBody = (s: Resolved, p: CalendarProps): ReactElement => (
  <Box className="calendar_body_wrap">
    {isGrid(s.view) ? (
      renderGrid(s, p)
    ) : (
      <CalendarSheet
        model={calendarMath.buildSheetModel(s)}
        readonly={s.isReadonly}
        tearAriaLabel={label(p, 'calendarTearOff')}
        onTear={calendarDom.makeStep(s, 1, p.onChange)}
      />
    )}
    <Box className="calendar_tear_ghost" aria-hidden="true" />
  </Box>
);

const renderHead = (s: Resolved, p: CalendarProps): ReactElement => (
  <Box className="calendar_header">
    {renderNav(-1, s, p)}
    <Box className="calendar_title_group">
      <Box className="calendar_month" data-testid="calendar-month">
        {calendarMath.formatMonth(s.date.month, s.locale)}
      </Box>
      <Box className="calendar_year" data-testid="calendar-year">
        {String(s.date.year)}
      </Box>
    </Box>
    {renderNav(1, s, p)}
  </Box>
);

function renderPad(s: Resolved, p: CalendarProps): ReactElement {
  const aria = p.ariaLabel ?? label(p, 'calendarLabel');
  if (s.isReadonly)
    return (
      <Box className="calendar_pad" role="group" aria-label={aria}>
        {renderHead(s, p)}
        {renderBody(s, p)}
      </Box>
    );
  return (
    <Box
      className="calendar_pad"
      role="spinbutton"
      tabIndex={0}
      aria-label={aria}
      aria-valuemin={1}
      aria-valuemax={31}
      aria-valuenow={s.date.day}
      onKeyDown={(e) => calendarDom.handleKeyDown(e, s, p.onChange)}
    >
      {renderHead(s, p)}
      {renderBody(s, p)}
    </Box>
  );
}

export function Calendar(props: CalendarProps): ReactElement {
  const s = calendarMath.resolveState(props);
  return (
    <Box
      id={props.id}
      ref={(el) => calendarDom.bindHost(el, s)}
      className={props.className ? `calendar ${props.className}` : 'calendar'}
      data-view={s.view}
      data-mode={s.mode}
      data-date={calendarMath.formatDateKey(s.date)}
      data-testid={props.dataTestId ?? 'calendar'}
    >
      {renderPad(s, props)}
    </Box>
  );
}
export { CalendarSheet };
