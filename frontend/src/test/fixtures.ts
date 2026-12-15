import type {
  Contact,
  Dashboard,
  Deal,
  Organization,
  PipelineBoard,
  Stage,
  TimelineEntry,
} from '../api/types';
import { STAGES } from '../lib/domain';
import { totalsOf } from '../lib/pipeline';

export const organizations: Organization[] = [
  {
    id: 1,
    name: 'Northstar Labs',
    website: 'northstarlabs.com',
    industry: 'Technology',
    notes: 'Weekly check-ins.',
    contactCount: 2,
    dealCount: 2,
    addedBy: 'Sample data',
  },
  {
    id: 2,
    name: 'Atlas Freight',
    website: 'atlasfreight.com',
    industry: 'Logistics',
    notes: '',
    contactCount: 1,
    dealCount: 1,
    addedBy: 'Sam Lee',
  },
  {
    id: 3,
    name: 'Cedar & Stone',
    website: '',
    industry: 'Retail',
    notes: '',
    contactCount: 1,
    dealCount: 0,
    addedBy: 'Sample data',
  },
];

export const contacts: Contact[] = [
  {
    id: 11,
    name: 'Jamie Park',
    email: 'jamie@northstarlabs.com',
    phone: '+1 415 555 0142',
    jobTitle: 'Head of Operations',
    organizationId: 1,
    organizationName: 'Northstar Labs',
    status: 'CUSTOMER',
    addedBy: 'Sample data',
  },
  {
    id: 12,
    name: 'Priya Nair',
    email: 'priya@northstarlabs.com',
    phone: '',
    jobTitle: 'CTO',
    organizationId: 1,
    organizationName: 'Northstar Labs',
    status: 'QUALIFIED',
    addedBy: 'Sample data',
  },
  {
    id: 13,
    name: 'Maya Chen',
    email: 'maya@atlasfreight.com',
    phone: '',
    jobTitle: 'VP Logistics',
    organizationId: 2,
    organizationName: 'Atlas Freight',
    status: 'QUALIFIED',
    addedBy: 'Sample data',
  },
  {
    id: 14,
    name: 'Morgan Lee',
    email: 'morgan@cedarandstone.com',
    phone: '',
    jobTitle: 'Store Lead',
    organizationId: 3,
    organizationName: 'Cedar & Stone',
    status: 'LEAD',
    addedBy: 'Sample data',
  },
];

const deal = (
  id: number,
  name: string,
  stage: Stage,
  valueUsd: number,
  closeDate: string,
  extra: Partial<Deal> = {},
): Deal => ({
  id,
  name,
  organizationId: null,
  organizationName: null,
  mainContactId: null,
  mainContactName: null,
  stage,
  valueUsd,
  probability: STAGES.find((info) => info.stage === stage)!.defaultProbability,
  closeDate,
  position: 0,
  overdue: false,
  addedBy: 'Sample data',
  ...extra,
});

export const deals: Deal[] = [
  deal(21, 'Analytics platform expansion', 'PROPOSAL', 28_000, '2026-12-16', {
    organizationId: 1,
    organizationName: 'Northstar Labs',
    mainContactId: 11,
    mainContactName: 'Jamie Park',
  }),
  deal(22, 'Route planning rollout', 'NEGOTIATION', 32_000, '2026-12-02', {
    organizationId: 2,
    organizationName: 'Atlas Freight',
    mainContactId: 13,
    mainContactName: 'Maya Chen',
    overdue: true,
    addedBy: 'Sam Lee',
  }),
  deal(23, 'Store analytics pilot', 'NEW', 18_000, '2026-12-21', {
    position: 0,
  }),
  deal(24, 'Developer workspace licenses', 'NEW', 22_000, '2027-01-12', {
    position: 1,
  }),
  deal(25, 'Design system build', 'WON', 16_400, '2026-12-08'),
  deal(26, 'Spa booking integration', 'LOST', 20_000, '2026-12-06'),
];

export const contactTimeline: TimelineEntry[] = [
  {
    kind: 'ACTIVITY',
    id: 31,
    occurredAt: '2026-12-08T11:00',
    description: 'Weekly check-in. Adoption is ahead of plan.',
    activity: {
      id: 31,
      type: 'CALL',
      description: 'Weekly check-in. Adoption is ahead of plan.',
      occurredAt: '2026-12-08T11:00',
      followUpDate: '2026-12-01',
      completed: false,
      contactId: 11,
      dealId: null,
      addedBy: 'Sam Lee',
    },
    fromStage: null,
    toStage: null,
  },
  {
    kind: 'ACTIVITY',
    id: 30,
    occurredAt: '2026-11-20T09:30',
    description: 'Introductory call.',
    activity: {
      id: 30,
      type: 'NOTE',
      description: 'Introductory call.',
      occurredAt: '2026-11-20T09:30',
      followUpDate: null,
      completed: false,
      contactId: 11,
      dealId: null,
      addedBy: 'Sample data',
    },
    fromStage: null,
    toStage: null,
  },
];

export const dealTimeline: TimelineEntry[] = [
  {
    kind: 'STAGE_CHANGE',
    id: 41,
    occurredAt: '2026-12-09T09:00',
    description: 'Moved from Proposal to Negotiation',
    activity: null,
    fromStage: 'PROPOSAL',
    toStage: 'NEGOTIATION',
  },
  {
    kind: 'ACTIVITY',
    id: 32,
    occurredAt: '2026-12-01T10:00',
    description: 'Sent route optimisation results.',
    activity: {
      id: 32,
      type: 'EMAIL',
      description: 'Sent route optimisation results.',
      occurredAt: '2026-12-01T10:00',
      followUpDate: null,
      completed: false,
      contactId: null,
      dealId: 22,
      addedBy: 'Sam Lee',
    },
    fromStage: null,
    toStage: null,
  },
];

export function pipelineBoard(fromDeals: Deal[] = deals): PipelineBoard {
  const columns = STAGES.map((info) => {
    const stageDeals = fromDeals
      .filter((item) => item.stage === info.stage)
      .sort((a, b) => a.position - b.position);
    return {
      stage: info.stage,
      defaultProbability: info.defaultProbability,
      deals: stageDeals,
      totals: { stage: info.stage, ...totalsOf(stageDeals) },
    };
  });
  return {
    columns,
    open: totalsOf(
      fromDeals.filter(
        (item) => STAGES.find((info) => info.stage === item.stage)!.open,
      ),
    ),
  };
}

const months = [
  '2026-01',
  '2026-02',
  '2026-03',
  '2026-04',
  '2026-05',
  '2026-06',
  '2026-07',
  '2026-08',
  '2026-09',
  '2026-10',
  '2026-11',
  '2026-12',
];

export function dashboard(overrides: Partial<Dashboard> = {}): Dashboard {
  return {
    today: '2026-12-09',
    wonThisMonth: { month: '2026-12', dealsWon: 2, revenueUsd: 38_400 },
    openPipeline: {
      dealCount: 14,
      valueUsd: 286_000,
      expectedRevenueUsd: 106_500,
    },
    stageTotals: [
      {
        stage: 'NEW',
        dealCount: 4,
        valueUsd: 70_000,
        expectedRevenueUsd: 7_000,
      },
      {
        stage: 'QUALIFIED',
        dealCount: 4,
        valueUsd: 92_000,
        expectedRevenueUsd: 23_000,
      },
      {
        stage: 'PROPOSAL',
        dealCount: 3,
        valueUsd: 66_000,
        expectedRevenueUsd: 33_000,
      },
      {
        stage: 'NEGOTIATION',
        dealCount: 3,
        valueUsd: 58_000,
        expectedRevenueUsd: 43_500,
      },
      {
        stage: 'WON',
        dealCount: 10,
        valueUsd: 153_200,
        expectedRevenueUsd: 153_200,
      },
      { stage: 'LOST', dealCount: 4, valueUsd: 68_000, expectedRevenueUsd: 0 },
    ],
    monthlyWins: months.map((month, index) => ({
      month,
      dealsWon: index === 11 ? 2 : index % 2,
      revenueUsd:
        index === 11 ? 38_400 : index === 10 ? 32_500 : (index % 2) * 12_000,
    })),
    followUpCounts: { open: 2, overdue: 1, dueToday: 1, upcoming: 0 },
    followUps: [
      {
        activity: {
          id: 51,
          type: 'EMAIL',
          description: 'Follow up on pricing',
          occurredAt: '2026-11-30T11:30',
          followUpDate: '2026-12-07',
          completed: false,
          contactId: null,
          dealId: 22,
          addedBy: 'Sample data',
        },
        status: 'OVERDUE',
        subjectType: 'DEAL',
        subjectName: 'Route planning rollout',
      },
      {
        activity: {
          id: 52,
          type: 'CALL',
          description: 'Call Maya Chen',
          occurredAt: '2026-12-08T10:00',
          followUpDate: '2026-12-09',
          completed: false,
          contactId: 13,
          dealId: null,
          addedBy: 'Sam Lee',
        },
        status: 'DUE_TODAY',
        subjectType: 'CONTACT',
        subjectName: 'Maya Chen',
      },
    ],
    recentActivity: [
      {
        entry: {
          kind: 'STAGE_CHANGE',
          id: 41,
          occurredAt: '2026-12-09T09:00',
          description: 'Moved from Proposal to Negotiation',
          activity: null,
          fromStage: 'PROPOSAL',
          toStage: 'NEGOTIATION',
        },
        subjectType: 'DEAL',
        subjectId: 22,
        subjectName: 'Route planning rollout',
        dealValueUsd: 32_000,
      },
      {
        entry: dealTimeline[1],
        subjectType: 'DEAL',
        subjectId: 22,
        subjectName: 'Route planning rollout',
        dealValueUsd: 32_000,
      },
    ],
    ...overrides,
  };
}
