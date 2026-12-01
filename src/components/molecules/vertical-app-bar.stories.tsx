import { M3eIcon } from '@m3e/react/icon';
import { M3eIconButton } from '@m3e/react/icon-button';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { cva } from 'styled-system/css';
import { Box, Flex, HStack, Stack } from 'styled-system/jsx';
import { surfaceCard } from 'styled-system/recipes';
import { VerticalAppBar } from '~/components/molecules/vertical-app-bar.tsx';
import type { VerticalAppBarItem } from '~/theme/vertical-app-bar-state.ts';

const shellRecipe = cva({
  base: {
    inlineSize: 'var(--story-shell-w, 780px)',
    maxInlineSize: 'var(--story-shell-max-w, 94vw)',
    blockSize: 'var(--story-shell-h, 480px)',
    bg: 'background',
    color: 'onBackground',
    borderRadius: 'large',
    borderWidth: 'thin',
    borderStyle: 'solid',
    borderColor: 'outlineVariant',
    overflow: 'hidden',
  },
  variants: {
    dock: {
      left: { flexDirection: 'row' },
      right: { flexDirection: 'row-reverse' },
    },
  },
  defaultVariants: {
    dock: 'left',
  },
});

const brandBadgeRecipe = cva({
  base: {
    inlineSize: 'var(--story-brand-size, 40px)',
    blockSize: 'var(--story-brand-size, 40px)',
    borderRadius: 'medium',
    bg: 'primary',
    color: 'onPrimary',
    fontWeight: '700',
    fontSize: 'md',
    flexShrink: '0',
  },
});

const accentPillRecipe = cva({
  base: {
    inlineSize: 'var(--story-pill-w, 44px)',
    blockSize: 'var(--spacing-sm)',
    borderRadius: 'full',
    bg: 'info',
    color: 'onInfo',
  },
});

const customSlotCardRecipe = cva({
  base: {
    paddingInline: '4',
    paddingBlock: '3',
    borderRadius: 'full',
    fontSize: 'md',
    fontWeight: '600',
  },
  variants: {
    active: {
      true: { bg: 'primary', color: 'onPrimary' },
      false: { bg: 'surfaceContainerLowest', color: 'onSurface' },
    },
  },
  defaultVariants: {
    active: false,
  },
});

const navItemsEn: readonly VerticalAppBarItem[] = [
  { id: 'home', label: 'Home', icon: 'home' },
  { id: 'courses', label: 'Classes', icon: 'school' },
  { id: 'space', label: 'Aptispace', icon: 'rocket_launch', badge: 3 },
  { id: 'about', label: 'About', icon: 'person' },
];

const navItemsFr: readonly VerticalAppBarItem[] = [
  { id: 'accueil', label: 'Accueil', icon: 'home' },
  { id: 'cours', label: 'Cours', icon: 'school', badge: 2 },
  { id: 'espace', label: 'Espace', icon: 'rocket_launch' },
  { id: 'profil', label: 'Profil', icon: 'person' },
];

function BrandMonogram({
  text,
  title,
}: {
  readonly text: string;
  readonly title?: string;
}) {
  return (
    <HStack gap="3">
      <Flex align="center" justify="center" className={brandBadgeRecipe()}>
        {text}
      </Flex>
      {title ? (
        <Box css={{ fontWeight: '700', fontSize: 'md' }}>{title}</Box>
      ) : null}
    </HStack>
  );
}

function FooterActionButton({
  label,
  icon,
}: {
  readonly label: string;
  readonly icon: string;
}) {
  return (
    <M3eIconButton aria-label={label}>
      <M3eIcon name={icon} />
    </M3eIconButton>
  );
}

function WorkspacePreview() {
  return (
    <Stack gap="4" css={{ flex: '1', padding: '6' }}>
      <Box className={accentPillRecipe()} aria-hidden="true" />
      <Box className={surfaceCard({ size: 'md' })}>
        <Box css={{ fontWeight: '700', fontSize: 'lg' }}>
          Spatial Navigation Rail
        </Box>
        <Box css={{ fontSize: 'md' }}>
          Responsive Material 3 vertical application bar with compact rail,
          expanded drawer, badges, and scroll elevation.
        </Box>
      </Box>
      <Flex css={{ gap: '4' }}>
        <Box css={{ flex: '1' }} className={surfaceCard({ size: 'sm' })}>
          <Box css={{ fontWeight: '600', fontSize: 'md' }}>
            Active Destination
          </Box>
        </Box>
        <Box css={{ flex: '1' }} className={surfaceCard({ size: 'sm' })}>
          <Box css={{ fontWeight: '600', fontSize: 'md' }}>
            Surface Elevation
          </Box>
        </Box>
      </Flex>
    </Stack>
  );
}

const meta = {
  title: 'Molecules/VerticalAppBar',
  component: VerticalAppBar,
  parameters: {
    layout: 'centered',
  },
  decorators: [
    (Story, context) => (
      <Flex
        className={shellRecipe({
          dock: context.args.side === 'right' ? 'right' : 'left',
        })}
      >
        <Story />
        <WorkspacePreview />
      </Flex>
    ),
  ],
  args: {
    side: 'left',
    mode: 'compact',
    elevated: false,
    items: navItemsEn,
    header: <BrandMonogram text="R" />,
    footer: <FooterActionButton label="Settings" icon="settings" />,
  },
} satisfies Meta<typeof VerticalAppBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const DefaultCompact: Story = {};

export const ExpandedDrawer: Story = {
  args: {
    mode: 'expanded',
    selectedIndex: 2,
    header: <BrandMonogram text="R" title="Reapt" />,
    footer: <FooterActionButton label="Account" icon="account_circle" />,
  },
};

export const RightDocked: Story = {
  args: {
    side: 'right',
    selectedIndex: 1,
  },
};

export const ElevatedScrolled: Story = {
  args: {
    elevated: true,
    mode: 'expanded',
    selectedIndex: 0,
    header: <BrandMonogram text="R" title="Reapt" />,
  },
};

export const FrenchLocalized: Story = {
  args: {
    locale: 'fr',
    mode: 'expanded',
    items: navItemsFr,
    selectedId: 'cours',
    header: <BrandMonogram text="R" title="Reapt" />,
    footer: <FooterActionButton label="Paramètres" icon="settings" />,
  },
};

export const CompositionalCustom: Story = {
  args: {
    mode: 'expanded',
    items: undefined,
    header: <BrandMonogram text="R" title="Reapt" />,
    children: (
      <Stack gap="2" css={{ paddingInline: '3', paddingBlock: '2' }}>
        <Box className={customSlotCardRecipe({ active: true })}>Overview</Box>
        <Box className={customSlotCardRecipe({ active: false })}>
          Deployments
        </Box>
        <Box className={customSlotCardRecipe({ active: false })}>
          Observability
        </Box>
      </Stack>
    ),
  },
};
