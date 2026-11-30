import type { Meta, StoryObj } from '@storybook/react-vite';
import { cva } from 'styled-system/css';
import { Box, Flex } from 'styled-system/jsx';
import { Accordeon } from '~/components/atoms/accordeon.tsx';

const storyFrameRecipe = cva({
  base: {
    inlineSize: 'var(--story-accordeon-w, 640px)',
    maxInlineSize: 'var(--story-accordeon-max-w, 92vw)',
    blockSize: 'var(--story-accordeon-h, 360px)',
    padding: '2',
  },
});

const mapSheetRecipe = cva({
  base: {
    inlineSize: 'var(--story-sheet-w, 100%)',
    blockSize: 'var(--story-sheet-h, 100%)',
    bg: 'surfaceContainerHigh',
    color: 'onSurface',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
});

const mapDotsRecipe = cva({
  base: {
    position: 'absolute',
    inset: '0',
    opacity: '0.38',
    backgroundImage:
      'radial-gradient(circle, var(--colors-info) 1.5px, transparent 1.5px)',
    backgroundSize: '24px 24px',
  },
});

const mapRoadRecipe = cva({
  base: {
    position: 'absolute',
    inlineSize: 'var(--story-road-w, 130%)',
    blockSize: 'var(--story-road-h, 34px)',
    bg: 'surfaceContainerLowest',
    color: 'onSurface',
    opacity: '0.88',
    transform: 'rotate(18deg)',
    borderRadius: 'full',
  },
});

const mapBadgeRecipe = cva({
  base: {
    position: 'relative',
    zIndex: '1',
    gap: '3',
    paddingInline: '6',
    paddingBlock: '4',
    bg: 'surfaceContainerLowest',
    color: 'onSurface',
    borderRadius: 'large',
    borderWidth: 'thick',
    borderStyle: 'solid',
    borderColor: 'outlineVariant',
  },
});

const mapPinRecipe = cva({
  base: {
    inlineSize: 'var(--spacing-md)',
    blockSize: 'var(--spacing-md)',
    borderRadius: 'full',
    bg: 'info',
    color: 'onInfo',
  },
});

const mapBarRecipe = cva({
  base: {
    inlineSize: 'var(--story-bar-w, 56px)',
    blockSize: 'var(--story-bar-h, 7px)',
    borderRadius: 'small',
    bg: 'outlineVariant',
  },
});

function StoryMapSurface() {
  return (
    <Flex className={mapSheetRecipe()} data-testid="accordeon-story-surface">
      <Box className={mapDotsRecipe()} aria-hidden="true" />
      <Box className={mapRoadRecipe()} aria-hidden="true" />
      <Flex
        direction="column"
        alignItems="center"
        justifyContent="center"
        className={mapBadgeRecipe()}
        aria-hidden="true"
      >
        <Box className={mapPinRecipe()} />
        <Box className={mapBarRecipe()} />
      </Flex>
    </Flex>
  );
}

const meta = {
  title: 'Atoms/Accordeon',
  component: Accordeon,
  parameters: {
    layout: 'centered',
  },
  decorators: [
    (Story) => (
      <Box className={storyFrameRecipe()}>
        <Story />
      </Box>
    ),
  ],
  args: {
    mode: 'css',
    folds: 2,
    defaultFolded: false,
    maxAngle: 0,
    perspective: 1200,
    depth: 0.42,
    radius: 0.05,
    segments: 64,
    locale: 'en',
    children: <StoryMapSurface />,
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

export const MeshUnfolded: Story = {
  args: {
    mode: 'mesh',
    folds: 2,
    defaultFolded: false,
  },
};

export const MeshFoldedSoftWFold: Story = {
  args: {
    mode: 'mesh',
    folds: 2,
    defaultFolded: true,
  },
};

export const MeshSingleFoldV: Story = {
  args: {
    mode: 'mesh',
    folds: 1,
    defaultFolded: true,
  },
};

export const MeshTripleFold: Story = {
  args: {
    mode: 'mesh',
    folds: 3,
    defaultFolded: true,
  },
};

export const MeshNon3DFallback: Story = {
  args: {
    mode: 'mesh',
    forceFallback: true,
    folds: 2,
    defaultFolded: true,
  },
};
