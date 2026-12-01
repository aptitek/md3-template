import type { Meta, StoryObj } from '@storybook/react-vite';
import { SplitFlap } from '~/components/atoms/split-flap.tsx';

const meta = {
  title: 'Atoms/SplitFlap',
  component: SplitFlap,
  parameters: { layout: 'centered' },
  args: {
    value: '15',
    segment: 'minutes',
    selected: true,
    ariaLabel: 'Minutes segment',
  },
} satisfies Meta<typeof SplitFlap>;

export default meta;
type Story = StoryObj<typeof meta>;

export const SelectedInteractive: Story = {};

export const ReadOnly: Story = {
  args: { value: '09', segment: 'hours', selected: false, readonly: true },
};
