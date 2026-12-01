import type { Meta, StoryObj } from '@storybook/react-vite';
import { cva } from 'styled-system/css';
import { Box, Flex } from 'styled-system/jsx';
import { AnimationDecorator } from '~/components/atoms/animation-decorator.tsx';

const wideStageRecipe = cva({
  base: {
    inlineSize: 'var(--story-anim-wide-w, 160px)',
    blockSize: 'var(--story-anim-wide-h, 76px)',
    borderRadius: 'full',
    overflow: 'hidden',
  },
});

const orbStageRecipe = cva({
  base: {
    inlineSize: 'var(--story-anim-orb-size, 64px)',
    blockSize: 'var(--story-anim-orb-size, 64px)',
    padding: '2',
    bg: 'surfaceContainerHigh',
    color: 'onSurface',
    borderRadius: 'full',
  },
});

const showcaseGridRecipe = cva({
  base: {
    gap: '5',
    padding: '4',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
});

const meta = {
  title: 'Atoms/AnimationDecorator',
  component: AnimationDecorator,
  parameters: {
    layout: 'centered',
  },
  args: {
    preset: 'celestial-sky',
    active: false,
    trigger: 'state',
    speed: 'normal',
    decorative: false,
    locale: 'en',
  },
} satisfies Meta<typeof AnimationDecorator>;

export default meta;
type Story = StoryObj<typeof meta>;

export const CelestialSkyDay: Story = {
  decorators: [
    (Story) => (
      <Box className={wideStageRecipe()}>
        <Story />
      </Box>
    ),
  ],
  args: {
    preset: 'celestial-sky',
    active: false,
  },
};

export const CelestialSkyNight: Story = {
  decorators: [
    (Story) => (
      <Box className={wideStageRecipe()}>
        <Story />
      </Box>
    ),
  ],
  args: {
    preset: 'celestial-sky',
    active: true,
  },
};

export const CelestialOrbSun: Story = {
  decorators: [
    (Story) => (
      <Box className={orbStageRecipe()}>
        <Story />
      </Box>
    ),
  ],
  args: {
    preset: 'celestial-orb',
    active: false,
  },
};

export const CelestialOrbMoon: Story = {
  decorators: [
    (Story) => (
      <Box className={orbStageRecipe()}>
        <Story />
      </Box>
    ),
  ],
  args: {
    preset: 'celestial-orb',
    active: true,
  },
};

export const AuroraWavesActive: Story = {
  decorators: [
    (Story) => (
      <Box className={wideStageRecipe()}>
        <Story />
      </Box>
    ),
  ],
  args: {
    preset: 'aurora-waves',
    active: true,
    speed: 'slow',
  },
};

export const SparkleBurstHover: Story = {
  decorators: [
    (Story) => (
      <Box className={orbStageRecipe()}>
        <Story />
      </Box>
    ),
  ],
  args: {
    preset: 'sparkle-burst',
    trigger: 'hover',
    speed: 'fast',
  },
};

export const RadarPulseAlways: Story = {
  decorators: [
    (Story) => (
      <Box className={orbStageRecipe()}>
        <Story />
      </Box>
    ),
  ],
  args: {
    preset: 'radar-pulse',
    trigger: 'always',
  },
};

export const OrbitalCompassActive: Story = {
  decorators: [
    (Story) => (
      <Box className={orbStageRecipe()}>
        <Story />
      </Box>
    ),
  ],
  args: {
    preset: 'orbital-compass',
    active: true,
    locale: 'fr',
  },
};

export const AllPresetsGallery: Story = {
  render: () => (
    <Flex className={showcaseGridRecipe()}>
      <Box className={wideStageRecipe()}>
        <AnimationDecorator preset="celestial-sky" active={false} />
      </Box>
      <Box className={wideStageRecipe()}>
        <AnimationDecorator preset="celestial-sky" active={true} />
      </Box>
      <Box className={wideStageRecipe()}>
        <AnimationDecorator preset="aurora-waves" active={true} />
      </Box>
      <Box className={wideStageRecipe()}>
        <AnimationDecorator preset="channel-map" active={false} />
      </Box>
      <Box className={wideStageRecipe()}>
        <AnimationDecorator preset="channel-flags" active={true} />
      </Box>
      <Box className={orbStageRecipe()}>
        <AnimationDecorator preset="celestial-orb" active={false} />
      </Box>
      <Box className={orbStageRecipe()}>
        <AnimationDecorator preset="celestial-orb" active={true} />
      </Box>
      <Box className={orbStageRecipe()}>
        <AnimationDecorator preset="channel-plane" active={false} />
      </Box>
      <Box className={orbStageRecipe()}>
        <AnimationDecorator preset="channel-plane" active={true} />
      </Box>
      <Box className={orbStageRecipe()}>
        <AnimationDecorator preset="locale-flag-orb" active={false} />
      </Box>
      <Box className={orbStageRecipe()}>
        <AnimationDecorator preset="locale-flag-orb" active={true} />
      </Box>
      <Box className={orbStageRecipe()}>
        <AnimationDecorator preset="sparkle-burst" active={true} />
      </Box>
      <Box className={orbStageRecipe()}>
        <AnimationDecorator preset="radar-pulse" trigger="always" />
      </Box>
      <Box className={orbStageRecipe()}>
        <AnimationDecorator preset="orbital-compass" active={true} />
      </Box>
    </Flex>
  ),
};
