import type { Meta, StoryObj } from '@storybook/react-vite';
import { Switch } from '~/components/atoms/switch.tsx';

const meta = {
  title: 'Atoms/Switch',
  component: Switch,
  args: {
    checked: false,
    locale: 'en',
  },
} satisfies Meta<typeof Switch>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Unchecked: Story = {};

export const CheckedWithHandleIcon: Story = {
  args: {
    checked: true,
    icon: 'check',
  },
};

export const UncheckedShrinksHandleWithoutOffIcon: Story = {
  args: {
    checked: false,
    icon: 'check',
  },
};

export const FullSizeOffHandleWithDifferentIcon: Story = {
  args: {
    checked: false,
    icon: 'dark_mode',
    offIcon: 'light_mode',
  },
};

export const CheckedWithBothHandleIconsFrench: Story = {
  args: {
    checked: true,
    icon: 'dark_mode',
    offIcon: 'light_mode',
    locale: 'fr',
  },
};
