import { M3eButton } from '@m3e/react/button';
import { M3eIcon } from '@m3e/react/icon';
import { type ReactElement, useState } from 'react';
import { Box } from 'styled-system/jsx';
import { DEFAULT_LOCALE } from '../../i18n/locales';
import { resolveA11yString, type A11yStringKey } from '../../i18n/strings';
import { calendarMath } from '../../theme/calendar-math';
import {
  scheduleMath,
  type ScheduleCalendarProps,
} from '../../theme/schedule-math';
import { ScheduleViews } from '../molecules/schedule-views';

type Cfg = ReturnType<typeof scheduleMath.resolveConfig>;
type NavCtx = {
  readonly date: Cfg['initDate'];
  readonly view: Cfg['initView'];
  readonly lang: Cfg['lang'];
  readonly onStep: (dir: 1 | -1) => void;
  readonly onToday: () => void;
  readonly onView: (v: Cfg['initView']) => void;
};

const label = (p: ScheduleCalendarProps, k: A11yStringKey): string =>
  resolveA11yString(p.locale ?? DEFAULT_LOCALE, k);
const rootCls = (c?: string) => (c ? `schedule_cal ${c}` : 'schedule_cal');
const badge = (text?: string) =>
  text ? <Box className="schedule_event_badge">{text}</Box> : null;

const navBtn = (p: ScheduleCalendarProps, ctx: NavCtx, dir: 1 | -1) => {
  const m = calendarMath.getNavMeta(dir);
  return (
    <M3eButton
      variant="text"
      className="schedule_icon_btn"
      aria-label={label(p, m.key)}
      data-testid={dir === -1 ? 'schedule-prev' : 'schedule-next'}
      onClick={() => ctx.onStep(dir)}
    >
      <M3eIcon name={m.icon} aria-hidden="true" />
    </M3eButton>
  );
};

const renderNav = (p: ScheduleCalendarProps, ctx: NavCtx) => (
  <Box className="schedule_nav">
    {navBtn(p, ctx, -1)}
    <M3eButton
      variant="tonal"
      className="schedule_today_btn"
      data-testid="schedule-today"
      onClick={ctx.onToday}
    >
      {label(p, 'scheduleToday')}
    </M3eButton>
    {navBtn(p, ctx, 1)}
    <Box className="schedule_heading" data-testid="schedule-heading">
      {scheduleMath.formatHeading(ctx.date, ctx.view, ctx.lang)}
    </Box>
  </Box>
);

const renderViews = (ctx: NavCtx) => (
  <Box className="schedule_views">
    {scheduleMath.VIEW_ORDER.map((v) => (
      <M3eButton
        key={v}
        variant={ctx.view === v ? 'filled' : 'text'}
        className="schedule_view_btn"
        aria-pressed={ctx.view === v}
        data-testid={`schedule-view-${v}`}
        onClick={() => ctx.onView(v)}
      >
        {scheduleMath.viewLabel(v, ctx.lang)}
      </M3eButton>
    ))}
  </Box>
);

const agendaRow = (
  it: ReturnType<typeof scheduleMath.groupAgenda>[number]['items'][number],
  p: ScheduleCalendarProps
) => (
  <Box
    key={it.event.id}
    role="button"
    tabIndex={0}
    className="schedule_agenda_row"
    data-tone={it.tone}
    onClick={() => p.onEventClick?.(it.event)}
    onKeyDown={scheduleMath.onKeyActivate(() => p.onEventClick?.(it.event))}
  >
    <Box className="schedule_agenda_time">{it.timeRange}</Box>
    <Box className="schedule_agenda_title">{it.event.title}</Box>
    <Box className="schedule_agenda_dur">{it.duration}</Box>
    {badge(it.event.badge)}
  </Box>
);

const renderAgenda = (p: ScheduleCalendarProps, cfg: Cfg) => {
  const groups = scheduleMath.groupAgenda(cfg.events, cfg.lang);
  if (groups.length === 0)
    return <Box className="schedule_empty">{label(p, 'scheduleEmpty')}</Box>;
  return (
    <Box className="schedule_agenda" data-testid="schedule-agenda">
      {groups.map((g) => (
        <Box key={g.dateKey} className="schedule_agenda_day">
          <Box className="schedule_agenda_heading">{g.heading}</Box>
          {g.items.map((it) => agendaRow(it, p))}
        </Box>
      ))}
    </Box>
  );
};

const renderPanel = (p: ScheduleCalendarProps, ctx: NavCtx, cfg: Cfg) =>
  ctx.view === 'agenda' ? (
    renderAgenda(p, cfg)
  ) : (
    <ScheduleViews
      date={ctx.date}
      view={ctx.view}
      lang={cfg.lang}
      hours={cfg.hours}
      events={cfg.events}
      readonly={p.readonly}
      onEventClick={p.onEventClick}
      onSlotClick={p.onSlotClick}
    />
  );

const renderShell = (p: ScheduleCalendarProps, ctx: NavCtx, cfg: Cfg) => (
  <Box
    id={p.id}
    className={rootCls(p.className)}
    role="region"
    aria-label={p.ariaLabel ?? label(p, 'scheduleLabel')}
    data-view={ctx.view}
    data-testid={p.dataTestId ?? 'schedule-calendar'}
  >
    <Box className="schedule_toolbar">
      {renderNav(p, ctx)}
      {renderViews(ctx)}
    </Box>
    {renderPanel(p, ctx, cfg)}
  </Box>
);

export function ScheduleCalendar(props: ScheduleCalendarProps): ReactElement {
  const cfg = scheduleMath.resolveConfig(props);
  const [date, setDate] = useState(cfg.initDate);
  const [view, setView] = useState(cfg.initView);
  const onStep = (d: 1 | -1) =>
    setDate(scheduleMath.stepScheduleDate(date, view, d));
  const onToday = () => setDate(cfg.initDate);
  const ctx = { date, view, lang: cfg.lang, onStep, onToday, onView: setView };
  return renderShell(props, ctx, cfg);
}
