import type { Meta, StoryObj } from '@storybook/react-vite';
import { cva } from 'styled-system/css';
import { Box, Flex } from 'styled-system/jsx';
import { Galaxy } from '~/components/atoms/galaxy.tsx';
import { HoloDecorator } from '~/components/atoms/holo-decorator.tsx';
import { FlipCard } from '~/components/molecules/flip-card.tsx';

const CREST_MASK =
  'url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 120 120%27%3E%3Cpolygon points=%2760,6 75,42 114,42 82,66 94,104 60,81 26,104 38,66 6,42 45,42%27 fill=%27black%27/%3E%3C/svg%3E")';

const DIAMOND_MASK =
  'url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 120 120%27%3E%3Cpolygon points=%2760,8 112,60 60,112 8,60%27 fill=%27black%27/%3E%3C/svg%3E")';

const FOIL_FRAME_MASK =
  'radial-gradient(ellipse 72% 58% at 50% 44%, black 0%, black 52%, transparent 82%)';

const BACK_STRIPE_MASK =
  'repeating-linear-gradient(135deg, black 0px, black 14px, transparent 14px, transparent 24px)';

const stageRecipe = cva({
  base: {
    inlineSize: 'var(--story-flip-w, 300px)',
    blockSize: 'var(--story-flip-h, 420px)',
    padding: '2',
  },
});

const faceShellRecipe = cva({
  base: {
    inlineSize: 'var(--story-card-w, 100%)',
    blockSize: 'var(--story-card-h, 100%)',
    padding: '3',
    gap: '2',
    bg: 'surfaceContainerHigh',
    color: 'onSurface',
    boxSizing: 'border-box',
  },
});

const artWindowRecipe = cva({
  base: {
    position: 'relative',
    flex: '1',
    inlineSize: 'var(--story-art-w, 100%)',
    borderRadius: 'medium',
    overflow: 'hidden',
    borderWidth: 'thick',
    borderStyle: 'solid',
    borderColor: 'outlineVariant',
    bg: 'surfaceContainerLowest',
    color: 'onSurface',
  },
});

const crestOverlayRecipe = cva({
  base: {
    position: 'absolute',
    inset: '0',
    alignItems: 'center',
    justifyContent: 'center',
    pointerEvents: 'none',
    zIndex: '2',
  },
});

const emblemBoxRecipe = cva({
  base: {
    inlineSize: 'var(--story-emblem-size, 84px)',
    blockSize: 'var(--story-emblem-size, 84px)',
    borderRadius: 'full',
    bg: 'primaryContainer',
    color: 'onPrimaryContainer',
    opacity: '0.88',
  },
});

const actionChipRecipe = cva({
  base: {
    paddingInline: '3',
    paddingBlock: '1',
    borderRadius: 'full',
    bg: 'primary',
    color: 'onPrimary',
    fontWeight: 'bold',
    cursor: 'pointer',
  },
});

const titleTextRecipe = cva({
  base: {
    fontWeight: 'bold',
    letterSpacing: 'wide',
  },
});

function TradingCardFront() {
  return (
    <Flex direction="column" className={faceShellRecipe()}>
      <Flex alignItems="center" justifyContent="space-between">
        <HoloDecorator type="text" dataTestId="card-holo-title">
          <Box className={titleTextRecipe()}>{'SOLARIS 042 '}</Box>
        </HoloDecorator>
        <Box
          data-no-flip="true"
          data-testid="card-no-flip-action"
          className={actionChipRecipe()}
        >
          {'EX '}
        </Box>
      </Flex>
      <Box className={artWindowRecipe()}>
        <Galaxy
          spikeCount={6}
          spikeAngle={30}
          glowIntensity={0.44}
          density={1.05}
          mouseInteraction={false}
          disableAnimation={true}
          dataTestId="card-galaxy-art"
        />
        <Flex className={crestOverlayRecipe()}>
          <HoloDecorator
            type="image"
            maskUrl={CREST_MASK}
            dataTestId="card-holo-crest"
          >
            <Box className={emblemBoxRecipe()} />
          </HoloDecorator>
        </Flex>
      </Box>
      <Flex alignItems="center" justifyContent="space-between">
        <HoloDecorator type="text" dataTestId="card-holo-stat">
          <Box>{'ATK 2800 '}</Box>
        </HoloDecorator>
        <Box>{'HOLO FOIL '}</Box>
      </Flex>
    </Flex>
  );
}

function TradingCardBack() {
  return (
    <Flex
      direction="column"
      alignItems="center"
      justifyContent="center"
      className={faceShellRecipe()}
    >
      <HoloDecorator
        type="image"
        maskUrl={DIAMOND_MASK}
        dataTestId="card-back-holo-emblem"
      >
        <Box className={emblemBoxRecipe()} />
      </HoloDecorator>
      <HoloDecorator type="text" dataTestId="card-back-holo-label">
        <Box className={titleTextRecipe()}>{'REAPT COLLECTOR'}</Box>
      </HoloDecorator>
    </Flex>
  );
}

const meta = {
  title: 'Molecules/FlipCard',
  component: FlipCard,
  parameters: {
    layout: 'centered',
  },
  decorators: [
    (Story) => (
      <Box className={stageRecipe()}>
        <Story />
      </Box>
    ),
  ],
  args: {
    ratio: '63/88',
    frontContent: <TradingCardFront />,
    backContent: <TradingCardBack />,
    elevation: 4,
    showHolo: true,
    showHoloBack: true,
    showSheen: true,
    tiltStrength: 1,
    interactive: true,
    ariaLabel: 'SOLARIS 042 EX ATK 2800 HOLO FOIL REAPT COLLECTOR',
    locale: 'en',
  },
} satisfies Meta<typeof FlipCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const HoloTradingCard: Story = {
  args: {
    holoMaskImage: FOIL_FRAME_MASK,
    holoMaskImageBack: DIAMOND_MASK,
  },
};

export const HolographicFullFoil: Story = {
  args: {
    showHolo: true,
    showHoloBack: true,
    elevation: 5,
  },
};

export const HolographicMaskedFoil: Story = {
  args: {
    showHolo: true,
    holoMaskImage: CREST_MASK,
    showHoloBack: true,
    holoMaskImageBack: BACK_STRIPE_MASK,
    elevation: 4,
  },
};

export const TransparentGlassCard: Story = {
  args: {
    isTransparent: true,
    elevation: 0,
    showHolo: true,
    ariaLabel: 'SOLARIS 042 EX ATK 2800 HOLO FOIL REAPT COLLECTOR',
  },
};

export const StaticNonInteractive: Story = {
  args: {
    interactive: false,
    tiltStrength: 0,
    elevation: 1,
    showHolo: false,
  },
};

export const FrenchFlippedBack: Story = {
  args: {
    defaultFlipped: true,
    locale: 'fr',
    ariaLabel: 'EX HOLO FOIL REAPT COLLECTOR',
    holoMaskImageBack: DIAMOND_MASK,
  },
};
