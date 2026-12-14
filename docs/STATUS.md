The MVP implementation is in place against the Kotlin/Spring Boot plan, using Mockup 2, Northstar, as the dashboard and pipeline direction. Organizations, contacts, deals, activities, the dashboard, and the six-stage pipeline are implemented with local persistence. The full automated suite passes; the visual comparison to Northstar is complete, with Chrome screenshots at `docs/mockups/02-northstar-live-dashboard.png` and `docs/mockups/02-northstar-live-pipeline.png`. The final product-owner walkthrough and a manual backup/restore rehearsal remain part of acceptance.

Backend Ktlint disables `standard:argument-list-wrapping`, `standard:binary-expression-wrapping`, `standard:blank-line-before-declaration`, `standard:blank-line-between-when-conditions`, `standard:chain-method-continuation`, `standard:class-signature`, `standard:function-literal`, `standard:function-signature`, `standard:multiline-expression-wrapping`, `standard:parameter-list-wrapping`, `standard:property-wrapping`, `standard:when-entry-bracing`, and `standard:wrapping` to preserve the existing Kotlin formatting; rule-generated constructor wrapping, braces, blank lines, and other wrapping have been rolled back in affected backend sources.

Backend Detekt allows up to three return statements in a method through the `style.ReturnCount.max` setting.

Backend Detekt excludes test sources from the `LongMethod` rule while keeping the rule active for production code.

Backend Detekt excludes test sources from `MaxLineLength`; production violations are fixed without disabling the rule.

Dark mode is implemented with a persistent accessible toggle, centralized light and dark tokens, and unit and browser coverage for preferences, routed pages, dialogs, and reload persistence. Dashboard and pipeline screenshots in both themes are saved under `docs/changes/dark-mode/`; `npm run check` passes.

The deployment improvement guide now requires classifying each finding as fixed, open, or unverified against the final tree, checking relevant test coverage, and verifying exact deliverable paths and stale draft or runner metadata. The deal form still lists contacts across organizations, confirming that bug remains open. The pipeline E2E test moves a deal into a populated column but does not assert that all cards remain separately visible, so the reported overlap remains unverified.

### Documentation

`docs/spec.md` is the authoritative summary of the current product: the rules that apply across it and an index of one file per product area in `docs/specs/` (dashboard, organizations, contacts, deals, pipeline, activities, design and theme, platform). The summary and the area files together are the specification; a change reads the summary and the area files it touches, and updates the ones it affects. The MVP-specific intent and plan are kept in `docs/changes/mvp/`; change-specific intent and plans belong in their own `docs/changes/<branch name>/` folders. `docs/STANDARDS.md` defines coding standards and is referenced by the contributor and review guidance.

### Run and test

- Prerequisites: Node.js 24 or later and JDK 25. Install dependencies with `npm install`.
- Run the app with `npm run dev`, then open `http://localhost:5173/` in a browser. The backend listens on port 8080.
- The app stores data in `backend/data/accountable.mv.db` by default. A new database is filled with sample data once; later starts preserve saved changes.
- Run `npm test` to execute all frontend unit, backend unit/integration, and Chrome end-to-end suites. They run sequentially, and the command fails if any suite fails. The E2E tests use their own isolated database and do not change the default local data.
- Run `npm run check` for Prettier, ESLint, TypeScript, frontend unit tests with at least 80% coverage, backend Ktlint/Detekt/JUnit, Gitleaks, and Chrome end-to-end tests. `npm run check:quick` runs the same checks without E2E; `npm run format` fixes frontend formatting. Gitleaks must be installed and available on `PATH`; the local git-ignored `.env` is allowlisted.
- GitHub Actions runs `.github/workflows/ci.yml` on every branch push. It scans for secrets before setup, then runs `npm run check:quick` with Node.js 24 and Java 25, which includes the backend's `./gradlew check`. CI leaves out the Chrome end-to-end tests, so run `npm run check` locally before merging a change that affects application behavior.
- From `backend/`, run `./gradlew check` for Ktlint, Detekt, and JUnit tests, or `./gradlew check-quick` for the static checks without tests.
- `npm install` installs Lefthook's pre-commit hook; it formats staged Prettier-supported files and runs frontend lint/typecheck plus Gitleaks, without tests. Junie Stop and PreToolUse hooks are in `.junie/config.json`; launch with `JUNIE_STOP_HOOK_BLOCK_CAP=1 junie --config-location .junie/config.json` to load them and cap a task at one blocked submission.

### Subagents

Claude Code has two project subagents in `.claude/agents/`, both on Sonnet. Claude Code loads new subagents when a session starts.

- `reviewer` reviews a branch's changes against `docs/REVIEW.md` and reports its findings by severity, changing nothing. A PreToolUse hook in its file, `scripts/reviewer-read-only.mjs`, blocks any Bash command that isn't read-only, such as a commit, a redirect to a file, or `find -exec`. It also blocks `$'...'` and `$"..."` quoting, which could hide a command from its parser. It fails closed: a tool call it can't read, an error in the hook, a missing script or a missing `node` all block the command.
- `ui-check` opens the running app (`npm run dev`) with the Playwright MCP server and screenshots each page in light and dark mode into the git-ignored `.playwright-mcp/`. It checks the pages against the brand skill and `docs/spec.md` and reports anything off-brand or broken. It has no edit tools and leaves the app's data as it was.

### Reset sample data

Run `npm run seed` to replace the local database contents with the sample data. This removes the current CRM records; back up the database first if you need to keep them.

### Back up and restore

Stop the app before copying the database file. Copy `backend/data/accountable.mv.db` to a secure backup location. To restore, stop the app and replace that file with the backup copy before starting the app again. Keep the file private because it contains local CRM data.

### Bugs to fix

When creating a new deal, the dialog box allow selection of a contact from any organisation, not from the organisation selected.
When moving a Deal from one stage (source) of the pipeline to the next (destination) where the next pipeline has more than one deal, the newly moved deal card hides (is superimposed on top of) the last deal card from the destination pipeline column. The disappeared card will reappear again once dragging the new deal back or forward in the pipeline.

### Ideas for Later

In the Dashboard, I would like the "Deal value by stage" graph to be rendered like a funnel (e.g. a funnel chart).
