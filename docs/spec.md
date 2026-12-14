# Accountable product specification

This is the summary of the specification. It describes the product as a whole and holds the rules that apply across it. The detail for each product area is in its own file in `docs/specs/`, listed in the [index](#index). This summary and the area files together are the specification. Each rule is written in one place: here if it applies across the product, otherwise in its area file.

## Problem and product

Small businesses often track customers and sales in spreadsheets, inboxes, and people's heads. This makes it hard to see which organizations they work with, who their contacts are, what is in the sales pipeline, what last happened with a customer, and what needs to happen next.

Accountable is a local, single-user sales CRM for a salesperson at a small B2B business. It brings organizations, contacts, deals, activity, and next steps into one place. This specification describes the product as it exists today; individual change intents and plans define work on the product but do not override this specification.

## Across the product

The desktop application has persistent navigation for Dashboard, Organizations, Contacts, Deals, and Pipeline. Each section provides useful loading, empty, and error states, and a way to open record details.

All records and changes persist in the local database across browser refreshes and app restarts. Deletions require confirmation and explain their effects.

Accountable currently does not include sign-in, multi-user access, a phone layout, automatic device-theme detection, AI, integrations, reports beyond the dashboard, tags, custom fields, editable stages, or import/export. These boundaries describe the product today, not future change proposals.

## Index

| Area             | File                                             | What it covers                                                                                          |
| ---------------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------- |
| Dashboard        | [specs/dashboard.md](specs/dashboard.md)         | The dashboard's figures, charts, follow-ups and recent activity, and how each is calculated             |
| Organizations    | [specs/organizations.md](specs/organizations.md) | The Organizations section and the organization record, including what deleting one does                 |
| Contacts         | [specs/contacts.md](specs/contacts.md)           | The Contacts section and the contact record, including statuses and when a contact can be deleted       |
| Deals            | [specs/deals.md](specs/deals.md)                 | The Deals section and the deal record: stages, default probabilities, stage changes and deleting a deal |
| Pipeline         | [specs/pipeline.md](specs/pipeline.md)           | The pipeline board, its totals, and adding, moving and reordering deals on it                           |
| Activities       | [specs/activities.md](specs/activities.md)       | Notes, calls and emails, their timelines, and follow-ups                                                |
| Design and theme | [specs/design.md](specs/design.md)               | The light/dark toggle, the brand guide, the mockup, fonts, color tokens, contrast and tone              |
| Platform         | [specs/platform.md](specs/platform.md)           | Supported currency, browser, systems and layouts; sample data; stack and storage; commands and tests    |
