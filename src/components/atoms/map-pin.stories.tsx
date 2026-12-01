import type { Meta, StoryObj } from '@storybook/react-vite';
import { Box, HStack } from 'styled-system/jsx';
import { MapPin } from '~/components/atoms/map-pin.tsx';
import { resolveA11yString } from '~/i18n/strings.ts';

const meta = {
  title: 'Atoms/MapPin',
  component: MapPin,
  args: {
    label: resolveA11yString('en', 'mapPinLabel'),
    color: 'var(--theme-primary)',
    icon: 'location_on',
    iconVariant: 'rounded',
    chipVariant: 'elevated',
    orientation: 'billboard',
    groundEffects: 'both',
    interaction: 'auto',
  },
  decorators: [
    (Story) => (
      <Box css={{ bg: 'surfaceContainer', color: 'onSurface', padding: '8' }}>
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof MapPin>;

export default meta;
type Story = StoryObj<typeof meta>;

export const DefaultPrimary: Story = {};

export const SpatialProjection: Story = {
  args: {
    longitude: 2.3522,
    latitude: 48.8566,
    color: 'var(--theme-tertiary)',
    icon: 'pin_drop',
    iconVariant: 'sharp',
  },
};

export const PaletteShowcase: Story = {
  render: () => (
    <HStack gap="8">
      <MapPin
        label={resolveA11yString('en', 'mapPinLabel')}
        color="var(--theme-primary)"
        icon="location_on"
      />
      <MapPin
        label={resolveA11yString('fr', 'mapPinLabel')}
        color="var(--theme-secondary)"
        icon="pin_drop"
        chipVariant="outlined"
      />
      <MapPin
        color="var(--theme-error)"
        icon="flag"
        groundEffects="shadow"
        interaction="disabled"
      />
    </HStack>
  ),
};
