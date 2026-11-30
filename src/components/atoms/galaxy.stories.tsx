import type { Meta, StoryObj } from '@storybook/react-vite';
import { cva } from 'styled-system/css';
import { Box } from 'styled-system/jsx';
import { Galaxy } from '~/components/atoms/galaxy.tsx';

const galaxyStoryStageRecipe = cva({
  base: {
    inlineSize: 'var(--story-galaxy-w, 760px)',
    maxInlineSize: 'var(--story-galaxy-max-w, 94vw)',
    blockSize: 'var(--story-galaxy-h, 440px)',
    padding: '1',
  },
});

const meta = {
  title: 'Atoms/Galaxy',
  component: Galaxy,
  parameters: {
    layout: 'centered',
  },
  decorators: [
    (Story) => (
      <Box className={galaxyStoryStageRecipe()}>
        <Story />
      </Box>
    ),
  ],
  argTypes: {
    repulsionMode: {
      control: 'inline-radio',
      options: ['repel', 'attract'],
    },
  },
  args: {
    focal: [0.5, 0.5],
    rotation: [1, 0],
    starSpeed: 0.5,
    density: 1.15,
    hueShift: 0,
    disableAnimation: false,
    speed: 1,
    mouseInteraction: true,
    glowIntensity: 0.42,
    saturation: 1,
    mouseRepulsion: true,
    repulsionMode: 'repel',
    repulsionStrength: 2,
    twinkleIntensity: 0.3,
    rotationSpeed: 0.08,
    autoCenterRepulsion: 0,
    transparent: false,
    spikeCount: 4,
    spikeAngle: 0,
    locale: 'en',
  },
} satisfies Meta<typeof Galaxy>;

export default meta;
type Story = StoryObj<typeof meta>;

export const DefaultSolarizedKelvin: Story = {};

export const SixSpikesRotatedWithDeformation: Story = {
  args: {
    spikeCount: 6,
    spikeAngle: 30,
    repulsionMode: 'repel',
    autoCenterRepulsion: 2.4,
    glowIntensity: 0.48,
    density: 1.25,
  },
};

export const AttractGravitationalLens: Story = {
  args: {
    spikeCount: 6,
    spikeAngle: 30,
    repulsionMode: 'attract',
    autoCenterRepulsion: 2.4,
    glowIntensity: 0.48,
    density: 1.25,
  },
};

export const EightSpikesStarburst: Story = {
  args: {
    spikeCount: 8,
    spikeAngle: 22.5,
    glowIntensity: 0.46,
    density: 1.2,
  },
};

export const AnamorphicTwoSpikes: Story = {
  args: {
    spikeCount: 2,
    spikeAngle: 15,
    autoCenterRepulsion: 1.8,
    glowIntensity: 0.52,
  },
};

export const SpikesRemovedWithDeformation: Story = {
  args: {
    spikeCount: 0,
    autoCenterRepulsion: 2.4,
    glowIntensity: 0.46,
  },
};

export const CssFallbackFrench: Story = {
  args: {
    forceFallback: true,
    locale: 'fr',
  },
};
