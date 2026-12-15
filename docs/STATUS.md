The MVP implementation is in place against the Kotlin/Spring Boot plan, using Mockup 2, Northstar, as the dashboard and pipeline direction. Organizations, contacts, deals, activities, the dashboard, and the six-stage pipeline are implemented; since the multi-user change they are stored in Postgres on Supabase. The full automated suite passes; the visual comparison to Northstar is complete, with Chrome screenshots at `docs/mockups/02-northstar-live-dashboard.png` and `docs/mockups/02-northstar-live-pipeline.png`. The final product-owner walkthrough and a manual backup/restore rehearsal remain part of acceptance.

Backend Ktlint disables `standard:argument-list-wrapping`, `standard:binary-expression-wrapping`, `standard:blank-line-before-declaration`, `standard:blank-line-between-when-conditions`, `standard:chain-method-continuation`, `standard:class-signature`, `standard:function-literal`, `standard:function-signature`, `standard:multiline-expression-wrapping`, `standard:parameter-list-wrapping`, `standard:property-wrapping`, `standard:when-entry-bracing`, and `standard:wrapping` to preserve the existing Kotlin formatting; rule-generated constructor wrapping, braces, blank lines, and other wrapping have been rolled back in affected backend sources.

Backend Detekt allows up to three return statements in a method through the `style.ReturnCount.max` setting.

Backend Detekt excludes test sources from the `LongMethod` rule while keeping the rule active for production code.

Backend Detekt excludes test sources from `MaxLineLength`; production violations are fixed without disabling the rule.

Backend coverage is measured with JaCoCo 0.8.16, Gradle's built-in plugin; 0.8.14 is the first release that reads Java 25 class files. `./gradlew check` and `npm run test:backend` fail when lines, branches or methods fall below 80%, as the frontend's do. The API's request and response bodies and the JPA entities are left out of the count: they only hold data, and their generated getters and setters, which serialization and Hibernate bypass, would otherwise count as untested methods. Every backend test run ends with a line giving the tests run, passed, failed and skipped, and the coverage of each kind, and says when Gradle didn't re-run the tests because nothing had changed. The HTML report is in `backend/build/reports/jacoco/test/html/`.

### Multi-user change (`docs/changes/multi-user/`)

Phase 1 of 3, sign-in and who added, is built and passes `npm run check`:

- People sign in with Supabase Auth. Signed out, every page shows the sign-in screen and keeps its address, so the page asked for opens after sign-in. The backend refuses every `/api` request without a valid Supabase token, and takes the person and their time zone (`X-Time-Zone`) from the request, never from its body.
- The data lives in Postgres on Supabase, in the `accountable` schema, built by the Flyway migrations `V1__create_schema.sql` and `V2__add_people_and_authorship.sql`.
- Organizations, contacts, deals and activities record who added them and who last changed them. The detail views, timelines, follow-ups and recent activity show "Added by", with Sample data for the sample records.
- Local test mode runs the app on H2 with a made-up test user, for the end-to-end tests and ui-check. It never contacts Supabase.
- The Docker image and `render.yaml` are ready for Render's free plan.

Phase 1 was checked by hand: the built image ran against Supabase with `npm run start:docker`, a real user signed in and added an organization, and it showed their name. A read-only check of the live database found the `accountable` schema with its six tables, `people` and Flyway's V1 and V2; `added_by` and `changed_by` set to that person on the new organization; and no `anon` or `authenticated` access to the schema, which Supabase's Data API doesn't serve. Supabase's security advisors report nothing new; the one warning, leaked password protection being off, is a setting of the Supabase project. The Supabase user's metadata has no `display_name` yet, so the app shows that person by their email until one is set in Supabase's dashboard.

Phase 2 of 3, search, is built:

- The top bar has the Accountable name and the navigation on the left, then the search box on the right. The "Saved" note is gone from the top bar; the pipeline board says "Saved" after a move.
- `GET /api/search?q=` finds organizations, contacts and deals whose name contains the text, in any case: up to five of each, A to Z, ignoring case. Spaces around the text are ignored, blank text finds nothing without asking the database, and text over 100 characters is refused. `%`, `_` and `\` match themselves.
- The search box shows results as you type, grouped by type, with the organization beside each contact and deal. The arrow keys move through them, Enter or a click opens one and clears the box, and Escape or a click elsewhere closes them.

Phase 2 was checked by hand through the built image against Supabase: a name typed in a different case is found, and `%` matches only itself on Postgres.

Phase 3 of 3, the user menu and theme choice, is built and passes `npm run check`:

- The top bar ends with a round button showing the signed-in person's initials, from their display name or, without one, their email. It opens a menu with their name and email, the theme choice and Sign out. It works with the mouse and the keyboard; Escape closes it and puts the focus back on the button, and a click or the focus going elsewhere closes it.
- The theme is Light, Dark or System, and Light is the default. System follows the device's setting and changes with it without a reload. The choice is kept in browser storage under the same key the old Dark mode button used, so a saved choice carries over, and it applies before the first render, so the sign-in screen uses it too. The Dark mode button is gone.

Row-level security is on for every table, from the Flyway migration `V3__enable_row_level_security.sql`, after Supabase's MCP server flagged it as off on all eight:

- It has no policies. The app connects as the tables' owner, which row-level security doesn't restrict, and Supabase's `anon` and `authenticated` roles already had no access to the schema, so it is a backstop.
- V3 is in `db/postgresql/`, which only Postgres runs: H2 has no row-level security. `MigrationFilesTest` checks that every table, Flyway's history table included, has it, and that no two migrations share a version.
- Flyway takes a session lock on Postgres (`spring.flyway.postgresql.transactional-lock=false`). With its default transactional lock, V3 waited forever on Flyway's own history table.
- Checked on a local Postgres 17.12 in Docker, the version Supabase runs. With the default lock, V3 hung and rolled back cleanly. With the session lock, V3 applied on top of V1, V2 and the sample data, all three applied to an empty database, and a restart found the schema up to date. The owner still reads and writes; a role given the schema and every table saw no rows, and its insert was refused.
- V3 was applied to Supabase when the built image started against it with `npm run start:docker`.

Phase 3 was checked by hand. `npm run check` passed with `.env` moved aside, and CI passed on the pushed branch. The built image ran against Supabase with `npm run start:docker` and applied V3. Signing in worked, which confirms the Supabase project signs its tokens with ES256, the only algorithm the backend accepts; search, the user menu, the theme choice and signing out worked too. A read-only check of the live database found row-level security on all eight tables, and ui-check passed against `npm run dev:local` in light and dark mode.

Dark mode is implemented with centralized light and dark tokens, chosen in the user menu since the multi-user change, with unit and browser coverage for the choice, routed pages, dialogs, and reload persistence. Dashboard and pipeline screenshots in both themes, taken before the multi-user change, are saved under `docs/changes/dark-mode/`. `e2e/dark-mode.spec.ts` takes fresh ones on every end-to-end run and saves them under `test-results/`, which git ignores; `npm run check` passes.

The deployment improvement guide now requires classifying each finding as fixed, open, or unverified against the final tree, checking relevant test coverage, and verifying exact deliverable paths and stale draft or runner metadata. The deal form still lists contacts across organizations, confirming that bug remains open. The pipeline E2E test moves a deal into a populated column but does not assert that all cards remain separately visible, so the reported overlap remains unverified.

### Documentation

`docs/spec.md` is the authoritative summary of the current product: the rules that apply across it and an index of one file per product area in `docs/specs/` (dashboard, organizations, contacts, deals, pipeline, activities, sign-in and users, search, design and theme, platform). The summary and the area files together are the specification; a change reads the summary and the area files it touches, and updates the ones it affects. The MVP-specific intent and plan are kept in `docs/changes/mvp/`; change-specific intent and plans belong in their own `docs/changes/<branch name>/` folders. `docs/STANDARDS.md` defines coding standards and is referenced by the contributor and review guidance.

### Run and test

- Prerequisites: Node.js 24 or later and JDK 25. Install dependencies with `npm install`. `npm run start:docker` also needs Docker.
- **Settings:** copy `.env.example` to `.env` and put in the Supabase project's `DATABASE_URL` (the session pooler's connection string, with any `@`, `:`, `/` or `%` in the password percent-encoded), `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY`. `.env` is git-ignored. Only `npm run dev` and `npm run start:docker` read it.
- `npm run dev` runs the app against Supabase: open `http://localhost:5173/` and sign in with a Supabase user. People are added in Supabase's dashboard, under Authentication; a display name set in a user's metadata as `display_name` is shown on their records, otherwise their email is. Without the three settings, it stops and names the missing ones.
- `npm run dev:local` runs the app in local test mode, on a local H2 database at `backend/data/local-test.mv.db` with the sample data, and never contacts Supabase. Sign in as the made-up test user: email `test.user@example.com`, password `accountable-test`. This user exists only in local test mode.
- `npm run start:docker` builds the Docker image and runs it on `http://localhost:8080/` against Supabase, the way Render runs it, with the settings from `.env`.
- Run `npm test` to execute all frontend unit, backend unit/integration, and Chrome end-to-end suites. They run sequentially, and the command fails if any suite fails. The tests run in local test mode on in-memory databases, never contact Supabase, and pass with or without `.env`. The end-to-end tests sign in through the sign-in screen as the test user once, and save that browser state in the git-ignored `e2e/.auth/`.
- Run `npm run check` for Prettier, ESLint, TypeScript, frontend unit tests with at least 80% coverage, backend Ktlint/Detekt/JUnit with at least 80% JaCoCo coverage, Gitleaks, and Chrome end-to-end tests. `npm run check:quick` runs the same checks without E2E; `npm run format` fixes frontend formatting. Gitleaks must be installed and available on `PATH`; the local git-ignored `.env` and `e2e/.auth/` are allowlisted. `e2e/dark-mode.spec.ts` saves its screenshots under `test-results/`, so running the tests no longer changes the ones in `docs/changes/dark-mode/`.
- GitHub Actions runs `.github/workflows/ci.yml` on every branch push. It scans for secrets before setup, then runs `npm run check:quick` with Node.js 24 and Java 25, which includes the backend's `./gradlew check`. CI needs no secrets. It leaves out the Chrome end-to-end tests, so run `npm run check` locally before merging a change that affects application behavior.
- From `backend/`, run `./gradlew check` for Ktlint, Detekt, JUnit tests and JaCoCo coverage, or `./gradlew check-quick` for the static checks without tests. Gradle skips the tests when nothing has changed since they last passed, and the summary line says so; `./gradlew test --rerun` runs them anyway.
- `npm install` installs Lefthook's pre-commit hook; it formats staged Prettier-supported files and runs frontend lint/typecheck plus Gitleaks, without tests. Junie Stop and PreToolUse hooks are in `.junie/config.json`; launch with `JUNIE_STOP_HOOK_BLOCK_CAP=1 junie --config-location .junie/config.json` to load them and cap a task at one blocked submission.

### Deploy to Render

`render.yaml` describes one free Docker web service, deployed from `main` once its checks pass. Create it from the Blueprint in Render's dashboard, then enter `DATABASE_URL`, `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` there; they are never written in the file. The Flyway migrations run each time the app starts. The free plan sleeps after a quiet spell, and the first request then takes about a minute.

### Subagents

Claude Code has two project subagents in `.claude/agents/`, both on Sonnet. Claude Code loads new subagents when a session starts.

- `reviewer` reviews a branch's changes against `docs/REVIEW.md` and reports its findings by severity, changing nothing. A PreToolUse hook in its file, `scripts/reviewer-read-only.mjs`, blocks any Bash command that isn't read-only, such as a commit, a redirect to a file, or `find -exec`. It also blocks `$'...'` and `$"..."` quoting, which could hide a command from its parser. It fails closed: a tool call it can't read, an error in the hook, a missing script or a missing `node` all block the command.
- `ui-check` opens the running app (`npm run dev`) with the Playwright MCP server and screenshots each page in light and dark mode into the git-ignored `.playwright-mcp/`. It checks the pages against the brand skill and `docs/spec.md` and reports anything off-brand or broken. It has no edit tools and leaves the app's data as it was.

### Reset sample data

Run `npm run seed` to replace the local test-mode database's contents with the sample data. It never touches Supabase. The shared database on Supabase is filled with the sample data once, when it is new.

### Back up and restore

The shared data is in the `accountable` schema of the Supabase database. Back it up with `pg_dump`, at least as new as the project's Postgres version, which Supabase's dashboard shows under the project's infrastructure settings, using the `DATABASE_URL` from `.env`:

```sh
set -a; . ./.env; set +a
pg_dump "$DATABASE_URL" --schema=accountable --clean --if-exists --no-owner --no-privileges --file=accountable-backup.sql
```

Keep the file private: it holds the CRM data and the names and emails of the people who signed in. To restore, stop the app (and the Render service), then run the backup against the database in one transaction, which replaces the schema's tables with the backed-up ones:

```sh
psql "$DATABASE_URL" --single-transaction --set ON_ERROR_STOP=1 --file=accountable-backup.sql
```

Take a backup before any risky change to the data or the schema.

### Bugs to fix

When creating a new deal, the dialog box allow selection of a contact from any organisation, not from the organisation selected.
When moving a Deal from one stage (source) of the pipeline to the next (destination) where the next pipeline has more than one deal, the newly moved deal card hides (is superimposed on top of) the last deal card from the destination pipeline column. The disappeared card will reappear again once dragging the new deal back or forward in the pipeline.

### Ideas for Later

In the Dashboard, I would like the "Deal value by stage" graph to be rendered like a funnel (e.g. a funnel chart).

Test the backend against a real Postgres 17, the version Supabase runs, using Testcontainers. Today CI only tests against H2 in PostgreSQL mode, so nothing automatically checks real Postgres. The new tests would apply every migration, including the Postgres-only ones in `db/postgresql/` such as V3's row-level security. They would check Hibernate's schema validation against the result and exercise the persistence adapters, especially search, whose case-insensitive matching and sort order assume H2 and Postgres behave alike. Only these tests would use the container; the end-to-end tests and `npm run dev:local` stay on H2, and the end-to-end tests never use Supabase. This would have caught the V3 hang caused by Flyway's transactional lock, which was only found by hand. It changes `docs/specs/platform.md`, which says tests use in-memory H2 databases, and adds a Testcontainers dependency, so it gets its own change folder.
