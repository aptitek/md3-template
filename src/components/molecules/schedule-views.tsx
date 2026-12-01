import { M3eButton } from '@m3e/react/button';
import type { ReactElement } from 'react';
import { Box } from 'styled-system/jsx';
import { calendarMath } from '../../theme/calendar-math';
import {
  scheduleMath,
  type ScheduleCalendarProps,
  type ScheduleEvent,
} from '../../theme/schedule-math';
import { ScheduleCard } from '../atoms/schedule-card';

type Cell = ReturnType<typeof calendarMath.buildWeekCells>[number];
type ViewsProps = {
  readonly date: typeof scheduleMath.DEFAULT_DATE;
  readonly view: NonNullable<ScheduleCalendarProps['initialView']>;
  readonly lang: 'en' | 'fr';
  readonly hours: readonly number[];
  readonly events: readonly ScheduleEvent[];
  readonly readonly?: boolean;
  readonly onEventClick?: (e: ScheduleEvent) => void;
  readonly onEventChange?: (e: ScheduleEvent) => void;
  readonly onSlotClick?: (iso: string) => void;
};

const keyAct = (ev: ScheduleEvent, p: ViewsProps) =>
  scheduleMath.onKeyActivate(() => p.onEventClick?.(ev));

const renderSlot = (iso: string, busy: boolean, p: ViewsProps) =>
  busy ? (
    <Box key={iso} className="schedule_slot" aria-hidden="true" />
  ) : (
    <M3eButton
      key={iso}
      variant="text"
      className="schedule_slot"
      disabled={Boolean(p.readonly)}
      aria-label={iso}
      onClick={() => p.onSlotClick?.(iso)}
    />
  );

const dayCol = (d: Cell, p: ViewsProps) => {
  const b = { startHour: p.hours[0] ?? 8, endHour: (p.hours.at(-1) ?? 19) + 1 };
  const evs = scheduleMath.layoutDayEvents(p.events, d.key, b);
  return (
    <Box key={d.key} className="schedule_col" data-date={d.key}>
      {p.hours.map((h) =>
        renderSlot(
          scheduleMath.buildSlotIso(d.key, h),
          scheduleMath.isSlotBusy(evs, h, b),
          p
        )
      )}
      {evs.map((it) => (
        <ScheduleCard
          key={it.event.id}
          item={it}
          bounds={b}
          readonly={p.readonly}
          onEventClick={p.onEventClick}
          onEventChange={p.onEventChange}
        />
      ))}
    </Box>
  );
};

const daysHead = (days: readonly Cell[]) => (
  <Box className="schedule_days_head">
    <Box className="schedule_gutter_head" aria-hidden="true" />
    {days.map((d) => (
      <Box
        key={d.key}
        className="schedule_day_head"
        data-selected={String(d.isSelected)}
      >
        <Box className="schedule_day_wd">{d.weekdayShort}</Box>
        <Box className="schedule_day_num">{d.day}</Box>
      </Box>
    ))}
  </Box>
);

const timeGrid = (p: ViewsProps) => {
  const days = scheduleMath.buildDayList(p.date, p.view, p.lang);
  return (
    <Box
      className="schedule_timegrid"
      data-cols={String(days.length)}
      role="group"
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

const monthCell = (c: Cell, p: ViewsProps) => (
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
          onKeyDown={keyAct(it.event, p)}
        >
          {it.event.title}
        </Box>
      ))}
  </Box>
);

const monthGrid = (p: ViewsProps) => (
  <Box className="schedule_month_wrap" role="group">
    <Box className="schedule_month_head">
      {calendarMath.getWeekdayHeaders(p.lang).map((wd) => (
        <Box key={wd} className="schedule_month_wd">
          {wd}
        </Box>
      ))}
    </Box>
    <Box className="schedule_month_grid">
      {calendarMath.buildMonthCells(p.date, p.lang).map((c) => monthCell(c, p))}
    </Box>
  </Box>
);

export function ScheduleViews(props: ViewsProps): ReactElement {
  return props.view === 'month' ? monthGrid(props) : timeGrid(props);
}
