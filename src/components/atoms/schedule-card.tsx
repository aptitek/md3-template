import type { ReactElement } from 'react';
import { Box } from 'styled-system/jsx';
import { scheduleDrag } from '../../theme/schedule-drag';
import { scheduleMath, type ScheduleEvent } from '../../theme/schedule-math';

type GridItem = ReturnType<typeof scheduleMath.layoutDayEvents>[number];
type AgendaItem = ReturnType<
  typeof scheduleMath.groupAgenda
>[number]['items'][number];
type Bounds = { readonly startHour: number; readonly endHour: number };

type ScheduleCardProps = {
  readonly item?: GridItem;
  readonly agenda?: AgendaItem;
  readonly bounds?: Bounds;
  readonly readonly?: boolean;
  readonly onEventClick?: (e: ScheduleEvent) => void;
  readonly onEventChange?: (e: ScheduleEvent) => void;
};

const opt = (cls: string, txt?: string) =>
  txt ? <Box className={cls}>{txt}</Box> : null;
const grip = (edge: 'start' | 'end', ro?: boolean) =>
  ro ? null : <Box className="schedule_resize_handle" data-edge={edge} />;

const renderAgenda = (it: AgendaItem, onClick?: (e: ScheduleEvent) => void) => (
  <Box
    role="button"
    tabIndex={0}
    className="schedule_agenda_row"
    data-tone={it.tone}
    onClick={() => onClick?.(it.event)}
    onKeyDown={scheduleMath.onKeyActivate(() => onClick?.(it.event))}
  >
    <Box className="schedule_agenda_time">{it.timeRange}</Box>
    <Box className="schedule_agenda_title">{it.event.title}</Box>
    <Box className="schedule_agenda_dur">{it.duration}</Box>
    {opt('schedule_event_badge', it.event.badge)}
  </Box>
);

const renderBody = (it: GridItem, onClick?: (e: ScheduleEvent) => void) => (
  <Box
    role="button"
    tabIndex={0}
    className="schedule_event_btn"
    aria-label={`${it.event.title} ${it.timeRange}`}
    onClick={(e) =>
      scheduleDrag.fireIfNotDragged(e.currentTarget.parentElement, () =>
        onClick?.(it.event)
      )
    }
    onKeyDown={scheduleMath.onKeyActivate(() => onClick?.(it.event))}
  >
    <Box className="schedule_event_head">
      <Box className="schedule_event_title">{it.event.title}</Box>
      {opt('schedule_event_badge', it.event.badge)}
    </Box>
    <Box className="schedule_event_meta">{it.timeRange}</Box>
    {opt('schedule_event_sub', it.event.subtitle)}
  </Box>
);

const renderGrid = (item: GridItem, props: ScheduleCardProps): ReactElement => {
  const { bounds, readonly, onEventChange, onEventClick } = props;
  if (!bounds) return <Box className="schedule_empty" />;
  return (
    <Box
      ref={(el) => scheduleMath.applyEventVars(el, item)}
      className="schedule_event"
      data-tone={item.tone}
      data-editable={String(!readonly)}
      data-testid={`schedule-event-${item.event.id}`}
      onPointerDown={(e) =>
        scheduleDrag.startDrag(e, item.event, { bounds, readonly })
      }
      onPointerMove={scheduleDrag.moveDrag}
      onPointerUp={(e) => scheduleDrag.endDrag(e, onEventChange)}
      onPointerCancel={(e) => scheduleDrag.endDrag(e, onEventChange)}
    >
      {grip('start', readonly)}
      {renderBody(item, onEventClick)}
      {grip('end', readonly)}
    </Box>
  );
};

export function ScheduleCard(props: ScheduleCardProps): ReactElement {
  if (props.agenda) return renderAgenda(props.agenda, props.onEventClick);
  if (!props.item) return <Box className="schedule_empty" />;
  return renderGrid(props.item, props);
}
