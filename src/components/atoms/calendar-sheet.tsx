import { M3eButton } from '@m3e/react/button';
import type { ReactElement } from 'react';
import { Box } from 'styled-system/jsx';

type CalendarSheetProps = {
  readonly model: {
    readonly day: number;
    readonly weekday: string;
    readonly weekBadge?: string;
  };
  readonly readonly?: boolean;
  readonly tearAriaLabel?: string;
  readonly onTear?: (e?: {
    readonly currentTarget?: EventTarget | null;
  }) => void;
};

function renderFace(p: CalendarSheetProps): ReactElement {
  return (
    <Box className="calendar_sheet">
      <Box className="calendar_day_num" data-testid="calendar-day-num">
        {String(p.model.day)}
      </Box>
      <Box className="calendar_weekday" data-testid="calendar-weekday">
        {p.model.weekday}
      </Box>
      {p.model.weekBadge ? (
        <Box className="calendar_week_badge" data-testid="calendar-week">
          {p.model.weekBadge}
        </Box>
      ) : null}
    </Box>
  );
}

export function CalendarSheet(props: CalendarSheetProps): ReactElement {
  const face = renderFace(props);
  if (props.readonly) return face;
  return (
    <M3eButton
      variant="text"
      className="calendar_tear_trigger"
      aria-label={props.tearAriaLabel}
      data-testid="calendar-tear-btn"
      onClick={props.onTear}
    >
      {face}
    </M3eButton>
  );
}
