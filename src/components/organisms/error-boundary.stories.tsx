import type { Meta, StoryObj } from '@storybook/react-vite';
import { ErrorBoundaryView } from './error-boundary.tsx';

const meta = {
  title: 'Organisms/ErrorBoundaryView',
  component: ErrorBoundaryView,
  args: {
    boundary: 'component:card',
    error: new Error('Component render failed'),
    severity: 'error',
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
    severity: 'error',
    locale: 'fr',
  },
};

export const SectionError: Story = {
  args: {
    boundary: 'section:hero',
    error: 'Unexpected payload shape',
    severity: 'warning',
    locale: 'en',
    density: 'compact',
  },
};

export const InfoBoundary: Story = {
  args: {
    boundary: 'component:banner',
    error: 'Fallback content active',
    severity: 'info',
    locale: 'en',
    density: 'compact',
  },
};
