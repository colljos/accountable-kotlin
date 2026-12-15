import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useOrganization } from '../api/queries';
import { DeleteOrganizationDialog } from '../components/DeleteDialogs';
import { ContactForm } from '../components/forms/ContactForm';
import { DealForm } from '../components/forms/DealForm';
import { OrganizationForm } from '../components/forms/OrganizationForm';
import { PageHeader } from '../components/PageHeader';
import { ContactList, DealList } from '../components/RecordLists';
import { ErrorState, LoadingState } from '../components/StateViews';

type Dialog = 'edit' | 'delete' | 'contact' | 'deal' | null;

const websiteUrl = (website: string) =>
  /^https?:\/\//i.test(website) ? website : `https://${website}`;

export function OrganizationDetailPage() {
  const id = Number(useParams().id);
  const organization = useOrganization(id);
  const navigate = useNavigate();
  const [dialog, setDialog] = useState<Dialog>(null);
  const close = () => setDialog(null);

  if (organization.isPending)
    return <LoadingState label="Loading organization" />;
  if (organization.error) {
    return (
      <ErrorState
        error={organization.error}
        onRetry={() => void organization.refetch()}
        backTo={{ to: '/organizations', label: 'Back to organizations' }}
      />
    );
  }

  const { organization: record, contacts, deals } = organization.data;

  return (
    <>
      <PageHeader
        eyebrow={<Link to="/organizations">Organizations</Link>}
        title={record.name}
        subtitle={record.industry || 'No industry recorded'}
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
              onClick={() => setDialog('delete')}
            >
              Delete
            </button>
          </>
        }
      />
      <div className="detail-grid">
        <section className="panel">
          <div className="panel-head">
            <h2>Details</h2>
          </div>
          <dl className="details">
            <dt>Website</dt>
            <dd>
              {record.website ? (
                <a
                  href={websiteUrl(record.website)}
                  target="_blank"
                  rel="noreferrer"
                >
                  {record.website}
                </a>
              ) : (
                <span className="muted">Not recorded</span>
              )}
            </dd>
            <dt>Industry</dt>
            <dd>
              {record.industry || <span className="muted">Not recorded</span>}
            </dd>
            <dt>Notes</dt>
            <dd className="notes">
              {record.notes || <span className="muted">No notes</span>}
            </dd>
            <dt>Added by</dt>
            <dd>{record.addedBy}</dd>
          </dl>
        </section>
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>Contacts</h2>
              <div className="hint">{contacts.length} at this organization</div>
            </div>
            <button
              type="button"
              className="button secondary"
              onClick={() => setDialog('contact')}
            >
              ＋ Add contact
            </button>
          </div>
          <ContactList
            contacts={contacts}
            emptyMessage="No contacts linked yet."
          />
        </section>
        <section className="panel span-2">
          <div className="panel-head">
            <div>
              <h2>Deals</h2>
              <div className="hint">{deals.length} with this organization</div>
            </div>
            <button
              type="button"
              className="button secondary"
              onClick={() => setDialog('deal')}
            >
              ＋ Add deal
            </button>
          </div>
          <DealList deals={deals} emptyMessage="No deals linked yet." />
        </section>
      </div>
      {dialog === 'edit' && (
        <OrganizationForm organization={record} onClose={close} />
      )}
      {dialog === 'delete' && (
        <DeleteOrganizationDialog
          record={record}
          onClose={close}
          onDeleted={() => navigate('/organizations')}
        />
      )}
      {dialog === 'contact' && (
        <ContactForm defaultOrganizationId={record.id} onClose={close} />
      )}
      {dialog === 'deal' && (
        <DealForm defaultOrganizationId={record.id} onClose={close} />
      )}
    </>
  );
}
