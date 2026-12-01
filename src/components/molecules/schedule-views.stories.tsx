import type { Meta, StoryObj } from '@storybook/react-vite';
import { ScheduleViews } from '~/components/molecules/schedule-views.tsx';

const meta = {
  title: 'Molecules/ScheduleViews',
  component: ScheduleViews,
  parameters: { layout: 'padded' },
  args: {
    date: { year: 2026, month: 12, day: 1 },
    view: 'week',
    lang: 'en',
    hours: [8, 9, 10, 11, 12, 13, 14, 15, 16, 17],
    events: [
      {
        id: 'sv-1',
        title: 'Algorithms Seminar',
        start: '2026-12-01T09:00',
        end: '2026-12-01T11:00',
        tone: 'primary',
        badge: 'Room A1',
      },
      {
        id: 'sv-2',
        title: 'Cloud Systems Lab',
        start: '2026-12-01T10:00',
        end: '2026-12-01T12:00',
        tone: 'info',
        badge: 'Remote',
      },
    ],
  },
} satisfies Meta<typeof ScheduleViews>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WeekGrid: Story = {};
export const MonthGrid: Story = { args: { view: 'month' } };
export const DayGrid: Story = { args: { view: 'day' } };
