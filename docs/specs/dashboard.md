# Dashboard

Part of the [Accountable product specification](../spec.md), which holds the rules that apply across the product.

## Dashboard page

- **Dashboard:** Shows won revenue, open pipeline value, weighted expected revenue, follow-ups, recent activity, and a sales funnel. It includes a line chart of deals won and revenue won by month over the trailing 12 calendar months, a bar chart of deal value by stage, and a visual pipeline summary. Figures stay consistent with saved records and refresh when data changes.

## Dashboard calculations

- Open pipeline value is the sum of deal values in New, Qualified, Proposal, and Negotiation. Expected revenue is the sum of `value × probability` for those deals.
- Deals won in a month are deals in Won whose close date falls in that local calendar month; won revenue is the sum of their values. The headline figure shows the current month.
- Stage bars show the sum of deal values currently assigned to each stage. The pipeline summary reflects current open deals; Won and Lost remain visible as closed stages, not part of the open forecast.
- Follow-ups are incomplete activities with a follow-up date. Dates before today are overdue, today is due today, and later dates are upcoming. Recent activity includes manual activities and automatic stage-change entries, newest first.
- Date calculations use the local dates of the person viewing the page, in their browser's time zone, never the server's. The revenue chart covers the trailing 12 calendar months.

## Related

- [Deals](deals.md): stages, default probabilities, and the stage-change entries in recent activity.
- [Activities](activities.md): follow-up dates and completion.
- [Design and theme](design.md): the mockup the dashboard follows, and chart colors.
