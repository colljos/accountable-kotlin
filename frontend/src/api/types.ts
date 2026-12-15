// The JSON shapes of the backend's REST API.

export type Stage =
  'NEW' | 'QUALIFIED' | 'PROPOSAL' | 'NEGOTIATION' | 'WON' | 'LOST';
export type ContactStatus = 'LEAD' | 'QUALIFIED' | 'CUSTOMER';
export type ActivityType = 'NOTE' | 'CALL' | 'EMAIL';
export type FollowUpStatus = 'OVERDUE' | 'DUE_TODAY' | 'UPCOMING';
export type SubjectType = 'CONTACT' | 'DEAL';

export interface Organization {
  id: number;
  name: string;
  website: string;
  industry: string;
  notes: string;
  contactCount: number;
  dealCount: number;
  /** Who added the record: a person's name, or Sample data. */
  addedBy: string;
}

export interface OrganizationInput {
  name: string;
  website: string;
  industry: string;
  notes: string;
}

export interface Contact {
  id: number;
  name: string;
  email: string;
  phone: string;
  jobTitle: string;
  organizationId: number | null;
  organizationName: string | null;
  status: ContactStatus;
  addedBy: string;
}

export interface ContactInput {
  name: string;
  email: string;
  phone: string;
  jobTitle: string;
  organizationId: number | null;
  status: ContactStatus;
}

export interface Deal {
  id: number;
  name: string;
  organizationId: number | null;
  organizationName: string | null;
  mainContactId: number | null;
  mainContactName: string | null;
  stage: Stage;
  valueUsd: number;
  probability: number;
  closeDate: string;
  position: number;
  overdue: boolean;
  addedBy: string;
}

export interface DealInput {
  name: string;
  organizationId: number | null;
  mainContactId: number | null;
  stage: Stage;
  valueUsd: number | null;
  probability: number | null;
  closeDate: string | null;
}

export interface Activity {
  id: number;
  type: ActivityType;
  description: string;
  occurredAt: string;
  followUpDate: string | null;
  completed: boolean;
  contactId: number | null;
  dealId: number | null;
  addedBy: string;
}

export interface ActivityInput {
  type: ActivityType;
  description: string;
  occurredAt: string;
  followUpDate: string | null;
  completed: boolean;
  contactId: number | null;
  dealId: number | null;
}

export interface TimelineEntry {
  kind: 'ACTIVITY' | 'STAGE_CHANGE';
  id: number;
  occurredAt: string;
  description: string;
  activity: Activity | null;
  fromStage: Stage | null;
  toStage: Stage | null;
}

export interface OrganizationDetail {
  organization: Organization;
  contacts: Contact[];
  deals: Deal[];
}

export interface ContactDetail {
  contact: Contact;
  deals: Deal[];
  timeline: TimelineEntry[];
}

export interface DealDetail {
  deal: Deal;
  organization: Organization | null;
  mainContact: Contact | null;
  timeline: TimelineEntry[];
}

export interface OrganizationDeletion {
  unlinkedContacts: number;
  unlinkedDeals: number;
}

export interface ContactDeletion {
  deletedActivities: number;
}

export interface DealDeletion {
  deletedActivities: number;
  deletedStageChanges: number;
}

export interface Totals {
  dealCount: number;
  valueUsd: number;
  expectedRevenueUsd: number;
}

export interface StageTotal extends Totals {
  stage: Stage;
}

export interface PipelineColumn {
  stage: Stage;
  defaultProbability: number;
  deals: Deal[];
  totals: StageTotal;
}

export interface PipelineBoard {
  columns: PipelineColumn[];
  open: Totals;
}

export interface MonthlyWins {
  month: string;
  dealsWon: number;
  revenueUsd: number;
}

export interface FollowUp {
  activity: Activity;
  status: FollowUpStatus;
  subjectType: SubjectType;
  subjectName: string;
}

export interface RecentActivity {
  entry: TimelineEntry;
  subjectType: SubjectType;
  subjectId: number;
  subjectName: string;
  dealValueUsd: number | null;
}

export interface Dashboard {
  today: string;
  wonThisMonth: MonthlyWins;
  openPipeline: Totals;
  stageTotals: StageTotal[];
  monthlyWins: MonthlyWins[];
  followUpCounts: {
    open: number;
    overdue: number;
    dueToday: number;
    upcoming: number;
  };
  followUps: FollowUp[];
  recentActivity: RecentActivity[];
}

export interface ApiErrorBody {
  message: string;
  fieldErrors: Record<string, string>;
  blockingDeals: Deal[];
}
