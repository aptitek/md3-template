import type { Meta, StoryObj } from '@storybook/react-vite';
import { cva } from 'styled-system/css';
import { Flex } from 'styled-system/jsx';
import { AnalogClock } from '~/components/atoms/analog-clock.tsx';

const clockShowcaseRecipe = cva({
  base: {
    gap: '6',
    padding: '4',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
});

const meta = {
  title: 'Atoms/AnalogClock',
  component: AnalogClock,
  parameters: {
    layout: 'centered',
  },
  args: {
    mode: 'single',
    format: '24h',
    value: { hours: 10, minutes: 10 },
    locale: 'en',
  },
} satisfies Meta<typeof AnalogClock>;

export default meta;
type Story = StoryObj<typeof meta>;

export const SingleTimeInteractive: Story = {};

export const SingleTime12Hour: Story = {
  args: {
    mode: 'single',
    format: '12h',
    value: { hours: 15, minutes: 25 },
  },
};

export const PeriodRangeInteractive: Story = {
  args: {
    mode: 'period',
    format: '24h',
    value: { hours: 9, minutes: 30 },
    endValue: { hours: 12, minutes: 15 },
    activeEndpoint: 'start',
  },
};

export const PeriodRangeEditingEndFrench: Story = {
  args: {
    mode: 'period',
    format: '24h',
    value: { hours: 14, minutes: 0 },
    endValue: { hours: 17, minutes: 30 },
    activeEndpoint: 'end',
    locale: 'fr',
  },
};

export const DurationCenterOnly: Story = {
  args: {
    mode: 'period',
    format: '24h',
    readoutMode: 'duration',
    value: { hours: 9, minutes: 30 },
    endValue: { hours: 12, minutes: 15 },
  },
};

export const ReadOnlyDisplay: Story = {
  args: {
    mode: 'readonly',
    format: '12h',
    value: { hours: 8, minutes: 15 },
    endValue: { hours: 11, minutes: 45 },
  },
};

export const AlignedPeriodHandles: Story = {
  args: {
    mode: 'period',
    format: '24h',
    value: { hours: 0, minutes: 0 },
    endValue: { hours: 3, minutes: 30 },
  },
};

export const ModesShowcase: Story = {
  render: () => (
    <Flex className={clockShowcaseRecipe()}>
      <AnalogClock
        mode="single"
        format="24h"
        value={{ hours: 10, minutes: 10 }}
      />
      <AnalogClock
        mode="single"
        format="12h"
        value={{ hours: 15, minutes: 25 }}
        showReadout={false}
      />
      <AnalogClock
        mode="period"
        format="24h"
        readoutMode="duration"
        value={{ hours: 9, minutes: 30 }}
        endValue={{ hours: 12, minutes: 15 }}
      />
      <AnalogClock
        mode="readonly"
        format="12h"
        value={{ hours: 14, minutes: 0 }}
        endValue={{ hours: 16, minutes: 30 }}
      />
    </Flex>
  ),
};
