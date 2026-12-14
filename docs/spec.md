# Accountable product specification

This is the summary of the specification. It describes the product as a whole and holds the rules that apply across it. The detail for each product area is in its own file in `docs/specs/`, listed in the [index](#index). This summary and the area files together are the specification. Each rule is written in one place: here if it applies across the product, otherwise in its area file.

## Problem and product

Small businesses often track customers and sales in spreadsheets, inboxes, and people's heads. This makes it hard to see which organizations they work with, who their contacts are, what is in the sales pipeline, what last happened with a customer, and what needs to happen next. When a few people sell together, each of them needs to see the same records.

Accountable is a sales CRM on the web for a small sales team at a B2B business. Everyone on the team signs in and works on the same organizations, contacts, deals, activity, and next steps, in one place. This specification describes the product as it exists today; individual change intents and plans define work on the product but do not override this specification.

## Across the product

Everyone signs in with an email and password. Signed out, every page shows the sign-in screen and every API route refuses the request. [Sign-in and users](specs/users.md) has the rules.

Signed in, the desktop application has a persistent top bar with the Accountable name, navigation for Dashboard, Organizations, Contacts, Deals, and Pipeline, a [search](specs/search.md) box, and a menu under the person's initials. Each section provides useful loading, empty, and error states, and a way to open record details.

Everyone signed in sees every record and can add, change, and delete any of them. All records and changes are saved in one shared database, so the whole team sees the same data, and they persist across browser refreshes and app restarts. Pages don't update live: a change someone else makes shows the next time the page loads its data. When two people change the same record, the last save wins. Deletions require confirmation and explain their effects.

Each organization, contact, deal, and activity records who added it and who last changed it, taken from the person signed in. The organization, contact, and deal detail views show who added the record, and each activity shows who added it wherever it appears: in timelines, recent activity, and follow-ups. [Sign-in and users](specs/users.md) says how people are named.

Accountable currently does not include roles or permissions, sign-up, password reset, sign-in with Google or magic links, live updates between people, a phone layout, AI, integrations, reports beyond the dashboard, tags, custom fields, editable stages, or import/export. These boundaries describe the product today, not future change proposals.

## Index

| Area              | File                                             | What it covers                                                                                                         |
| ----------------- | ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------- |
| Sign-in and users | [specs/users.md](specs/users.md)                 | Signing in and out, how the backend checks who is signed in, people's names and initials, and the user menu            |
| Search            | [specs/search.md](specs/search.md)               | The search box in the top bar: what it finds, how matches work, and its results                                        |
| Dashboard         | [specs/dashboard.md](specs/dashboard.md)         | The dashboard's figures, charts, follow-ups and recent activity, and how each is calculated                            |
| Organizations     | [specs/organizations.md](specs/organizations.md) | The Organizations section and the organization record, including what deleting one does                                |
| Contacts          | [specs/contacts.md](specs/contacts.md)           | The Contacts section and the contact record, including statuses and when a contact can be deleted                      |
| Deals             | [specs/deals.md](specs/deals.md)                 | The Deals section and the deal record: stages, default probabilities, stage changes and deleting a deal                |
| Pipeline          | [specs/pipeline.md](specs/pipeline.md)           | The pipeline board, its totals, and adding, moving and reordering deals on it                                          |
| Activities        | [specs/activities.md](specs/activities.md)       | Notes, calls and emails, their timelines, and follow-ups                                                               |
| Design and theme  | [specs/design.md](specs/design.md)               | The theme choice, the brand guide, the mockup, the sign-in screen, the top bar, fonts, color tokens, contrast and tone |
| Platform          | [specs/platform.md](specs/platform.md)           | Supported currency, browser and layouts; sample data; stack and storage; settings; deployment; commands and tests      |
