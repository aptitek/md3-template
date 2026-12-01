import type { Meta, StoryObj } from '@storybook/react-vite';
import { ScheduleCalendar } from '~/components/organisms/schedule-calendar.tsx';
import type { ScheduleEvent } from '~/theme/schedule-math.ts';

const SAMPLE_EVENTS: readonly ScheduleEvent[] = [
  {
    id: 'ev-1',
    title: 'TypeScript Architecture',
    start: '2026-12-01T09:00',
    end: '2026-12-01T11:30',
    tone: 'primary',
    badge: 'Room B204',
    subtitle: 'Dr. Laurent',
  },
  {
    id: 'ev-2',
    title: 'Design Tokens Lab',
    start: '2026-12-01T10:00',
    end: '2026-12-01T12:00',
    tone: 'info',
    badge: 'Remote',
    subtitle: 'Live Stream',
  },
  {
    id: 'ev-3',
    title: 'WebGL Shaders Workshop',
    start: '2026-12-02T14:00',
    end: '2026-12-02T16:30',
    tone: 'tertiary',
    badge: 'Lab C12',
  },
  {
    id: 'ev-4',
    title: 'Accessibility Audit',
    start: '2026-12-03T09:30',
    end: '2026-12-03T11:00',
    tone: 'secondary',
    badge: 'Remote',
  },
  {
    id: 'ev-5',
    title: 'Sprint Demo & Review',
    start: '2026-12-04T15:00',
    end: '2026-12-04T17:00',
    tone: 'warning',
    badge: 'Auditorium',
  },
];

const meta = {
  title: 'Organisms/ScheduleCalendar',
  component: ScheduleCalendar,
  parameters: { layout: 'padded' },
  args: {
    events: SAMPLE_EVENTS,
    initialDate: { year: 2026, month: 12, day: 1 },
    initialView: 'week',
    locale: 'en',
  },
} satisfies Meta<typeof ScheduleCalendar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WeeklyTimetable: Story = {};

export const DayViewFocused: Story = {
  args: { initialView: 'day' },
};

export const MonthlyOverviewFrench: Story = {
  args: { initialView: 'month', locale: 'fr' },
};

export const AgendaListView: Story = {
  args: { initialView: 'agenda' },
};

export const EmptyAgenda: Story = {
  args: { initialView: 'agenda', events: [] },
};
