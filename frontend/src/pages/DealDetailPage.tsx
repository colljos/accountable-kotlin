import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useDeal } from '../api/queries';
import { ActivityPanel } from '../components/ActivityPanel';
import { LateBadge, StageBadge } from '../components/Badges';
import { DeleteDealDialog } from '../components/DeleteDialogs';
import { DealForm } from '../components/forms/DealForm';
import { PageHeader } from '../components/PageHeader';
import { ErrorState, LoadingState } from '../components/StateViews';
import { STAGE_BY_KEY } from '../lib/domain';
import { formatDate, formatUsd } from '../lib/format';
import { totalsOf } from '../lib/pipeline';

type Dialog = 'edit' | 'delete' | null;

export function DealDetailPage() {
  const id = Number(useParams().id);
  const deal = useDeal(id);
  const navigate = useNavigate();
  const [dialog, setDialog] = useState<Dialog>(null);
  const close = () => setDialog(null);

  if (deal.isPending) return <LoadingState label="Loading deal" />;
  if (deal.error) {
    return (
      <ErrorState
        error={deal.error}
        onRetry={() => void deal.refetch()}
        backTo={{ to: '/deals', label: 'Back to deals' }}
      />
    );
  }

  const { deal: record, organization, mainContact, timeline } = deal.data;
  const open = STAGE_BY_KEY[record.stage].open;

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <Link to="/deals">Deals</Link> <StageBadge stage={record.stage} />{' '}
            {record.overdue && <LateBadge />}
          </>
        }
        title={record.name}
        subtitle={
          [organization?.name, mainContact?.name].filter(Boolean).join(' · ') ||
          'No organization or main contact'
        }
        actions={
          <>
            <button
              type="button"
              className="button secondary"
              onClick={() => setDialog('edit')}
            >
              Edit
            </button>
            <button
              type="button"
              className="button secondary danger-text"
              aria-label={`Delete ${record.name}`}
              onClick={() => setDialog('delete')}
            >
              Delete
            </button>
          </>
        }
      />
      <section className="kpis" aria-label="Deal figures">
        <article className="kpi">
          <div className="kpi-label">Value</div>
          <div className="kpi-value">{formatUsd(record.valueUsd)}</div>
        </article>
        <article className="kpi">
          <div className="kpi-label">Probability</div>
          <div className="kpi-value">{record.probability}%</div>
        </article>
        <article className="kpi">
          <div className="kpi-label">Expected revenue</div>
          <div className="kpi-value">
            {formatUsd(totalsOf([record]).expectedRevenueUsd)}
          </div>
        </article>
        <article className="kpi">
          <div className="kpi-label">{open ? 'Expected close' : 'Closed'}</div>
          <div className={record.overdue ? 'kpi-value late' : 'kpi-value'}>
            {formatDate(record.closeDate)}
          </div>
          {record.overdue && (
            <div className="kpi-note late">Past its expected close date</div>
          )}
        </article>
      </section>
      <div className="detail-grid">
        <section className="panel">
          <div className="panel-head">
            <h2>Details</h2>
          </div>
          <dl className="details">
            <dt>Organization</dt>
            <dd>
              {organization ? (
                <Link to={`/organizations/${organization.id}`}>
                  {organization.name}
                </Link>
              ) : (
                <span className="muted">No organization</span>
              )}
            </dd>
            <dt>Main contact</dt>
            <dd>
              {mainContact ? (
                <Link to={`/contacts/${mainContact.id}`}>
                  {mainContact.name}
                </Link>
              ) : (
                <span className="muted">No main contact</span>
              )}
            </dd>
            <dt>Stage</dt>
            <dd>
              <StageBadge stage={record.stage} />
            </dd>
            <dt>Added by</dt>
            <dd>{record.addedBy}</dd>
          </dl>
        </section>
        <ActivityPanel
          entries={timeline}
          subject={{ dealId: record.id }}
          subjectName={record.name}
        />
      </div>
      {dialog === 'edit' && <DealForm deal={record} onClose={close} />}
      {dialog === 'delete' && (
        <DeleteDealDialog
          record={record}
          onClose={close}
          onDeleted={() => navigate('/deals')}
        />
      )}
    </>
  );
}
