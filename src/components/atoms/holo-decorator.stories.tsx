import type { Meta, StoryObj } from '@storybook/react-vite';
import { Box } from 'styled-system/jsx';
import { HoloDecorator } from '~/components/atoms/holo-decorator.tsx';
import { resolveA11yString } from '~/i18n/strings.ts';

const meta = {
  title: 'Atoms/HoloDecorator',
  component: HoloDecorator,
  args: {
    active: true,
    type: 'text',
    children: (
      <Box
        bg="surfaceContainerHigh"
        color="onSurface"
        padding="4"
        data-testid="holo-story-child"
      >
        {resolveA11yString('en', 'appTitle')}
      </Box>
    ),
  },
  decorators: [
    (Story) => (
      <Box
        className="physics-card"
        bg="surfaceContainer"
        color="onSurface"
        padding="6"
      >
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof HoloDecorator>;

export default meta;
type Story = StoryObj<typeof meta>;

export const DefaultText: Story = {};

export const ImageMask: Story = {
  args: {
    active: true,
    type: 'image',
    maskUrl:
      'radial-gradient(circle, var(--theme-on-surface) 40%, transparent 80%)',
    maskSize: 'contain',
    children: (
      <Box
        bg="primary"
        color="onPrimary"
        padding="6"
        data-testid="holo-story-image"
      />
    ),
  },
};

export const InactiveComparison: Story = {
  args: {
    active: false,
    type: 'text',
  },
};
