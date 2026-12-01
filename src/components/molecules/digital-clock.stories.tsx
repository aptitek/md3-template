import type { Meta, StoryObj } from '@storybook/react-vite';
import { cva } from 'styled-system/css';
import { Stack } from 'styled-system/jsx';
import { DigitalClock } from '~/components/molecules/digital-clock.tsx';

const digitalShowcaseRecipe = cva({
  base: {
    gap: '5',
    padding: '4',
    alignItems: 'flex-start',
  },
});

const meta = {
  title: 'Molecules/DigitalClock',
  component: DigitalClock,
  parameters: { layout: 'centered' },
  args: {
    mode: 'time',
    format: '24h',
    value: { hours: 10, minutes: 15 },
    activeSegment: 'minutes',
    locale: 'en',
  },
} satisfies Meta<typeof DigitalClock>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Time24Hour: Story = {};

export const Time12HourHoursSelected: Story = {
  args: {
    mode: 'time',
    format: '12h',
    value: { hours: 15, minutes: 45 },
    activeSegment: 'hours',
  },
};

export const Duration15MinIntervals: Story = {
  args: {
    mode: 'duration',
    value: { hours: 1, minutes: 30 },
    activeSegment: 'minutes',
  },
};

export const PeriodStartEndFrench: Story = {
  args: {
    mode: 'period',
    format: '24h',
    value: { hours: 9, minutes: 30 },
    endValue: { hours: 12, minutes: 15 },
    activeEndpoint: 'start',
    activeSegment: 'minutes',
    locale: 'fr',
  },
};

export const ReadOnlyDisplay: Story = {
  args: {
    mode: 'readonly',
    format: '12h',
    value: { hours: 8, minutes: 5 },
  },
};

export const AllModesShowcase: Story = {
  render: () => (
    <Stack className={digitalShowcaseRecipe()}>
      <DigitalClock
        mode="time"
        format="24h"
        value={{ hours: 10, minutes: 15 }}
      />
      <DigitalClock
        mode="time"
        format="12h"
        value={{ hours: 15, minutes: 45 }}
        activeSegment="hours"
      />
      <DigitalClock mode="duration" value={{ hours: 1, minutes: 30 }} />
      <DigitalClock
        mode="period"
        value={{ hours: 9, minutes: 30 }}
        endValue={{ hours: 12, minutes: 15 }}
      />
      <DigitalClock
        mode="readonly"
        format="24h"
        value={{ hours: 18, minutes: 0 }}
      />
    </Stack>
  ),
};
