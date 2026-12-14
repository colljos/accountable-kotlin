# Deals

Part of the [Accountable product specification](../spec.md), which holds the rules that apply across the product.

## Deals section

- **Deals:** Searchable, sortable table with add, edit, and delete actions. The table shows stage, value, probability, close date, and an overdue indicator. The detail view shows its organization, main contact, and newest-first timeline.

## Deal record

- **Deal:** Name, optional organization and main contact, stage, value in USD, probability, and expected or actual close date. Default probabilities are 10% at New, 25% at Qualified, 50% at Proposal, 75% at Negotiation, 100% at Won, and 0% at Lost. A stage change sets the new stage's default probability, even if the old probability was edited manually; editing probability alone is retained until the next stage change. A stage change creates a timeline and recent-activity entry; reordering within a stage does not.

Deleting a deal deletes its activities and stage-change history.

## Related

- [Pipeline](pipeline.md): the stage order, and adding, moving and reordering deals on the board.
- [Contacts](contacts.md): why a contact can't be deleted while it is a deal's main contact.
- [Activities](activities.md): the entries in a deal's timeline.
- [Dashboard](dashboard.md): how deal values and probabilities feed the dashboard figures.
