import type { Meta, StoryObj } from '@storybook/react-vite';
import { ErrorBoundaryView } from './error-boundary.tsx';

const meta = {
  title: 'Components/ErrorBoundaryView',
  component: ErrorBoundaryView,
  args: {
    boundary: 'component:card',
    error: new Error('Component render failed'),
    locale: 'en',
  },
} satisfies Meta<typeof ErrorBoundaryView>;

export default meta;
type Story = StoryObj<typeof meta>;

export const ComponentError: Story = {};

export const RootErrorFrench: Story = {
  args: {
    boundary: 'root',
    error: new Error('Échec critique du composant'),
    locale: 'fr',
  },
};

export const SectionError: Story = {
  args: {
    boundary: 'section:hero',
    error: 'Unexpected payload shape',
    locale: 'en',
    density: 'compact',
  },
};
