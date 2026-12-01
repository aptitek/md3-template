import type { Meta, StoryObj } from '@storybook/react-vite';
import { cva } from 'styled-system/css';
import { Flex } from 'styled-system/jsx';
import { Calendar } from '~/components/molecules/calendar.tsx';

const calendarShowcaseRecipe = cva({
  base: {
    gap: '6',
    padding: '4',
    alignItems: 'flex-start',
    flexWrap: 'wrap',
  },
});

const meta = {
  title: 'Molecules/Calendar',
  component: Calendar,
  parameters: { layout: 'centered' },
  args: {
    view: 'simple',
    mode: 'edit',
    value: { year: 2026, month: 12, day: 1 },
    locale: 'en',
  },
} satisfies Meta<typeof Calendar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const SimpleTearOff: Story = {};

export const CompleteTearOff: Story = {
  args: {
    view: 'complete',
    mode: 'edit',
    value: { year: 2026, month: 12, day: 1 },
  },
};

export const WeeklyGrid: Story = {
  args: {
    view: 'week',
    mode: 'edit',
    value: { year: 2026, month: 12, day: 1 },
  },
};

export const MonthlyGridFrench: Story = {
  args: {
    view: 'month',
    mode: 'edit',
    value: { year: 2026, month: 12, day: 1 },
    locale: 'fr',
  },
};

export const ReadOnlyDisplay: Story = {
  args: {
    view: 'complete',
    mode: 'readonly',
    value: { year: 2026, month: 12, day: 25 },
  },
};

export const AllViewsShowcase: Story = {
  render: () => (
    <Flex className={calendarShowcaseRecipe()}>
      <Calendar
        view="simple"
        mode="edit"
        value={{ year: 2026, month: 12, day: 1 }}
      />
      <Calendar
        view="complete"
        mode="edit"
        value={{ year: 2026, month: 12, day: 1 }}
      />
      <Calendar
        view="week"
        mode="edit"
        value={{ year: 2026, month: 12, day: 1 }}
      />
      <Calendar
        view="month"
        mode="edit"
        value={{ year: 2026, month: 12, day: 1 }}
        locale="fr"
      />
      <Calendar
        view="simple"
        mode="readonly"
        value={{ year: 2026, month: 12, day: 25 }}
      />
    </Flex>
  ),
};
