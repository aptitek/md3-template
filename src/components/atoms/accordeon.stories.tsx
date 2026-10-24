import type { Meta, StoryObj } from '@storybook/react-vite';
import { Box } from 'styled-system/jsx';
import { Accordeon } from '~/components/atoms/accordeon.tsx';

const meta = {
  title: 'Atoms/Accordeon',
  component: Accordeon,
  args: {
    folds: 2,
    defaultFolded: false,
    maxAngle: 0,
    perspective: 1200,
    locale: 'en',
    children: (
      <Box
        bg="surfaceContainerHigh"
        color="onSurface"
        padding="6"
        data-testid="accordeon-story-surface"
      />
    ),
  },
} satisfies Meta<typeof Accordeon>;

export default meta;
type Story = StoryObj<typeof meta>;

export const DefaultUnfolded: Story = {};

export const FoldedWFold: Story = {
  args: {
    folds: 2,
    defaultFolded: true,
  },
};

export const SingleFoldV: Story = {
  args: {
    folds: 1,
    defaultFolded: true,
  },
};

export const TripleFoldFrench: Story = {
  args: {
    folds: 3,
    defaultFolded: true,
    maxAngle: 15,
    locale: 'fr',
  },
};
