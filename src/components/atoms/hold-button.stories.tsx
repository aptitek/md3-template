import type { Meta, StoryObj } from '@storybook/react-vite';
import { HoldButton } from '~/components/atoms/hold-button.tsx';

const meta = {
  title: 'Atoms/HoldButton',
  component: HoldButton,
  args: {
    variant: 'filled',
    size: 'medium',
    shape: 'pill',
    targetShape: 'sunny',
    holdingTime: 1000,
    retractDuration: 350,
    borderWidth: 'thick',
    locale: 'en',
  },
} satisfies Meta<typeof HoldButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const DefaultFilled: Story = {};

export const SquareOutlined: Story = {
  args: {
    variant: 'outlined',
    shape: 'square',
    borderWidth: 'heavy',
  },
};

export const LargeTonalWithIcons: Story = {
  args: {
    variant: 'tonal',
    size: 'large',
    shape: '4-sided-cookie',
    targetShape: '4-leaf-clover',
    icon: 'touch_app',
    trailingIcon: 'check',
  },
};

export const QuickHoldFrench: Story = {
  args: {
    variant: 'elevated',
    shape: 'arch',
    targetShape: 'burst',
    holdingTime: 500,
    retractDuration: 200,
    locale: 'fr',
  },
};
