import { useState } from 'react';
import { Link } from 'react-router';
import { api } from '../api/client';
import { useDashboard, useSaveMutation } from '../api/queries';
import type { Dashboard, FollowUp, RecentActivity } from '../api/types';
import { AddedBy } from '../components/AddedBy';
import { StageBarChart, WinsLineChart } from '../components/Charts';
import { DealForm } from '../components/forms/DealForm';
import { PageHeader } from '../components/PageHeader';
import { ErrorState, LoadingState } from '../components/StateViews';
import {
  activityTypeLabel,
  plural,
  STAGE_BY_KEY,
  stageLabel,
} from '../lib/domain';
import {
  describeFollowUp,
  formatLongDate,
  formatMonth,
  formatRelative,
  formatUsd,
} from '../lib/format';

const FOLLOW_UP_ICONS = {
  OVERDUE: '!',
  DUE_TODAY: '◷',
  UPCOMING: '↗',
} as const;
const MAX_FOLLOW_UPS = 6;

const subjectPath = (type: 'CONTACT' | 'DEAL', id: number) =>
  type === 'CONTACT' ? `/contacts/${id}` : `/deals/${id}`;

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join('');

function monthComparison(dashboard: Dashboard): string {
  const previous = dashboard.monthlyWins.at(-2);
  if (!previous) return '';
  const previousName = formatMonth(previous.month);
  if (previous.revenueUsd === 0) return `None won in ${previousName}`;
  const change = Math.round(
    ((dashboard.wonThisMonth.revenueUsd - previous.revenueUsd) /
      previous.revenueUsd) *
      100,
  );
  if (change === 0) return `Level with ${previousName}`;
  return `${change > 0 ? '↑' : '↓'} ${Math.abs(change)}% from ${previousName}`;
}

const currentMonthLabel = (today: string) =>
  new Intl.DateTimeFormat('en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${today}T00:00:00Z`));

function FollowUpItem({
  followUp,
  today,
  onDone,
  busy,
}: {
  followUp: FollowUp;
  today: string;
  onDone: () => void;
  busy: boolean;
}) {
  const { activity, status, subjectType, subjectName } = followUp;
  const subjectId =
    (subjectType === 'CONTACT' ? activity.contactId : activity.dealId) ?? 0;
  return (
    <li className={`follow follow-${status.toLowerCase().replace('_', '-')}`}>
      <span className="follow-icon" aria-hidden="true">
        {FOLLOW_UP_ICONS[status]}
      </span>
      <div className="follow-body">
        <strong>{activity.description}</strong>
        <span>
          <Link to={subjectPath(subjectType, subjectId)}>{subjectName}</Link> ·{' '}
          {activityTypeLabel(activity.type)} ·{' '}
          <AddedBy name={activity.addedBy} />
        </span>
        <time dateTime={activity.followUpDate ?? undefined}>
          {describeFollowUp(activity.followUpDate ?? today, today)}
        </time>
      </div>
      <button
        type="button"
        className="link-button"
        aria-label={`Mark done: ${activity.description}`}
        onClick={onDone}
        disabled={busy}
      >
        Done
      </button>
    </li>
  );
}

function RecentItem({ item }: { item: RecentActivity }) {
  const { entry, subjectType, subjectId, subjectName, dealValueUsd } = item;
  const link = (
    <Link to={subjectPath(subjectType, subjectId)}>{subjectName}</Link>
  );
  const isStageChange =
    entry.kind === 'STAGE_CHANGE' && entry.toStage && entry.fromStage;
  return (
    <li className="activity">
      <span className="avatar" aria-hidden="true">
        {initials(subjectName)}
      </span>
      <div>
        {isStageChange ? (
          <strong>
            {link}{' '}
            {entry.toStage === 'WON'
              ? 'marked Won'
              : entry.toStage === 'LOST'
                ? 'marked Lost'
                : `moved to ${stageLabel(entry.toStage!)}`}
          </strong>
        ) : (
          <strong>
            {activityTypeLabel(entry.activity!.type)} logged{' '}
            {subjectType === 'CONTACT' ? 'with' : 'on'} {link}
          </strong>
        )}
        <small>
          {isStageChange ? (
            `Moved from ${stageLabel(entry.fromStage!)}${dealValueUsd !== null ? ` · ${formatUsd(dealValueUsd)}` : ''}`
          ) : (
            <>
              {entry.description} · <AddedBy name={entry.activity!.addedBy} />
            </>
          )}
        </small>
      </div>
      <time dateTime={entry.occurredAt}>
        {formatRelative(entry.occurredAt)}
      </time>
    </li>
  );
}

export function DashboardPage() {
  const dashboard = useDashboard();
  const [creatingDeal, setCreatingDeal] = useState(false);
  const complete = useSaveMutation((activityId: number) =>
    api.activities.setCompleted(activityId, true),
  );

  if (dashboard.isPending)
    return <LoadingState label="Loading the dashboard" />;
  if (dashboard.error)
    return (
      <ErrorState
        error={dashboard.error}
        onRetry={() => void dashboard.refetch()}
      />
    );

  const data = dashboard.data;
  const { followUpCounts, openPipeline, wonThisMonth } = data;
  const openStages = data.stageTotals.filter(
    (total) => STAGE_BY_KEY[total.stage].open,
  );

  return (
    <>
      <PageHeader
        eyebrow={formatLongDate(data.today)}
        title="Sales, in focus"
        actions={
          <>
            <time className="current-period" dateTime={wonThisMonth.month}>
              {currentMonthLabel(data.today)}
            </time>
            <button
              type="button"
              className="button"
              onClick={() => setCreatingDeal(true)}
            >
              ＋ New deal
            </button>
          </>
        }
      />

      <section className="hero" aria-label="Revenue won">
        <div className="hero-copy">
          <div className="hero-label">Revenue won this month</div>
          <div className="hero-figure">
            <strong>{formatUsd(wonThisMonth.revenueUsd)}</strong>
            <span>{monthComparison(data)}</span>
          </div>
          <p className="hero-accent">
            {wonThisMonth.dealsWon === 0
              ? 'No deals closed yet this month.'
              : `${plural(wonThisMonth.dealsWon, 'deal')} closed this month.`}
          </p>
          <p>
            Expected revenue from open deals:{' '}
            {formatUsd(openPipeline.expectedRevenueUsd)}
          </p>
        </div>
        <div>
          <WinsLineChart months={data.monthlyWins} />
          <div className="key">
            <span>
              <i className="key-revenue" />
              Revenue won
            </span>
            <span>
              <i className="key-deals" />
              Deals won
            </span>
          </div>
        </div>
      </section>

      <section className="kpis" aria-label="Key figures">
        <article className="kpi">
          <div>
            <div className="kpi-label">Open pipeline</div>
            <div className="kpi-value" data-testid="open-pipeline">
              {formatUsd(openPipeline.valueUsd)}
            </div>
            <div className="kpi-note muted">
              {plural(openPipeline.dealCount, 'open deal')}
            </div>
          </div>
          <span className="kpi-mark" aria-hidden="true">
            ▦
          </span>
        </article>
        <article className="kpi">
          <div>
            <div className="kpi-label">Expected revenue</div>
            <div className="kpi-value" data-testid="expected-revenue">
              {formatUsd(openPipeline.expectedRevenueUsd)}
            </div>
            <div className="kpi-note muted">
              Value × probability of open deals
            </div>
          </div>
          <span className="kpi-mark" aria-hidden="true">
            ◉
          </span>
        </article>
        <article className="kpi">
          <div>
            <div className="kpi-label">Follow-ups</div>
            <div className="kpi-value" data-testid="open-follow-ups">
              {followUpCounts.open} <small>open</small>
            </div>
            <div className="kpi-note">
              <span className="late">{followUpCounts.overdue} overdue</span> ·{' '}
              {followUpCounts.dueToday} today
            </div>
          </div>
          <span className="kpi-mark" aria-hidden="true">
            ⌁
          </span>
        </article>
        <article className="kpi">
          <div>
            <div className="kpi-label">Won this month</div>
            <div className="kpi-value" data-testid="won-this-month">
              {formatUsd(wonThisMonth.revenueUsd)}
            </div>
            <div className="kpi-note">
              {plural(wonThisMonth.dealsWon, 'closed deal')}
            </div>
          </div>
          <span className="kpi-mark" aria-hidden="true">
            ↗
          </span>
        </article>
      </section>

      <section className="grid">
        <article className="panel">
          <div className="panel-head">
            <div>
              <h3>Deal value by stage</h3>
              <div className="hint">Every stage, including closed deals</div>
            </div>
            <span className="pill">USD</span>
          </div>
          <StageBarChart stageTotals={data.stageTotals} />
        </article>
        <article className="panel">
          <div className="panel-head">
            <div>
              <h3>Today and next</h3>
              <div className="hint">Follow-ups until they are marked done</div>
            </div>
            <span className="pill">{plural(followUpCounts.open, 'task')}</span>
          </div>
          {data.followUps.length === 0 ? (
            <p className="muted list-empty">
              No open follow-ups. Add a follow-up date when you log an activity.
            </p>
          ) : (
            <>
              <ul className="followups" aria-label="Follow-ups">
                {data.followUps.slice(0, MAX_FOLLOW_UPS).map((followUp) => (
                  <FollowUpItem
                    key={followUp.activity.id}
                    followUp={followUp}
                    today={data.today}
                    busy={complete.isPending}
                    onDone={() => complete.mutate(followUp.activity.id)}
                  />
                ))}
              </ul>
              {data.followUps.length > MAX_FOLLOW_UPS && (
                <p className="hint more">
                  {plural(
                    data.followUps.length - MAX_FOLLOW_UPS,
                    'more follow-up',
                  )}{' '}
                  later on
                </p>
              )}
            </>
          )}
        </article>
      </section>

      <section className="bottom">
        <article className="panel">
          <div className="panel-head">
            <div>
              <h3>Pipeline at a glance</h3>
              <div className="hint">
                Open value · {formatUsd(openPipeline.valueUsd)}
              </div>
            </div>
            <Link className="pill" to="/pipeline">
              Expected {formatUsd(openPipeline.expectedRevenueUsd)}
            </Link>
          </div>
          <ol className="funnel" aria-label="Sales funnel">
            {openStages.map((total) => {
              const info = STAGE_BY_KEY[total.stage];
              return (
                <li
                  key={total.stage}
                  className="funnel-step"
                  style={{ backgroundColor: info.tint }}
                  aria-label={`${info.label}, ${formatUsd(total.valueUsd)}, ${info.defaultProbability}% probability, ${plural(total.dealCount, 'open deal')}`}
                >
                  <strong>{formatUsd(total.valueUsd)}</strong>
                  <span className="funnel-label">
                    {info.label} · {info.defaultProbability}%
                  </span>
                </li>
              );
            })}
          </ol>
          <p className="funnel-closed">
            Closed deals are not part of the open forecast.
          </p>
        </article>
        <article className="panel">
          <div className="panel-head">
            <div>
              <h3>Recent activity</h3>
              <div className="hint">
                The latest activities and stage changes
              </div>
            </div>
          </div>
          {data.recentActivity.length === 0 ? (
            <p className="muted list-empty">
              Nothing yet. Activities and stage changes appear here.
            </p>
          ) : (
            <ul className="activity-list" aria-label="Recent activity">
              {data.recentActivity.map((item) => (
                <RecentItem
                  key={`${item.entry.kind}-${item.entry.id}`}
                  item={item}
                />
              ))}
            </ul>
          )}
        </article>
      </section>
      {creatingDeal && <DealForm onClose={() => setCreatingDeal(false)} />}
    </>
  );
}
