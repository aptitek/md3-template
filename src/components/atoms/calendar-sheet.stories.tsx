import type { Meta, StoryObj } from '@storybook/react-vite';
import { CalendarSheet } from '~/components/atoms/calendar-sheet.tsx';

const meta = {
  title: 'Atoms/CalendarSheet',
  component: CalendarSheet,
  parameters: { layout: 'centered' },
  args: {
    model: { day: 1, weekday: 'Tuesday', weekBadge: 'W49' },
    tearAriaLabel: 'Tear off sheet for next day',
  },
} satisfies Meta<typeof CalendarSheet>;

export default meta;
type Story = StoryObj<typeof meta>;

export const InteractiveSheet: Story = {};

export const ReadOnlySheet: Story = {
  args: {
    model: { day: 25, weekday: 'Friday' },
    readonly: true,
  },
};
