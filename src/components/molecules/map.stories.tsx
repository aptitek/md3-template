import type { Meta, StoryObj } from '@storybook/react-vite';
import { cva } from 'styled-system/css';
import { Flex } from 'styled-system/jsx';
import { Map3D } from '~/components/molecules/map.tsx';

const mapShowcaseRecipe = cva({
  base: {
    gap: '6',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
  },
});

const meta: Meta<typeof Map3D> = {
  title: 'Molecules/Map3D',
  component: Map3D,
  tags: ['autodocs'],
  parameters: { layout: 'centered' },
};

export default meta;
type Story = StoryObj<typeof Map3D>;

export const DefaultUnfolding3D: Story = {
  args: {
    latitude: 48.7118,
    longitude: 2.1698,
    zoom: 15.2,
    pitch: 55,
    bearing: -25,
    pinLabel: 'Campus Paris-Saclay',
    showControls: true,
    width: 480,
    height: 310,
  },
};

export const InitialFoldedOrigami: Story = {
  args: {
    latitude: 48.8584,
    longitude: 2.2945,
    zoom: 15.2,
    pitch: 55,
    bearing: -25,
    pinLabel: 'Pavillon Poincaré',
    initialFolded: true,
    showControls: true,
    width: 480,
    height: 310,
  },
};

export const InstantOpen3D: Story = {
  args: {
    latitude: 48.7118,
    longitude: 2.1698,
    zoom: 15.2,
    pitch: 55,
    bearing: -25,
    pinLabel: 'Campus Paris-Saclay',
    foldable: false,
    showControls: true,
    width: 480,
    height: 310,
  },
};

export const NoWebGLFallback: Story = {
  args: {
    latitude: 48.7118,
    longitude: 2.1698,
    pinLabel: 'Campus Paris-Saclay',
    disableWebGL: true,
    foldable: false,
    width: 460,
    height: 280,
  },
};

export const ThemesAndStatesShowcase: Story = {
  render: () => (
    <Flex className={mapShowcaseRecipe()}>
      <Map3D
        latitude={48.7118}
        longitude={2.1698}
        pinLabel="Campus Paris-Saclay"
        ariaLabel="Campus Paris-Saclay map"
        unfoldOnLoad={false}
        showControls={true}
        width={420}
        height={270}
      />
      <Map3D
        latitude={48.8584}
        longitude={2.2945}
        pinLabel="Pavillon Poincaré"
        ariaLabel="Pavillon Poincaré map"
        initialFolded={true}
        showControls={true}
        width={420}
        height={270}
      />
    </Flex>
  ),
};
