import type { Meta, StoryObj } from '@storybook/react-vite';
import { cva } from 'styled-system/css';
import { Flex } from 'styled-system/jsx';
import { AnimationDecorator } from '~/components/atoms/animation-decorator.tsx';
import { Galaxy } from '~/components/atoms/galaxy.tsx';
import { Switch } from '~/components/atoms/switch.tsx';

const switchShowcaseRecipe = cva({
  base: {
    gap: '6',
    padding: '4',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
});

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

export const CelestialThemeSwitchDay: Story = {
  args: {
    checked: false,
    size: 'large',
    background: <AnimationDecorator preset="celestial-sky" active={false} />,
    handleContent: <AnimationDecorator preset="celestial-orb" active={false} />,
  },
};

export const CelestialThemeSwitchNight: Story = {
  args: {
    checked: true,
    size: 'large',
    background: <AnimationDecorator preset="celestial-sky" active={true} />,
    handleContent: <AnimationDecorator preset="celestial-orb" active={true} />,
  },
};

export const AuroraSparkleSwitch: Story = {
  args: {
    checked: true,
    size: 'large',
    background: (
      <AnimationDecorator preset="aurora-waves" active={true} speed="slow" />
    ),
    handleContent: <AnimationDecorator preset="sparkle-burst" active={true} />,
  },
};

export const CompassRadarSwitch: Story = {
  args: {
    checked: true,
    size: 'large',
    background: <AnimationDecorator preset="radar-pulse" trigger="always" />,
    handleContent: (
      <AnimationDecorator preset="orbital-compass" active={true} />
    ),
  },
};

export const GalaxyBackdropSwitch: Story = {
  args: {
    checked: true,
    size: 'large',
    background: <Galaxy density={2.4} glowIntensity={0.55} starSpeed={0.35} />,
    handleContent: <AnimationDecorator preset="sparkle-burst" active={true} />,
  },
};

export const FancySwitchesShowcase: Story = {
  render: () => (
    <Flex className={switchShowcaseRecipe()}>
      <Switch
        checked={false}
        size="large"
        background={
          <AnimationDecorator preset="celestial-sky" active={false} />
        }
        handleContent={
          <AnimationDecorator preset="celestial-orb" active={false} />
        }
      />
      <Switch
        checked={true}
        size="large"
        background={<AnimationDecorator preset="celestial-sky" active={true} />}
        handleContent={
          <AnimationDecorator preset="celestial-orb" active={true} />
        }
      />
      <Switch
        checked={true}
        size="large"
        background={
          <AnimationDecorator
            preset="aurora-waves"
            active={true}
            speed="slow"
          />
        }
        handleContent={
          <AnimationDecorator preset="sparkle-burst" active={true} />
        }
      />
      <Switch
        checked={false}
        size="large"
        background={
          <AnimationDecorator preset="radar-pulse" trigger="always" />
        }
        handleContent={
          <AnimationDecorator preset="orbital-compass" active={false} />
        }
      />
      <Switch
        checked={true}
        size="large"
        background={
          <AnimationDecorator preset="radar-pulse" trigger="always" />
        }
        handleContent={
          <AnimationDecorator preset="orbital-compass" active={true} />
        }
      />
    </Flex>
  ),
};
