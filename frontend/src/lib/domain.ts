import type { ActivityType, ContactStatus, Stage } from '../api/types';

export interface StageInfo {
  stage: Stage;
  label: string;
  defaultProbability: number;
  open: boolean;
  color: string;
  tint: string;
}

// Brand order for side-by-side series: Sea Green, Marigold, Coral, then Cerulean. Closed stages use quieter tones.
export const STAGES: StageInfo[] = [
  {
    stage: 'NEW',
    label: 'New',
    defaultProbability: 10,
    open: true,
    color: 'var(--stage-new-color)',
    tint: 'var(--stage-new-tint)',
  },
  {
    stage: 'QUALIFIED',
    label: 'Qualified',
    defaultProbability: 25,
    open: true,
    color: 'var(--stage-qualified-color)',
    tint: 'var(--stage-qualified-tint)',
  },
  {
    stage: 'PROPOSAL',
    label: 'Proposal',
    defaultProbability: 50,
    open: true,
    color: 'var(--stage-proposal-color)',
    tint: 'var(--stage-proposal-tint)',
  },
  {
    stage: 'NEGOTIATION',
    label: 'Negotiation',
    defaultProbability: 75,
    open: true,
    color: 'var(--stage-negotiation-color)',
    tint: 'var(--stage-negotiation-tint)',
  },
  {
    stage: 'WON',
    label: 'Won',
    defaultProbability: 100,
    open: false,
    color: 'var(--stage-won-color)',
    tint: 'var(--stage-won-tint)',
  },
  {
    stage: 'LOST',
    label: 'Lost',
    defaultProbability: 0,
    open: false,
    color: 'var(--stage-lost-color)',
    tint: 'var(--stage-lost-tint)',
  },
];

export const STAGE_BY_KEY: Record<Stage, StageInfo> = Object.fromEntries(
  STAGES.map((info) => [info.stage, info]),
) as Record<Stage, StageInfo>;

export const stageLabel = (stage: Stage) => STAGE_BY_KEY[stage].label;

export const CONTACT_STATUSES: { status: ContactStatus; label: string }[] = [
  { status: 'LEAD', label: 'Lead' },
  { status: 'QUALIFIED', label: 'Qualified' },
  { status: 'CUSTOMER', label: 'Customer' },
];

export const statusLabel = (status: ContactStatus) =>
  CONTACT_STATUSES.find((item) => item.status === status)?.label ?? status;

export const ACTIVITY_TYPES: { type: ActivityType; label: string }[] = [
  { type: 'NOTE', label: 'Note' },
  { type: 'CALL', label: 'Call' },
  { type: 'EMAIL', label: 'Email' },
];

export const activityTypeLabel = (type: ActivityType) =>
  ACTIVITY_TYPES.find((item) => item.type === type)?.label ?? type;

export const plural = (
  count: number,
  singular: string,
  pluralForm = `${singular}s`,
) => `${count} ${count === 1 ? singular : pluralForm}`;
