import { Link } from 'react-router';
import type { Contact, Deal } from '../api/types';
import { formatShortDate, formatUsd } from '../lib/format';
import { LateBadge, StageBadge, StatusBadge } from './Badges';

export function DealList({
  deals,
  emptyMessage,
}: {
  deals: Deal[];
  emptyMessage: string;
}) {
  if (deals.length === 0)
    return <p className="muted list-empty">{emptyMessage}</p>;
  return (
    <ul className="record-list" aria-label="Deals">
      {deals.map((deal) => (
        <li key={deal.id}>
          <div>
            <Link className="record-link" to={`/deals/${deal.id}`}>
              {deal.name}
            </Link>
            <span className="muted small">
              Closes {formatShortDate(deal.closeDate)}
              {deal.mainContactName ? ` · ${deal.mainContactName}` : ''}
            </span>
          </div>
          <div className="record-list-meta">
            {deal.overdue && <LateBadge />}
            <StageBadge stage={deal.stage} />
            <span className="mono">{formatUsd(deal.valueUsd)}</span>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function ContactList({
  contacts,
  emptyMessage,
}: {
  contacts: Contact[];
  emptyMessage: string;
}) {
  if (contacts.length === 0)
    return <p className="muted list-empty">{emptyMessage}</p>;
  return (
    <ul className="record-list" aria-label="Contacts">
      {contacts.map((contact) => (
        <li key={contact.id}>
          <div>
            <Link className="record-link" to={`/contacts/${contact.id}`}>
              {contact.name}
            </Link>
            <span className="muted small">
              {contact.jobTitle || contact.email}
            </span>
          </div>
          <StatusBadge status={contact.status} />
        </li>
      ))}
    </ul>
  );
}
