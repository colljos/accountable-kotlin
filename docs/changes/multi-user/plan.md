# Plan: sign-in, search and a user menu

This plan builds `docs/changes/multi-user/intent.md` to match `docs/spec.md` and the area files it touches: `docs/specs/users.md`, `search.md`, `design.md`, `platform.md`, `dashboard.md` and `pipeline.md`.

## Files that change

The work is split into five parts. Each file belongs to exactly one part, so five agents could build them at the same time without editing the same file. Where one part needs another's work, it relies on the shared contracts below and doesn't edit the other part's files. Only Part 3 edits `docs/STATUS.md`; the other parts report what they finished to whoever runs the phase.

### Shared contracts

Agree these before any part starts. A change to one of them is agreed by every part it affects.

- **Signing requests:** the browser sends `Authorization: Bearer <access token>` and `X-Time-Zone: <IANA name>`, such as `America/New_York`, on every `/api` request. A request without a valid token gets `401` with the usual JSON error body. If a route needs the time zone and the header is missing or unknown, the request gets `400`.
- **Client settings:** `GET /config.json` needs no sign-in and returns `{ "authUrl": "...", "publishableKey": "..." }`. With Supabase, `authUrl` is `SUPABASE_URL` followed by `/auth/v1`. In local test mode it is `/auth/v1`, which the frontend resolves against the page's own address.
- **Who added a record:** organization, contact, deal and activity responses gain `addedBy`, the display name to show. Records from the sample data have `"Sample data"`. Timeline entries for activities, recent-activity entries for activities, and follow-ups carry the same field. Stage-change entries don't have it. Nothing sends or accepts who last changed a record.
- **Search:** `GET /api/search?q=<text>` returns `{ "organizations": [{ "id", "name" }], "contacts": [{ "id", "name", "organizationName" }], "deals": [{ "id", "name", "organizationName" }] }`, with at most five of each, sorted by name. `organizationName` is `null` when the record has no organization.
- **Frontend auth module** (`frontend/src/auth/`, Part 2):
  - `useAuth()` returns `{ status: 'loading' | 'signedOut' | 'signedIn', person: { name, email } | null, signIn(email, password), signOut() }`. `name` is the display name, or the email when no name is set.
  - `apiRequest(method, path, body?)` in `frontend/src/api/client.ts` adds both headers.
  - `renderWithProviders(ui, { person })` in `frontend/src/test/support.tsx` renders signed in as a fake person.
- **The made-up test user:** email `test.user@example.com`, display name `Test User`, password `accountable-test`. It exists only in local test mode, and `docs/STATUS.md` gives it.

### Part 1: Backend database, sign-in and who added (phase 1)

Changed:

- `backend/build.gradle.kts`:
  - Adds the PostgreSQL driver, Flyway with its PostgreSQL module, and Spring Boot's OAuth2 resource server starter. Check the starter's name for Spring Boot 4.
  - The `seed` task runs with the `local` profile.
  - `bootJar` copies the built frontend into `static/` when it is given `-PfrontendDist=<folder>`.
- `backend/src/main/resources/application.properties`:
  - The datasource is built from `DATABASE_URL`, with a small connection pool of 5.
  - Flyway is on, `spring.jpa.hibernate.ddl-auto=validate`, and the tables live in the `accountable` schema.
  - The token check takes its key list and issuer from `SUPABASE_URL`.
  - `server.port=${PORT:8080}`.
- Domain (`domain/model/`):
  - `Organization.kt`, `Contact.kt`, `Deal.kt` and `Activity.kt` gain an `authorship` field: who added the record and who last changed it, where an empty "added by" means sample data. The field has no default, so the compiler finds every place that creates a record.
  - `TimelineEntry.kt`: activity entries carry who added them.
- Inbound ports (`application/port/inbound/`):
  - `UseCases.kt`: every use-case method that writes, or that depends on today's date, takes a `Caller`.
  - `ReadModels.kt`: summaries, details, follow-ups and recent activity carry the added-by name.
- `application/port/outbound/Repositories.kt`: adds `PersonRepository`, which remembers a person and looks up names by id.
- Use cases (`application/usecase/`):
  - `LocalCalendar.kt`: `today(zone)` and `now(zone)` replace the single server time zone.
  - `OrganizationService.kt`, `ContactService.kt`, `DealService.kt`, `ActivityService.kt`, `PipelineService.kt`, `DashboardService.kt` and `DealSummaries.kt` record who added and who changed a record, and use the caller's time zone for today, overdue deals and stage-change times. A pipeline move marks only the moved deal as changed.
  - `SampleData.kt` and `SampleDataService.kt`: sample records have no "added by", and sample data is seeded in UTC.
- `config/UseCaseConfiguration.kt`: new wiring.
- HTTP adapter (`adapter/inbound/http/`):
  - `RecordControllers.kt` and `WorkflowControllers.kt` take the `Caller`.
  - `Dtos.kt` adds `addedBy`.
  - `ApiErrors.kt` adds the 401 and 400 bodies.
- `adapter/inbound/cli/SampleDataRunner.kt`: the `reset` and `reset-and-exit` modes refuse to run outside the `local` profile, so `npm run seed` can never reset Supabase.
- Persistence (`adapter/outbound/persistence/`):
  - `Entities.kt`: a people table, the authorship columns, and the `accountable` schema.
  - `JpaAdapters.kt` and `JpaRepositories.kt`: matching changes.

New:

- `backend/src/main/resources/application-local.properties`: local test mode.
  - An H2 file at `./data/local-test` in PostgreSQL mode, so the old `./data/accountable` file is left alone.
  - The stand-in sign-in, and no Supabase settings read at all.
- `backend/src/main/resources/db/migration/V1__create_schema.sql`: today's schema, written by hand to match what Hibernate creates now.
- `backend/src/main/resources/db/migration/V2__add_people_and_authorship.sql`: a `people` table (Supabase user id, display name, email), and `added_by` and `changed_by` columns with foreign keys on organizations, contacts, deals and activities.
- `domain/model/Person.kt`:
  - `PersonId` and `Person`, with the name rule: the display name, or the email when the name is blank.
  - `Authorship`.
- `application/port/inbound/Caller.kt`: `Caller(person, timeZone)`.
- `application/usecase/PersonService.kt`: remembers a person's latest name and email. It writes only when they changed since it last saw them.
- New files in `config/`:
  - `SecurityConfiguration.kt`: every `/api` route needs a valid token, and requests are stateless with no sessions. The pages, their files and `/config.json` are public.
  - `SupabaseSettings.kt`: reads and checks the three settings, and names any that are missing.
  - `DatabaseUrl.kt`: turns Supabase's `postgresql://user:password@host:port/db` into a JDBC URL with a user and password. It decodes URL-encoded passwords and requires SSL.
  - `TokenValidation.kt`: checks the issuer `SUPABASE_URL/auth/v1`, the audience `authenticated`, ES256 signatures, the expiry and the subject.
  - `LocalAuthConfiguration.kt`: `@Profile("local")`. It makes a signing key at startup, builds the token check on it, and refuses to start unless the datasource is H2.
- New files in `adapter/inbound/http/`:
  - `CallerArgumentResolver.kt`: builds the `Caller` from the checked token and `X-Time-Zone`, never from the request body or parameters.
  - `RememberPersonFilter.kt`: runs after sign-in is checked and calls `PersonService`.
  - `ClientConfigController.kt`: serves `/config.json`.
  - `SinglePageController.kt`: sends page addresses such as `/deals/5` to `index.html`.
- `adapter/inbound/auth/LocalAuthController.kt`: `@Profile("local")`, a stand-in for the parts of Supabase Auth that `@supabase/auth-js` calls. These are `POST /auth/v1/token` with `grant_type=password` or `refresh_token`, `POST /auth/v1/logout` and `GET /auth/v1/user`, for the test user only.

Tests:

- Changed:
  - `backend/src/test/resources/application.properties`: the `local` profile, in-memory H2 in PostgreSQL mode, and Flyway.
  - `ApiTestSupport.kt`: signs every request as the test user and sends `X-Time-Zone`.
  - `RecordApiIntegrationTest.kt`, `WorkflowApiIntegrationTest.kt`, `DatabaseFilePersistenceTest.kt`, `Fakes.kt`, `RecordUseCasesTest.kt`, `WorkflowUseCasesTest.kt`, `ActivityAndTimelineTest.kt` and `DealTest.kt`.
- New: `PersonTest.kt`, `DatabaseUrlTest.kt`, `SupabaseSettingsTest.kt`, `TokenValidationTest.kt`, `SecurityIntegrationTest.kt`, `LocalAuthIntegrationTest.kt`, `MigrationTest.kt` and `LocalProfileGuardTest.kt`.

### Part 2: Frontend sign-in and who added (phase 1)

Changed:

- `frontend/package.json` and the root `package-lock.json` add `@supabase/auth-js`.
- `frontend/vite.config.ts` sends `/auth/v1` and `/config.json` to the backend, as it does `/api`.
- `frontend/src/App.tsx` and `App.test.tsx`: the auth provider wraps the routes. Signed out, every route shows the sign-in screen and the address stays the same, so the asked-for page opens after sign-in.
- `frontend/src/api/client.ts` and `client.test.ts`:
  - Adds the token and the time zone to every request.
  - A 401 response signs the person out, which shows the sign-in screen.
  - Exports `apiRequest`.
- `frontend/src/api/types.ts` adds `addedBy`.
- Pages that show who added a record:
  - `OrganizationDetailPage.tsx`, `ContactDetailPage.tsx` and `DealDetailPage.tsx`, with their tests: "Added by" on the detail view.
  - `frontend/src/components/Timeline.tsx` and `ActivityPanel.tsx`, with their tests: who added each activity.
  - `frontend/src/pages/DashboardPage.tsx` and its test: who added each activity in recent activity and follow-ups.
- `frontend/src/pages/PipelinePage.tsx` and its test: "Saved locally" becomes "Saved".
- `frontend/src/test/support.tsx`, `fixtures.ts` and `setup.ts`: a fake signed-in person, and `addedBy` in the fixtures.

New:

- `frontend/src/auth/config.ts` loads `/config.json`.
- `frontend/src/auth/session.ts` wraps the `@supabase/auth-js` client.
- `frontend/src/auth/AuthProvider.tsx` holds `useAuth`. Each of the three has a test.
- `frontend/src/pages/SignInPage.tsx`, `SignInPage.css` and `SignInPage.test.tsx`: the sign-in screen and its messages, as `users.md` and `design.md` describe.
- `frontend/src/components/AddedBy.tsx` and `AddedBy.css`.
- `e2e/added-by.spec.ts`.

### Part 3: Commands, end-to-end set-up, deployment and docs (phase 1, docs at the end of each phase)

Changed:

- Root `package.json`:
  - `dev` runs `scripts/dev.mjs`.
  - `dev:local` runs `scripts/dev-local.mjs`.
  - `seed` resets only the local test-mode data.
  - `start:docker` runs `scripts/start-docker.mjs`.
  - Tests and checks work as they do now.
- `e2e/playwright.config.ts`:
  - The backend runs in local test mode on in-memory H2, with the data reset to the sample data.
  - A setup project signs in as the test user once and saves the browser state, so the existing specs run signed in without changes.
- `.gitignore` adds the saved sign-in state, `e2e/.auth/`.
- Docs:
  - `docs/STATUS.md`: commands, the test user, how to run the built image, backup and restore of the Supabase database with `pg_dump` and `psql`, and what is done after each phase.
  - `docs/TECH_STACK.md`: Postgres on Supabase, Flyway, Supabase Auth and Render.
  - `AGENTS.md`: commands.
  - `.claude/agents/ui-check.md`: the app runs with `npm run dev:local`, and ui-check signs in as the test user.

New:

- `scripts/dev.mjs`: loads `.env` with Node's `process.loadEnvFile`. If any of the three settings is missing, it stops with a message that names them. Otherwise it starts the backend and the frontend with the settings.
- `scripts/dev-local.mjs`: starts both in local test mode. It never reads `.env`.
- `scripts/start-docker.mjs`: builds the Docker image and runs it with `--env-file .env` on port 8080, the way Render runs it.
- `Dockerfile`: three stages.
  - Node 24 builds the frontend.
  - JDK 25 builds the jar with the frontend inside.
  - A JRE 25 runs it with `-XX:MaxRAMPercentage=75` for the free plan's 512 MB.
- `.dockerignore`: leaves out `.env`, `node_modules`, the build folders and `backend/data`.
- `render.yaml`:
  - One free Docker web service, deployed from `main` when checks pass.
  - The three settings are listed with `sync: false`, so their values are entered in Render, and the health check is `/`.
- `.env.example`: the three names with placeholder values.
- `e2e/auth.setup.ts`: the sign-in setup.
- `e2e/sign-in.spec.ts`.

### Part 4: Search (phase 2)

Only new files. The search route is protected by Part 1's security set-up without any change to it.

Backend:

- `application/port/inbound/SearchUseCases.kt`: the use case and its results.
- `application/port/outbound/RecordSearch.kt`: the port.
- `application/usecase/SearchService.kt`: trims the text, returns nothing for blank text without asking the database, refuses text over 100 characters, and takes up to five of each type.
- `adapter/outbound/persistence/SearchJpaAdapter.kt`: has its own Spring Data repository interfaces over Part 1's entities.
  - It uses a contains-and-ignore-case match, which escapes `%` and `_`.
  - It sorts by lower-case name, then id, so H2 and Postgres give the same order.
- `adapter/inbound/http/SearchController.kt` and its response types.
- `config/SearchConfiguration.kt`.
- Tests: `SearchServiceTest.kt` and `SearchApiIntegrationTest.kt`.

Frontend:

- `frontend/src/api/search.ts` and `search.test.ts`.
- `frontend/src/components/SearchBox.tsx`, `SearchBox.css` and `SearchBox.test.tsx`: a combobox with grouped results, the three messages, keyboard use, and opening a result.
- `e2e/search.spec.ts`.

### Part 5: Top bar, user menu and theme (phases 2 and 3)

Changed:

- `frontend/src/components/Layout.tsx` and `Layout.test.tsx`:
  - Phase 2: the top bar follows `design.md`. The name and navigation are on the left, and `SearchBox` is on the right. "Saved locally" goes.
  - Phase 3: `UserMenu` replaces the Dark mode button.
- `frontend/src/styles.css`: top bar layout, and removes the old toggle and "Saved locally" styles.
- `frontend/src/main.tsx` applies the stored theme before the first render, so the sign-in screen uses it too.
- `e2e/dark-mode.spec.ts` chooses Dark through the menu.

New:

- `frontend/src/lib/theme.ts` and `theme.test.ts`:
  - Light, Dark and System are kept in browser storage, with Light as the default.
  - System follows `prefers-color-scheme`, and changes when the device's setting changes.
  - A value saved by the old toggle carries over.
- `frontend/src/lib/initials.ts` and `initials.test.ts`.
- `frontend/src/components/UserMenu.tsx`, `UserMenu.css` and `UserMenu.test.tsx`.
- `e2e/user-menu.spec.ts`.

### New dependencies

- **Flyway, with its PostgreSQL module:** the intent requires migrations in place of Hibernate's schema updates. The same SQL then builds H2 for the tests and Postgres on Supabase.
- **PostgreSQL JDBC driver:** the data now lives in Postgres.
- **Spring Boot's OAuth2 resource server starter:** checks ES256 tokens against Supabase's public key list, and caches and refreshes that list. Writing the signature and key-list handling by hand would be custom security code. The starter also brings Nimbus, which the local stand-in uses to sign its tokens, so the stand-in needs nothing more.
- **`@supabase/auth-js`:** the sign-in part of `supabase-js` on its own. It keeps the session, refreshes tokens before they expire and signs out. The rest of `supabase-js` isn't needed, because the browser never talks to the database.

Nothing else is added. Reading `.env` uses Node's built-in `process.loadEnvFile`.

## Order of work

### Phase 1: sign-in and the database

Parts 1, 2 and 3 start together once the contracts are agreed.

1. **Part 1, schema first.** Write `V1__create_schema.sql` to match today's tables, and switch on Flyway with `ddl-auto=validate` and H2 in PostgreSQL mode. The existing tests pass unchanged before anything else moves.
2. **Part 1, settings and local test mode.**
   - Add `DatabaseUrl`, `SupabaseSettings`, `application-local.properties` and the guards: local mode refuses a non-H2 database, and the reset modes refuse to run outside local mode.
   - Point the test resources at the local profile.
3. **Part 1, sign-in.**
   - Add the security configuration and the token checks, and the local stand-in and its key.
   - Make `ApiTestSupport` sign every request as the test user.
   - Every `/api` route now refuses requests without a token.
4. **Part 1, the caller and time zones.**
   - Add `Caller`, its resolver and `LocalCalendar(zone)` through every use case, controller and fake.
   - The tests send `X-Time-Zone`.
5. **Part 1, people and who added.**
   - Add `V2__add_people_and_authorship.sql`, `Person`, `PersonService` and the filter that remembers people.
   - Add authorship on the four record types, and `addedBy` in the read models and responses.
6. **Part 1, serving the frontend.** Add `/config.json`, the single-page fallback, and the frontend copied into the jar.
7. **Part 2**, alongside steps 1 to 6:
   - The auth module and the sign-in screen.
   - The guard in `App.tsx`.
   - The API client headers and the 401 handling.
   - `AddedBy` on the detail views, timelines, recent activity and follow-ups.
   - "Saved" on the pipeline.
   - Then `e2e/added-by.spec.ts`.
8. **Part 3**, alongside steps 1 to 6:
   - The scripts and the root commands.
   - Playwright in local test mode with the sign-in setup.
   - `e2e/sign-in.spec.ts`.
   - `Dockerfile`, `.dockerignore`, `render.yaml` and `.env.example`.
9. **Check the phase.**
   - `npm run check` passes.
   - `npm run start:docker` runs the built image against Supabase: the student signs in with their real user, adds an organization, and sees their name on it.
   - The live database checks in Proof pass.
   - Part 3 updates `docs/STATUS.md`.
   - Commit.

### Phase 2: search

1. **Part 4, backend:** the port, the service, the search adapter, the controller and their tests.
2. **Part 4, frontend:** `api/search.ts`, then `SearchBox`, then `e2e/search.spec.ts`.
3. **Part 5:** reorders the top bar and puts `SearchBox` in it, once Part 4's component exists, and removes "Saved locally".
4. **Check the phase.**
   - `npm run check` passes.
   - Search through the built image against Supabase finds mixed-case names and treats `%` literally.
   - Part 3 updates `docs/STATUS.md`.
   - Commit.

### Phase 3: the user menu

1. **Part 5:** `theme.ts`, `initials.ts`, `UserMenu`, then `Layout.tsx`, which drops the Dark mode button and adds the menu, then `main.tsx`.
2. **Part 5:** `e2e/dark-mode.spec.ts` through the menu, and `e2e/user-menu.spec.ts`.
3. **Part 3:** `.claude/agents/ui-check.md`, `docs/STATUS.md`, `docs/TECH_STACK.md` and `AGENTS.md` describe the finished change.
4. **Check the phase, then the build.**
   - `npm run check` passes with the settings in `.env`.
   - The student moves `.env` aside and runs `npm run check` again.
   - CI passes on the pushed branch, with no secrets.
   - `npm run start:docker` works against Supabase: sign in, search, the menu, the theme and sign out.
   - The live database checks pass.
   - ui-check runs against `npm run dev:local` in light and dark mode.
   - Commit.

Render itself is set up at Deploy, after the merge into `main`. This plan proves the same image on this computer.

## Risks

- **Supabase's Data API could expose the tables.** The browser holds the publishable key, and Supabase serves tables in `public` through its REST API. The tables go in their own `accountable` schema, which that API doesn't serve. A live check confirms the publishable key can't reach them. As a backstop, V3 turns on row-level security with no policies for every table. It runs on Postgres only, from `db/postgresql/`, since H2 has none.
- **The SQL must run on both H2 and Postgres, but CI only has H2.** The migrations use types and syntax both share: `bigint generated by default as identity`, `varchar`, `timestamp`, `date`, `boolean` and `uuid`. H2 runs in PostgreSQL mode. The built image runs against Supabase at the end of every phase, before anything merges.
- **`DATABASE_URL` is not a JDBC URL.** Supabase gives `postgresql://user:password@host:5432/postgres`, from the session pooler, which also works over IPv4 from Render. `DatabaseUrl` converts it, decodes the password and requires SSL. The pool stays at 5, below the pooler's limit.
- **Test mode must never reach the deployed app.**
  - The stand-in sign-in and its key exist only under the `local` profile, and `render.yaml` never sets that profile.
  - Local mode refuses to start against anything but H2.
  - The reset modes refuse to run outside it.
  - Tests cover each guard.
- **The tests must never read `.env` or reach Supabase.** Only `scripts/dev.mjs` and `start-docker.mjs` read `.env`. Local mode sets its own database and never reads `DATABASE_URL` or `SUPABASE_URL`. `npm run check` is run with and without `.env` in phase 3.
- **The stand-in must answer the way Supabase Auth does.** If `@supabase/auth-js` expects a field the stand-in lacks, the end-to-end tests fail, so they catch it. The real Supabase sign-in is proved by hand through the built image in every phase. If the stand-in proves brittle, the fallback is an auth port in the frontend with a Supabase adapter and a local one. That fallback would leave the Supabase path without automated tests.
- **The time zone change touches every use case.** Steps 4 and 5 change the signatures of every service, controller and fake. They stay in one part, Part 1, done in that order, with the tests green after each step. The dashboard tests pin a clock near midnight UTC to prove the caller's zone is used.
- **The display name's key in Supabase's user metadata.** The plan reads `display_name`. Before step 5, the student checks which key their user has in Supabase's dashboard. Alternatively, a read-only query through the MCP server can list the key names without their values.
- **Case and order can differ between H2 and Postgres.** Matching upper-cases both sides, and sorting uses the lower-case name, then the id. These agree for ordinary Latin letters. Letters such as `ß` may not match the same way, which is acceptable for names in a small CRM. The live check searches Supabase.
- **Render's free plan.** It has 512 MB of memory, sleeps after a quiet spell and takes about a minute to wake, and builds the Docker image from scratch. The JVM's memory setting and the small pool keep the app inside the limit. Flyway runs at every start, which is fast once the migrations are applied.
- **The unit tests must stay fast.** Every Spring test shares one context: the same profile and properties, with no `@MockitoBean` and no `@DirtiesContext`, so the context loads once. After each phase, the slowest backend tests are read from `backend/build/test-results` and the slowest frontend tests from Vitest's output. None may reach a second.
- **The token is kept in browser storage, as `@supabase/auth-js` does by default.** The app never renders record text as HTML, which keeps the risk of a script stealing the token low. Signing out clears the token.
- **Parallel parts.** Parts 1 and 2 depend on each other through the contracts above. Part 5 needs Part 4's `SearchBox` in phase 2. If a contract has to change, the parts it affects agree before either edits.

## Proof

### Phase 1: backend unit tests

- **Names:**
  - A person's name is their display name, or their email when the name is blank.
  - "Sample data" shows for records with no "added by".
- **Who added a record:**
  - Creating an organization, contact, deal or activity records the caller as who added it and who changed it.
  - Updating changes only who last changed it.
  - A pipeline move changes only the moved deal.
- **Time zones:**
  - With the clock at 2026-12-01 03:00 UTC, a follow-up due 2026-12-01 is due today for a UTC caller and upcoming for a `America/Los_Angeles` caller.
  - At the same moment, the headline "won this month" counts a deal closed on 2026-11-30 for the Los Angeles caller, whose month is still November, and not for the UTC caller.
  - Overdue deals and stage-change times follow the caller's zone.
- **`PersonService`** writes only when a name or email changes.
- **`DatabaseUrl`:**
  - It converts the session pooler's URI, including a password with `@`, `:` and `%` encoded in it.
  - It refuses a malformed value with a message that names `DATABASE_URL`.
- **`SupabaseSettings`** names every missing setting.
- **Token checks** refuse:
  - a wrong issuer or a wrong audience;
  - an expired token or one with no subject;
  - one signed with an unknown key, or with HS256 or `none`.

### Phase 1: backend integration tests

These run on in-memory H2 in PostgreSQL mode, with no network.

- **Migrations:** Flyway applies V1 and V2 to an empty database, and Hibernate's check of the schema passes.
- **Every route needs sign-in:**
  - Every `/api` route the app maps, listed from Spring's handler mappings so new routes are covered too, returns 401 without a token and 401 with a badly signed token.
  - A good token gets through.
  - The pages, `/config.json` and a page address such as `/deals/5` load without a token.
- **The person comes from the token:** a request body that names someone else as who added a record is ignored, and the record shows the token's person.
- **Responses:**
  - New records show `addedBy` `"Test User"`, and sample records show `"Sample data"`.
  - After the test user's name changes in a new token, their records show the new name.
  - A missing or unknown `X-Time-Zone` gets 400 on a route that needs it.
- **Local stand-in:**
  - It signs the test user in and refreshes the session.
  - A wrong password gets Supabase's error shape.
  - It refuses to start with a Postgres URL, and it doesn't exist outside the `local` profile.
- **Seeding:** the reset modes refuse to run outside the `local` profile.
- **A local H2 file** keeps changes across restarts with Flyway, in the updated `DatabaseFilePersistenceTest`.

### Phase 1: frontend unit tests

- **Signed out:**
  - The sign-in screen shows at `/`, `/deals/1` and `/pipeline`.
  - Signing in shows the page that was asked for.
- **Sign-in screen:**
  - A wrong email or password shows "Wrong email or password."
  - A network failure shows the "can't reach Supabase" message.
- **API client:**
  - It sends the bearer token and `X-Time-Zone`.
  - A 401 response shows the sign-in screen.
- **The auth module** reads `/config.json` and gives the display name, or the email when the name is blank.
- **Who added:** "Added by" shows on organization, contact and deal detail views, on activities in timelines, recent activity and follow-ups, and as "Sample data" for sample records.
- **Pipeline:** the board shows "Saved", never "Saved locally".

### Phase 1: end-to-end tests

These run in Chrome, in local test mode.

- **`auth.setup.ts`** signs in through the screen as the test user.
- **`sign-in.spec.ts`:**
  - Signed out, `/`, `/deals/1` and `/pipeline` show the sign-in screen, and `/api/dashboard` returns 401.
  - A wrong password shows the message.
  - Signing in opens the page that was asked for.
  - A reload keeps the person signed in.
- **`added-by.spec.ts`:**
  - A new organization and a new activity show "Test User".
  - A sample deal shows "Sample data".
- **The existing specs** pass signed in: `accountable.spec.ts`, and `dark-mode.spec.ts` until phase 3.

### Phase 2: search

- **Backend unit tests** (`SearchServiceTest`):
  - Spaces at the start and end are trimmed.
  - Blank text returns nothing without asking the database.
  - Text over 100 characters is refused.
  - At most five results of each type come back.
- **Backend integration tests** (`SearchApiIntegrationTest`):
  - `aCmE` finds a name containing "Acme" among organizations, contacts and deals, also in the middle of a name.
  - `%` finds only "100% Growth", and `_` finds only "a_b".
  - Results are A to Z, ignoring case.
  - Contacts and deals carry their organization's name.
  - The search refuses requests without a token.
- **Frontend unit tests** (`SearchBox`):
  - Typing shows grouped results, with "Searching…" while they load.
  - The no-match message includes the text typed, and a failure shows "Search isn't available. Try again."
  - Arrow keys and Enter open a result, and Escape closes the results.
  - Choosing a result opens its detail view and clears the box.
  - Blank text sends no request.
- **End-to-end** (`search.spec.ts`): part of a name in different case finds an organization, a contact and a deal, and each result opens its detail view.
- **Layout** (`Layout.test.tsx`): the top bar has the name, the navigation and the search box in order, with no "Saved locally".

### Phase 3: the user menu

- **Frontend unit tests:**
  - Initials:
    - `Sam Lee` gives `SL`, `Sam` gives `S`, `sam lee` gives `SL`, and `Ana de la Cruz` gives `AC`.
    - Extra spaces are ignored.
    - With no name, `sam@example.com` gives `S`.
  - Theme:
    - Light is the default.
    - Dark and System are saved and read back.
    - The old toggle's saved value carries over.
    - System follows `prefers-color-scheme` and changes when it changes.
  - User menu:
    - It shows the name, email and the theme choice.
    - Sign out calls `signOut`.
    - It opens from the keyboard, Escape closes it and focus returns to the initials button, and a click outside closes it.
  - Layout: the initials button shows, and the Dark mode button is gone.
- **End-to-end** (`user-menu.spec.ts`):
  - The top bar shows `TU`, and the menu shows Test User and the email.
  - Dark stays after a reload, and still applies on the sign-in screen after signing out.
  - System follows the emulated device setting from dark to light without a reload.
  - Sign out shows the sign-in screen, and the API then refuses.
- **End-to-end** (`dark-mode.spec.ts`): choosing Dark through the menu covers the dashboard, the pipeline and the dialogs.

### Before merging

- **The success criteria:**
  - `npm run check` passes with `.env` and without it, and CI passes with no secrets: criterion 1.
  - `npm run start:docker` against Supabase covers criteria 2 to 6: signed out, the pages refuse; signed in, records show who added them, search finds records, the theme is remembered, and the built app runs as Render runs it.
- **Test speed:** no backend or frontend unit test takes a second or more, from the test reports.
- **Live database**, checked read-only through the Supabase MCP server:
  - The `accountable` schema has the six tables, `people` and `flyway_schema_history` with V1, V2 and V3.
  - Row-level security is on for all eight tables, with no policies.
  - Records added during the manual check have `added_by` set.
  - The `anon` and `authenticated` roles have no use of the `accountable` schema.
  - Supabase's security advisors report nothing new.
- **ui-check** reports no broken or off-brand pages, in light and dark mode, signed in through `npm run dev:local`.
