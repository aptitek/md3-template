import { M3eButton } from '@m3e/react/button';
import type { ReactElement } from 'react';
import { Box } from 'styled-system/jsx';
import { calendarMath } from '../../theme/calendar-math';
import {
  scheduleMath,
  type ScheduleCalendarProps,
  type ScheduleEvent,
} from '../../theme/schedule-math';

type Positioned = ReturnType<typeof scheduleMath.layoutDayEvents>[number];
type DayCell = ReturnType<typeof calendarMath.buildWeekCells>[number];

type ScheduleViewsProps = {
  readonly date: typeof scheduleMath.DEFAULT_DATE;
  readonly view: NonNullable<ScheduleCalendarProps['initialView']>;
  readonly lang: 'en' | 'fr';
  readonly hours: readonly number[];
  readonly events: readonly ScheduleEvent[];
  readonly readonly?: boolean;
  readonly onEventClick?: (e: ScheduleEvent) => void;
  readonly onSlotClick?: (iso: string) => void;
};

const opt = (cls: string, text?: string) =>
  text ? <Box className={cls}>{text}</Box> : null;

const evCard = (it: Positioned, onClick?: (e: ScheduleEvent) => void) => (
  <Box
    key={it.event.id}
    ref={(el) => scheduleMath.applyEventVars(el, it)}
    className="schedule_event"
    data-tone={it.tone}
    data-testid={`schedule-event-${it.event.id}`}
  >
    <Box
      role="button"
      tabIndex={0}
      className="schedule_event_btn"
      aria-label={`${it.event.title} ${it.timeRange}`}
      onClick={() => onClick?.(it.event)}
      onKeyDown={scheduleMath.onKeyActivate(() => onClick?.(it.event))}
    >
      <Box className="schedule_event_head">
        <Box className="schedule_event_title">{it.event.title}</Box>
        {opt('schedule_event_badge', it.event.badge)}
      </Box>
      <Box className="schedule_event_meta">{it.timeRange}</Box>
      {opt('schedule_event_sub', it.event.subtitle)}
    </Box>
  </Box>
);

const dayCol = (d: DayCell, p: ScheduleViewsProps) => {
  const b = { startHour: p.hours[0] ?? 8, endHour: (p.hours.at(-1) ?? 19) + 1 };
  const evs = scheduleMath.layoutDayEvents(p.events, d.key, b);
  return (
    <Box key={d.key} className="schedule_col" data-date={d.key}>
      {p.hours.map((h) => (
        <M3eButton
          key={h}
          variant="text"
          className="schedule_slot"
          disabled={Boolean(p.readonly)}
          aria-label={scheduleMath.buildSlotIso(d.key, h)}
          onClick={() => p.onSlotClick?.(scheduleMath.buildSlotIso(d.key, h))}
        />
      ))}
      {evs.map((it) => evCard(it, p.onEventClick))}
    </Box>
  );
};

const daysHead = (days: readonly DayCell[]) => (
  <Box className="schedule_days_head" role="row">
    <Box className="schedule_gutter_head" aria-hidden="true" />
    {days.map((d) => (
      <Box
        key={d.key}
        className="schedule_day_head"
        data-selected={String(d.isSelected)}
        role="columnheader"
      >
        <Box className="schedule_day_wd">{d.weekdayShort}</Box>
        <Box className="schedule_day_num">{d.day}</Box>
      </Box>
    ))}
  </Box>
);

const timeGrid = (p: ScheduleViewsProps) => {
  const days = scheduleMath.buildDayList(p.date, p.view, p.lang);
  return (
    <Box
      className="schedule_timegrid"
      data-cols={String(days.length)}
      role="grid"
    >
      {daysHead(days)}
      <Box className="schedule_grid_body">
        <Box className="schedule_gutter">
          {p.hours.map((h) => (
            <Box key={h} className="schedule_hour_label">
              {scheduleMath.formatTime(h * 60)}
            </Box>
          ))}
        </Box>
        <Box className="schedule_cols">{days.map((d) => dayCol(d, p))}</Box>
      </Box>
    </Box>
  );
};

const monthCell = (c: DayCell, p: ScheduleViewsProps) => (
  <Box
    key={c.key}
    className="schedule_month_cell"
    data-outside={String(!c.isCurrentMonth)}
    data-selected={String(c.isSelected)}
  >
    <Box className="schedule_month_num">{c.day}</Box>
    {scheduleMath
      .layoutDayEvents(p.events, c.key, { startHour: 0, endHour: 24 })
      .map((it) => (
        <Box
          key={it.event.id}
          role="button"
          tabIndex={0}
          className="schedule_month_pill"
          data-tone={it.tone}
          onClick={() => p.onEventClick?.(it.event)}
          onKeyDown={scheduleMath.onKeyActivate(() =>
            p.onEventClick?.(it.event)
          )}
        >
          {it.event.title}
        </Box>
      ))}
  </Box>
);

const monthGrid = (p: ScheduleViewsProps) => (
  <Box className="schedule_month_wrap" role="grid">
    <Box className="schedule_month_head" role="row">
      {calendarMath.getWeekdayHeaders(p.lang).map((wd) => (
        <Box key={wd} className="schedule_month_wd" role="columnheader">
          {wd}
        </Box>
      ))}
    </Box>
    <Box className="schedule_month_grid">
      {calendarMath.buildMonthCells(p.date, p.lang).map((c) => monthCell(c, p))}
    </Box>
  </Box>
);

export function ScheduleViews(props: ScheduleViewsProps): ReactElement {
  return props.view === 'month' ? monthGrid(props) : timeGrid(props);
}
