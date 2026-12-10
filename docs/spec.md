# Accountable product specification

## Problem and product

Small businesses often track customers and sales in spreadsheets, inboxes, and people's heads. This makes it hard to see which organizations they work with, who their contacts are, what is in the sales pipeline, what last happened with a customer, and what needs to happen next.

Accountable is a local, single-user sales CRM for a salesperson at a small B2B business. It brings organizations, contacts, deals, activity, and next steps into one place. This specification describes the product as it exists today; individual change intents and plans define work on the product but do not override this specification.

## Navigation and appearance

The desktop application has persistent navigation for Dashboard, Organizations, Contacts, Deals, and Pipeline. Each section provides useful loading, empty, and error states, and a way to open record details.

- **Theme:** Light mode is the default. A light/dark toggle is available in the persistent navigation on every page, and the selected mode is remembered across reloads in browser storage. The active mode applies to every section, including charts, dialogs, and messages. Light mode keeps its established appearance, and the app does not follow the device theme automatically.
- **Dashboard:** Shows won revenue, open pipeline value, weighted expected revenue, follow-ups, recent activity, and a sales funnel. It includes a line chart of deals won and revenue won by month over the trailing 12 calendar months, a bar chart of deal value by stage, and a visual pipeline summary. Figures stay consistent with saved records and refresh when data changes.
- **Organizations:** Searchable, sortable table with add, edit, and delete actions. The detail view lists linked contacts and deals.
- **Contacts:** Searchable, sortable table, filterable by Lead, Qualified, or Customer, with add, edit, and delete actions. The detail view shows its organization, deals where it is the main contact, and a newest-first activity timeline.
- **Deals:** Searchable, sortable table with add, edit, and delete actions. The table shows stage, value, probability, close date, and an overdue indicator. The detail view shows its organization, main contact, and newest-first timeline.
- **Pipeline:** Board with one column for each fixed stage, in this order: New, Qualified, Proposal, Negotiation, Won, Lost. Cards can be dragged between columns to change stage and within a column to reorder. The dropped order persists across reloads. A deal can be added directly to a column at that stage. The board shows open-deal value and expected revenue; open-stage totals appear per column. Won and Lost deals are excluded from open-pipeline totals.

## Records and business rules

- **Organization:** Name, website, industry, and notes. An organization has many contacts and deals. Deleting requires confirmation, preserves linked contacts and deals, and clears their organization links.
- **Contact:** Name, email, phone, job title, optional organization, and status (Lead, Qualified, Customer). A lead is a contact with Lead status. Deleting requires confirmation and is blocked while any deal names the contact as its main contact. Once unlinked from those deals, deleting the contact also deletes its activities.
- **Deal:** Name, optional organization and main contact, stage, value in USD, probability, and expected or actual close date. Default probabilities are 10% at New, 25% at Qualified, 50% at Proposal, 75% at Negotiation, 100% at Won, and 0% at Lost. A stage change sets the new stage's default probability, even if the old probability was edited manually; editing probability alone is retained until the next stage change. New deals created on the board use that column's stage and probability. Moving or reordering a card persists immediately. A stage change creates a timeline and recent-activity entry; reordering within a stage does not.
- **Activity:** A note, call, or email associated with a contact or deal, with a description, occurrence date/time, optional follow-up date, and completion state. Activities can be added, edited, and deleted. They appear newest first in the relevant timeline. An open follow-up appears on the dashboard until completed and is distinguished as overdue, due today, or upcoming.

All records and changes persist in the local database across browser refreshes and app restarts. Deletions require confirmation and explain their effects. Deleting a deal deletes its activities and stage-change history. The database can be reset to sample data with the documented command; manual database backup and restore instructions are documented.

## Dashboard calculations

- Open pipeline value is the sum of deal values in New, Qualified, Proposal, and Negotiation. Expected revenue is the sum of `value × probability` for those deals.
- Deals won in a month are deals in Won whose close date falls in that local calendar month; won revenue is the sum of their values. The headline figure shows the current month.
- Stage bars show the sum of deal values currently assigned to each stage. The pipeline summary reflects current open deals; Won and Lost remain visible as closed stages, not part of the open forecast.
- Follow-ups are incomplete activities with a follow-up date. Dates before today are overdue, today is due today, and later dates are upcoming. Recent activity includes manual activities and automatic stage-change entries, newest first.
- Date calculations use the computer's local dates. The revenue chart covers the trailing 12 calendar months.

## Design

Follow the Accountable brand guide in `.claude/skills/brand/SKILL.md`.

- Use Mockup 2, Northstar (`docs/mockups/02-northstar.html` and `docs/mockups/02-northstar.png`), as the visual direction for the dashboard and pipeline while preserving the behavior and brand constraints in this specification.
- Use Instrument Sans for headings and body, Instrument Serif sparingly for accents, and JetBrains Mono for numbers and identifiers. Bundle fonts locally so the application works offline.
- Keep theme colors in centralized tokens. Light mode uses the light page background (`#F0F4F5`), white rounded panels/cards without outlines, and Midnight ink (`#073B4C`). Dark mode uses the page background (`#04232E`), black rounded panels/cards without outlines, and Sea Mist ink (`#CDD8DB`). Use Sea Green (`#06D6A0`), Marigold (`#FFC145`), and Coral (`#F78C6B`) for adjacent chart series or stages, with Cerulean (`#118AB2`) and Raspberry (`#EF476F`) for further series. Darken Sea Green and Marigold for small text on light backgrounds and lighten them on dark backgrounds. Dark-mode text meets WCAG AA contrast: at least 4.5:1 for normal text and 3:1 for large text.
- Keep the presentation sharp, modern, and professional, especially on the dashboard. Avoid one-edge panel borders, top-only rules, and overused gradients. Use plain business English, short labels, no exclamation marks, and always include currency with money values.

## Platform and boundaries

The product supports US dollars, light and dark modes, and desktop/laptop layouts. Google Chrome is the supported browser. The app runs locally on macOS, Linux, and Windows, with no internet required during use. It includes realistic sample data across organizations, contact statuses, all deal stages, recent and historical close dates, and follow-ups due soon and overdue.

The frontend uses TypeScript, React, and Vite; the backend uses Kotlin, Spring Boot 4.2, and Spring Web MVC with Gradle Kotlin DSL. The frontend and backend communicate through a JSON REST API. Data is stored in a local H2 database file using Spring Data JPA, and sample data is seeded when the database is first created.

Root commands are `npm run dev` to start the app, `npm test` to run the full suite, and `npm run seed` to reset sample data. Tests use an isolated database and cover frontend behavior with Vitest, backend behavior with Kotlin unit tests, and browser flows in installed Google Chrome through Playwright Test (`@playwright/test`) in `e2e/`. Run instructions and manual database backup/restore steps are in `docs/STATUS.md`.

Accountable currently does not include sign-in, multi-user access, a phone layout, automatic device-theme detection, AI, integrations, reports beyond the dashboard, tags, custom fields, editable stages, or import/export. These boundaries describe the product today, not future change proposals.