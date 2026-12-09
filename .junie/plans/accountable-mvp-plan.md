---
sessionId: session-261209-170921-wzxk
---

# Plan

### Files that change

- Add `docs/plan.md` as the build guide; update `docs/STATUS.md` with the run, reset, and manual database backup/restore instructions as the MVP is delivered. Leave `README.md` unchanged, as required by `docs/TECH_STACK.md`.
- Add root `package.json`/lockfile scripts and npm workspace wiring; add `frontend/` with the React, TypeScript, Vite app, UI tests, local assets/fonts, and API client.
- Add `backend/` with Gradle Kotlin DSL configuration, Spring Boot application configuration, domain/application/adapter packages, JPA persistence, sample-data/reset support, and Kotlin unit/integration tests. Backend structure follows `docs/KOTLIN_GUIDELINES.md`: framework-free domain, application use cases and ports, Spring MVC and JPA adapters.
- Add `e2e/` Playwright Test coverage and its configuration, using installed Google Chrome and an isolated test database. Add a platform-neutral root `npm run seed` entry point and any small launcher/task needed to reset sample data.

### Order of work

1. **Foundation and runnable skeleton.** Wire the root npm commands and workspace, React/Vite and Kotlin/Spring Boot builds, local frontend-to-API development connection, H2 file configuration, and isolated test configuration. Confirm `npm run dev`, `npm test`, and `npm run seed` have defined cross-platform behavior before feature work.
2. **Backend CRM records and persistence.** Implement organization, contact, and deal domain models and use cases; expose REST DTOs/controllers through inbound adapters and persist through repository ports/JPA adapters. Enforce relationship handling, confirmation-compatible deletion outcomes, contact-delete blocking when it is a deal's main contact, and stage default probabilities. Seed realistic records and test CRUD, persistence, and relationship rules.
3. **Backend activity, pipeline, and dashboard behavior.** Add activity CRUD and timeline queries, stage-change history, persisted pipeline ordering, and dashboard read models/calculations. Keep date calculations testable with an injected clock and use the local date rules in `docs/spec.md`. Add focused use-case and H2-backed API tests.
4. **Frontend records, detail views, and activities.** Build shared navigation and loading/empty/error states, then searchable/sortable organization, contact, and deal tables with create/edit/delete flows, contact status filtering, record details, relationships, and newest-first activity timelines. Connect screens to the REST API and cover forms, filters, sorting, and errors with Vitest.
5. **Northstar dashboard and pipeline; full acceptance.** Implement the six-stage draggable/reorderable board and dashboard in the selected Northstar direction, including charts, totals, overdue indicators, follow-ups, recent activity, and refreshes after mutations. Bundle licensed fonts locally, check contrast and currency formatting, complete Chrome E2E flows, and document startup, reset, and manual database backup/restore in `docs/STATUS.md`.

### Risks

- Frontend/backend contract drift can break multiple screens; settle shared DTOs, error handling, and date/value formats as the foundation is wired, and exercise the real API in integration and E2E tests.
- H2 file locations, reset behavior, and test isolation can cause accidental loss or leakage of user data; keep seed/reset explicit, use separate test databases, and verify normal startup preserves data across restarts.
- Cascade semantics are easy to get wrong: organization deletion must clear links while preserving contacts/deals; contact deletion must be blocked if used as a deal's main contact and remove its activities once allowed; deal deletion removes its activities and stage history.
- Drag/drop ordering must persist across reloads without changing stage, while stage moves reset probability and create history. Test within-column reorder separately from stage changes and ensure Won/Lost never inflate open pipeline totals.
- Dashboard date boundaries and overdue status depend on local dates; use deterministic clock-based tests for month boundaries, due-today, overdue, and trailing-12-month figures.
- The app must work offline, but font files are currently external brand references; confirm font licensing and bundle them locally rather than loading them from Google Fonts at runtime.
- E2E needs installed Chrome and must start the app against an isolated database, while the supported production run must work on macOS, Linux, and Windows.

### Proof

- **Frontend unit tests (Vitest):** cover table search/sort, contact status filters, form validation and CRUD states, loading/empty/error rendering, relationship details, timeline order, currency/date formatting, and dashboard/pipeline rendering when API data changes.
- **Backend unit tests (Kotlin):** cover stage probabilities (including manual probability retained until a stage change), open-pipeline and weighted-revenue math, won revenue/date ranges, follow-up due states, stage-change history, pipeline ordering, and deletion rules. Use deterministic dates and fakes at application ports.
- **Backend integration tests (Kotlin/Spring):** use an isolated H2 database to verify REST CRUD, validation/error responses, JPA relationships and persistence, sample seeding/reset, organization link clearing, contact-delete blocking, activity/history cleanup, dashboard queries, and persisted pipeline ordering.
- **End-to-end tests (Playwright Test, installed Chrome, `e2e/`):** start the app themselves with an isolated database; exercise all five sections and their create/search/sort/edit/delete actions, contact filtering and relationships, deletion confirmations and effects, activities/follow-ups and automatic stage history, pipeline add/drag/reorder and reload persistence, probability updates, late-deal display, and dashboard figures after a win or new follow-up.
- **Acceptance proof:** `npm test` runs the full suite without requiring a separately running app or touching the user's database. Manually verify `npm run dev`, persistence after refresh/restart, `npm run seed`, documented backup/restore steps, every screen in Chrome, and a clean browser console; automated tests alone do not satisfy the acceptance criteria.

# Delivery Steps

###   Step 1: Establish the runnable application foundation
The repository can start the frontend and backend locally and has cross-platform test and sample-reset command entry points.

- Add root npm workspace/scripts and the frontend Vite/TypeScript and backend Gradle/Spring Boot build scaffolds.
- Configure local React-to-REST development wiring and H2 file storage separately from test databases.
- Set up Vitest, Kotlin tests, Playwright Test with installed Chrome, and root `npm run dev`, `npm test`, and `npm run seed` behavior.

###   Step 2: Implement backend CRM records and persistence
Organizations, contacts, and deals are persisted and exposed through tested JSON CRUD endpoints with their core relationship rules enforced.

- Add framework-free domain models, application use cases and ports, and Spring MVC/JPA adapters under `backend/src/main/kotlin/<base-package>/`.
- Implement CRUD, validation, relationship behavior, contact deletion blocking for main-contact deals, and stage-default probability rules.
- Add realistic initial sample data, explicit reset support, and Kotlin unit plus isolated H2/API integration tests.

###   Step 3: Implement backend activity, pipeline, and dashboard workflows
Activities, stage history, pipeline order, and dashboard summaries are available through tested backend use cases and API responses.

- Add activity create/edit/delete and timeline reads, including automatic stage-change entries and follow-up completion/due-state behavior.
- Persist board ordering and stage moves; calculate open and weighted pipeline totals, stage values, won revenue, and date-based dashboard metrics.
- Add deterministic clock-based unit tests and isolated H2 integration tests for persistence, calculations, and deletion effects.

###   Step 4: Build frontend CRM records and activity views
The user can manage organizations, contacts, deals, and their activity histories through the React UI.

- Build persistent navigation, shared loading/empty/error states, searchable/sortable tables, contact status filtering, and create/edit/delete forms.
- Add detail views for organization/contact/deal relationships and newest-first activity timelines with follow-up actions.
- Connect the UI to the backend API and add Vitest coverage for forms, filters, sorting, state handling, and API errors.

###   Step 5: Complete Northstar dashboard, pipeline, and browser acceptance
The complete MVP matches the selected Northstar direction and passes the defined Chrome end-to-end workflow.

- Build the six-stage board with add-to-stage, drag between stages, within-column reorder, persisted order, stage probability behavior, and overdue indicators.
- Build the dashboard charts, pipeline summaries, recent activity, and upcoming/overdue follow-ups; apply the brand guide and bundle licensed fonts locally.
- Add `e2e/` Playwright flows for CRUD, deletion effects, activity/follow-ups, pipeline persistence, dashboard calculations, refresh/restart persistence, and sample reset.
- Document startup, reset, and manual database backup/restore in `docs/STATUS.md`; verify the full `npm test` command and personally inspect every screen in Chrome.