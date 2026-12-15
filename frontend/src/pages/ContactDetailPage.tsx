import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useContact } from '../api/queries';
import { ActivityPanel } from '../components/ActivityPanel';
import { StatusBadge } from '../components/Badges';
import { DeleteContactDialog } from '../components/DeleteDialogs';
import { ContactForm } from '../components/forms/ContactForm';
import { DealForm } from '../components/forms/DealForm';
import { PageHeader } from '../components/PageHeader';
import { DealList } from '../components/RecordLists';
import { ErrorState, LoadingState } from '../components/StateViews';

type Dialog = 'edit' | 'delete' | 'deal' | null;

export function ContactDetailPage() {
  const id = Number(useParams().id);
  const contact = useContact(id);
  const navigate = useNavigate();
  const [dialog, setDialog] = useState<Dialog>(null);
  const close = () => setDialog(null);

  if (contact.isPending) return <LoadingState label="Loading contact" />;
  if (contact.error) {
    return (
      <ErrorState
        error={contact.error}
        onRetry={() => void contact.refetch()}
        backTo={{ to: '/contacts', label: 'Back to contacts' }}
      />
    );
  }

  const { contact: record, deals, timeline } = contact.data;
  const subtitle = [record.jobTitle, record.organizationName]
    .filter(Boolean)
    .join(' at ');

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <Link to="/contacts">Contacts</Link>{' '}
            <StatusBadge status={record.status} />
          </>
        }
        title={record.name}
        subtitle={subtitle || 'No job title or organization recorded'}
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
      <div className="detail-grid">
        <div className="detail-side">
          <section className="panel">
            <div className="panel-head">
              <h2>Details</h2>
            </div>
            <dl className="details">
              <dt>Organization</dt>
              <dd>
                {record.organizationId ? (
                  <Link to={`/organizations/${record.organizationId}`}>
                    {record.organizationName}
                  </Link>
                ) : (
                  <span className="muted">No organization</span>
                )}
              </dd>
              <dt>Email</dt>
              <dd>
                {record.email ? (
                  <a href={`mailto:${record.email}`}>{record.email}</a>
                ) : (
                  <span className="muted">Not recorded</span>
                )}
              </dd>
              <dt>Phone</dt>
              <dd>
                {record.phone || <span className="muted">Not recorded</span>}
              </dd>
              <dt>Job title</dt>
              <dd>
                {record.jobTitle || <span className="muted">Not recorded</span>}
              </dd>
              <dt>Added by</dt>
              <dd>{record.addedBy}</dd>
            </dl>
          </section>
          <section className="panel">
            <div className="panel-head">
              <div>
                <h2>Deals</h2>
                <div className="hint">
                  Where {record.name} is the main contact
                </div>
              </div>
              <button
                type="button"
                className="button secondary"
                onClick={() => setDialog('deal')}
              >
                ＋ Add deal
              </button>
            </div>
            <DealList
              deals={deals}
              emptyMessage="Not the main contact on any deal."
            />
          </section>
        </div>
        <ActivityPanel
          entries={timeline}
          subject={{ contactId: record.id }}
          subjectName={record.name}
        />
      </div>
      {dialog === 'edit' && <ContactForm contact={record} onClose={close} />}
      {dialog === 'delete' && (
        <DeleteContactDialog
          record={record}
          onClose={close}
          onDeleted={() => navigate('/contacts')}
        />
      )}
      {dialog === 'deal' && (
        <DealForm
          defaultOrganizationId={record.organizationId}
          defaultMainContactId={record.id}
          onClose={close}
        />
      )}
    </>
  );
}
