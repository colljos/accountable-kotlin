# Pipeline

Part of the [Accountable product specification](../spec.md), which holds the rules that apply across the product.

## Pipeline board

- **Pipeline:** Board with one column for each fixed stage, in this order: New, Qualified, Proposal, Negotiation, Won, Lost. Cards can be dragged between columns to change stage and within a column to reorder. The dropped order persists across reloads and is the same for everyone. A deal can be added directly to a column at that stage. The board shows open-deal value and expected revenue; open-stage totals appear per column. Won and Lost deals are excluded from open-pipeline totals.

## Deals on the board

New deals created on the board use that column's stage and probability. Moving or reordering a card persists immediately.

## Related

- [Deals](deals.md): default probabilities, and what a stage change sets and records.
- [Dashboard](dashboard.md): how open pipeline value and expected revenue are calculated.
- [Design and theme](design.md): the mockup the pipeline follows, and stage colors.
