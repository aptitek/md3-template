import type { Meta, StoryObj } from '@storybook/react-vite';
import { Box } from 'styled-system/jsx';
import { TimelineItem } from '~/components/atoms/timeline-item.tsx';

const meta = {
  title: 'Atoms/TimelineItem',
  component: TimelineItem,
  decorators: [
    (Story) => (
      <Box className="tl" data-orientation="vertical" data-labels="on-node">
        <Box className="tl_track" role="list">
          <Story />
        </Box>
      </Box>
    ),
  ],
} satisfies Meta<typeof TimelineItem>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    entry: {
      id: 'item-1',
      label: '2026',
      tone: 'primary',
      icon: 'school',
      children: <Box>{'Cohort Alpha · B1'}</Box>,
    },
    index: 0,
    active: true,
    between: false,
    orientation: 'vertical',
    onSelect: () => {},
  },
};
