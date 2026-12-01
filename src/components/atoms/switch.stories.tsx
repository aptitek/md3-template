import { M3eIcon } from '@m3e/react/icon';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { cva } from 'styled-system/css';
import { Box, Flex } from 'styled-system/jsx';
import { AnimationDecorator } from '~/components/atoms/animation-decorator.tsx';
import { Galaxy } from '~/components/atoms/galaxy.tsx';
import { Switch } from '~/components/atoms/switch.tsx';

function CommuteBackdrop({ active }: { readonly active: boolean }) {
  return (
    <AnimationDecorator preset="commute-path" active={active}>
      <Box className="anim_commute_home" aria-hidden="true">
        <M3eIcon name="home" aria-hidden="true" />
      </Box>
      <Box className="anim_commute_school" aria-hidden="true">
        <M3eIcon name="school" aria-hidden="true" />
      </Box>
    </AnimationDecorator>
  );
}

function CommuteWalker({ active }: { readonly active: boolean }) {
  return (
    <AnimationDecorator preset="commute-walker" active={active}>
      <Box className="anim_commute_remote_icon" aria-hidden="true">
        <M3eIcon name="laptop_chromebook" aria-hidden="true" />
      </Box>
      <Box className="anim_commute_walk_icon" aria-hidden="true">
        <M3eIcon name="directions_walk" aria-hidden="true" />
      </Box>
      <Box className="anim_commute_school_icon" aria-hidden="true">
        <M3eIcon name="school" aria-hidden="true" />
      </Box>
    </AnimationDecorator>
  );
}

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

export const LanguageMapPlaneSwitchEn: Story = {
  args: {
    checked: false,
    size: 'large',
    background: <AnimationDecorator preset="channel-map" active={false} />,
    handleContent: <AnimationDecorator preset="channel-plane" active={false} />,
  },
};

export const LanguageMapPlaneSwitchFr: Story = {
  args: {
    checked: true,
    size: 'large',
    locale: 'fr',
    background: <AnimationDecorator preset="channel-map" active={true} />,
    handleContent: <AnimationDecorator preset="channel-plane" active={true} />,
  },
};

export const LanguageFlagsPlaneSwitch: Story = {
  args: {
    checked: true,
    size: 'large',
    locale: 'fr',
    background: <AnimationDecorator preset="channel-flags" active={true} />,
    handleContent: <AnimationDecorator preset="channel-plane" active={true} />,
  },
};

export const LanguageMapFlagOrbSwitch: Story = {
  args: {
    checked: true,
    size: 'large',
    locale: 'fr',
    background: <AnimationDecorator preset="channel-map" active={true} />,
    handleContent: (
      <AnimationDecorator preset="locale-flag-orb" active={true} />
    ),
  },
};

export const StudentCommuteSwitchRemote: Story = {
  args: {
    checked: false,
    size: 'large',
    background: <CommuteBackdrop active={false} />,
    handleContent: <CommuteWalker active={false} />,
  },
};

export const StudentCommuteSwitchInPerson: Story = {
  args: {
    checked: true,
    size: 'large',
    background: <CommuteBackdrop active={true} />,
    handleContent: <CommuteWalker active={true} />,
  },
};

export const SecurityAccessSwitchOpen: Story = {
  args: {
    checked: false,
    size: 'large',
    background: <AnimationDecorator preset="security-vault" active={false} />,
    handleContent: (
      <AnimationDecorator preset="security-padlock" active={false} />
    ),
  },
};

export const SecurityAccessSwitchRestricted: Story = {
  args: {
    checked: true,
    size: 'large',
    background: <AnimationDecorator preset="security-vault" active={true} />,
    handleContent: (
      <AnimationDecorator preset="security-padlock" active={true} />
    ),
  },
};

export const TimeModeSwitch12h: Story = {
  args: {
    checked: false,
    size: 'large',
    background: <AnimationDecorator preset="time-dial" active={false} />,
    handleContent: <AnimationDecorator preset="time-clock" active={false} />,
  },
};

export const TimeModeSwitch24h: Story = {
  args: {
    checked: true,
    size: 'large',
    background: <AnimationDecorator preset="time-dial" active={true} />,
    handleContent: <AnimationDecorator preset="time-clock" active={true} />,
  },
};

export const AmPmSwitchAM: Story = {
  args: {
    checked: false,
    size: 'large',
    background: <AnimationDecorator preset="ampm-dial" active={false} />,
    handleContent: <AnimationDecorator preset="ampm-orb" active={false} />,
  },
};

export const AmPmSwitchPM: Story = {
  args: {
    checked: true,
    size: 'large',
    background: <AnimationDecorator preset="ampm-dial" active={true} />,
    handleContent: <AnimationDecorator preset="ampm-orb" active={true} />,
  },
};

export const FancySwitchesShowcase: Story = {
  render: () => (
    <Flex className={switchShowcaseRecipe()}>
      <Switch
        checked={false}
        size="large"
        background={<AnimationDecorator preset="ampm-dial" active={false} />}
        handleContent={<AnimationDecorator preset="ampm-orb" active={false} />}
      />
      <Switch
        checked={true}
        size="large"
        background={<AnimationDecorator preset="ampm-dial" active={true} />}
        handleContent={<AnimationDecorator preset="ampm-orb" active={true} />}
      />
      <Switch
        checked={false}
        size="large"
        background={<AnimationDecorator preset="time-dial" active={false} />}
        handleContent={
          <AnimationDecorator preset="time-clock" active={false} />
        }
      />
      <Switch
        checked={true}
        size="large"
        background={<AnimationDecorator preset="time-dial" active={true} />}
        handleContent={<AnimationDecorator preset="time-clock" active={true} />}
      />
      <Switch
        checked={false}
        size="large"
        background={
          <AnimationDecorator preset="security-vault" active={false} />
        }
        handleContent={
          <AnimationDecorator preset="security-padlock" active={false} />
        }
      />
      <Switch
        checked={true}
        size="large"
        background={
          <AnimationDecorator preset="security-vault" active={true} />
        }
        handleContent={
          <AnimationDecorator preset="security-padlock" active={true} />
        }
      />
      <Switch
        checked={false}
        size="large"
        background={<CommuteBackdrop active={false} />}
        handleContent={<CommuteWalker active={false} />}
      />
      <Switch
        checked={true}
        size="large"
        background={<CommuteBackdrop active={true} />}
        handleContent={<CommuteWalker active={true} />}
      />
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
        checked={false}
        size="large"
        background={<AnimationDecorator preset="channel-map" active={false} />}
        handleContent={
          <AnimationDecorator preset="channel-plane" active={false} />
        }
      />
      <Switch
        checked={true}
        size="large"
        background={<AnimationDecorator preset="channel-map" active={true} />}
        handleContent={
          <AnimationDecorator preset="channel-plane" active={true} />
        }
      />
      <Switch
        checked={false}
        size="large"
        background={
          <AnimationDecorator preset="channel-flags" active={false} />
        }
        handleContent={
          <AnimationDecorator preset="channel-plane" active={false} />
        }
      />
      <Switch
        checked={true}
        size="large"
        background={<AnimationDecorator preset="channel-flags" active={true} />}
        handleContent={
          <AnimationDecorator preset="channel-plane" active={true} />
        }
      />
      <Switch
        checked={false}
        size="large"
        background={<AnimationDecorator preset="channel-map" active={false} />}
        handleContent={
          <AnimationDecorator preset="locale-flag-orb" active={false} />
        }
      />
      <Switch
        checked={true}
        size="large"
        background={<AnimationDecorator preset="channel-map" active={true} />}
        handleContent={
          <AnimationDecorator preset="locale-flag-orb" active={true} />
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
