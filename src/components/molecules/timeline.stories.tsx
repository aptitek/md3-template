import type { Meta, StoryObj } from '@storybook/react-vite';
import { Box } from 'styled-system/jsx';
import { Timeline } from '~/components/molecules/timeline.tsx';
import type { TimelineEntry } from '~/theme/timeline-state.ts';

function CohortCard({
  name,
  meta,
}: {
  readonly name: string;
  readonly meta: string;
}) {
  return (
    <Box>
      <Box css={{ fontWeight: '700', fontSize: 'md' }}>{name}</Box>
      <Box css={{ color: 'onSurfaceVariant' }}>{meta}</Box>
    </Box>
  );
}

const SCHOOL_YEAR_ENTRIES: readonly TimelineEntry[] = [
  {
    id: 'y-2025',
    label: '2025',
    tone: 'secondary',
    icon: 'school',
    children: [
      <CohortCard
        key="a"
        name="Cohort Alpha · B1"
        meta="28 students · Core CS"
      />,
      <CohortCard
        key="b"
        name="Cohort Beta · B2"
        meta="24 students · Web & UI"
      />,
    ],
  },
  {
    id: 'y-2026',
    label: '2026',
    tone: 'primary',
    icon: 'groups',
    children: [
      <CohortCard
        key="c"
        name="Cohort Gamma · B1"
        meta="32 students · Foundations"
      />,
      <CohortCard
        key="d"
        name="Cohort Alpha · B2"
        meta="27 students · Systems"
      />,
      <CohortCard
        key="e"
        name="Cohort Beta · B3"
        meta="23 students · Capstone"
      />,
    ],
  },
  {
    id: 'y-2027',
    label: '2027',
    tone: 'info',
    icon: 'science',
    children: [
      <CohortCard
        key="f"
        name="Cohort Delta · B1"
        meta="30 students · AI Track"
      />,
      <CohortCard
        key="g"
        name="Cohort Gamma · B2"
        meta="31 students · Graphics"
      />,
    ],
  },
  {
    id: 'y-2028',
    label: '2028',
    endLabel: '2029',
    tone: 'tertiary',
    icon: 'workspace_premium',
    children: [
      <CohortCard
        key="h"
        name="Cohort Delta · B2"
        meta="29 students · Honors"
      />,
      <CohortCard
        key="i"
        name="Cohort Epsilon · B1"
        meta="34 students · Design"
      />,
    ],
  },
];

const MILESTONE_ENTRIES: readonly TimelineEntry[] = [
  {
    id: 'm-1',
    label: 'Q1 2026',
    tone: 'primary',
    children: <CohortCard name="Token Foundation" meta="MD3 & Solarized" />,
  },
  {
    id: 'm-2',
    label: 'Q2 2026',
    tone: 'info',
    children: [
      <CohortCard key="x" name="3D MapLibre" meta="Origami Accordeon" />,
      <CohortCard
        key="y"
        name="Analog & Digital Clocks"
        meta="Expressive Motion"
      />,
    ],
  },
  {
    id: 'm-3',
    label: 'Q3 2026',
    tone: 'warning',
    children: <CohortCard name="Schedule Calendar" meta="Drag & Resize" />,
  },
  {
    id: 'm-4',
    label: 'Q4 2026',
    tone: 'error',
    children: (
      <CohortCard name="Expressive Timeline" meta="Cohorts & Stepping" />
    ),
  },
];

const meta = {
  title: 'Molecules/Timeline',
  component: Timeline,
  parameters: { layout: 'padded' },
  args: {
    entries: SCHOOL_YEAR_ENTRIES,
    orientation: 'horizontal',
    scrollMode: 'step',
    labelPlacement: 'between',
    initialIndex: 1,
  },
} satisfies Meta<typeof Timeline>;

export default meta;
type Story = StoryObj<typeof meta>;

export const SchoolYearCohortsStep: Story = {};

export const HorizontalOnNodeLabels: Story = {
  args: {
    entries: MILESTONE_ENTRIES,
    orientation: 'horizontal',
    scrollMode: 'free',
    labelPlacement: 'on-node',
    initialIndex: 1,
  },
};

export const VerticalOnNodeLabels: Story = {
  args: {
    entries: MILESTONE_ENTRIES,
    orientation: 'vertical',
    scrollMode: 'free',
    labelPlacement: 'on-node',
    initialIndex: 1,
  },
};

export const VerticalBetweenYearsFrench: Story = {
  args: {
    entries: SCHOOL_YEAR_ENTRIES,
    orientation: 'vertical',
    scrollMode: 'free',
    labelPlacement: 'between',
    locale: 'fr',
    initialIndex: 1,
  },
};
