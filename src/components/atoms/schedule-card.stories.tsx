import type { Meta, StoryObj } from '@storybook/react-vite';
import { Box } from 'styled-system/jsx';
import { ScheduleCard } from '~/components/atoms/schedule-card.tsx';

const meta = {
  title: 'Atoms/ScheduleCard',
  component: ScheduleCard,
  args: {
    bounds: { startHour: 8, endHour: 18 },
    item: {
      event: {
        id: 'card-1',
        title: 'TypeScript Architecture',
        start: '2026-12-01T09:00',
        end: '2026-12-01T11:30',
        tone: 'primary',
        badge: 'Room B204',
        subtitle: 'Dr. Laurent',
      },
      topPct: 10,
      heightPct: 25,
      col: 0,
      cols: 1,
      tone: 'primary',
      timeRange: '09:00 – 11:30',
      duration: '2h 30m',
    },
  },
  decorators: [
    (Story) => (
      <Box className="schedule_col">
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof ScheduleCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const EditableCard: Story = {};
export const ReadonlyCard: Story = { args: { readonly: true } };
