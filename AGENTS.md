# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to start

- Read `docs/spec.md` first. It is the summary of the product as it stands today: the rules that apply across the product, and an index of the area files in `docs/specs/`, one per product area. The summary and the area files together are the authoritative specification.
- Then read only the area files the current change touches, such as `docs/specs/deals.md` for a change to deals.
- Keep the specification up to date in the same change: a change that alters the product updates `docs/spec.md` and every area file it affects. A rule that applies across the product goes in `docs/spec.md`; any other rule goes in its area file. A new area gets its own file in `docs/specs/` and a row in the index in `docs/spec.md`. Recording a rule in the plan, `docs/STATUS.md` or `docs/TECH_STACK.md` doesn't take the place of the spec: a rule the product relies on, such as a security guarantee or a setting an outside service must have, goes in the spec too.
- For the current branch, read only `docs/changes/<branch name>/intent.md` and `docs/changes/<branch name>/plan.md`. Each change has its own folder under `docs/changes/`; do not read other change folders.
- Follow the coding standards in `docs/STANDARDS.md`.
- `docs/TECH_STACK.md`: the stack
- `docs/STATUS.md`: what's done so far

Update `docs/STATUS.md` when you finish a piece of work

## Running the app

- `npm run dev` runs the app against Supabase, with `DATABASE_URL`, `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` from the git-ignored `.env` (see `.env.example`). Don't read `.env`.
- `npm run dev:local` runs it in local test mode, without Supabase: sign in as `test.user@example.com` with the password `accountable-test`. Use this for ui-check and for trying changes.
- `npm run start:docker` builds the Docker image and runs it against Supabase on port 8080, the way Render runs it.
- `npm run seed` resets the local test-mode data to the sample data. Nothing an agent runs should write to Supabase.

## Hooks

- `npm install` installs Lefthook. The pre-commit hook formats staged Prettier-supported files, then runs frontend lint, typechecking, and Gitleaks; it does not run tests.
- Junie hooks are defined in `.junie/config.json`. Project hooks are ignored unless that file is explicitly loaded; launch Junie with `JUNIE_STOP_HOOK_BLOCK_CAP=1 junie --config-location .junie/config.json` to allow at most one Stop-hook block per task.

## Tests

- Run `npm run check` from the repository root for frontend formatting, linting, typechecking, frontend and backend unit coverage, backend checks, Gitleaks, and Chrome end-to-end tests. Both fail below 80% coverage. `npm run check:quick` runs the same checks without end-to-end tests; `npm run format` fixes frontend formatting.
- Run `./gradlew check` from `backend/` for Ktlint, Detekt, JUnit tests and JaCoCo coverage. `./gradlew check-quick` runs the static checks without tests. Gradle doesn't re-run tests when nothing has changed; `./gradlew test --rerun` forces it.
- Run `npm test` from the repository root to execute all frontend unit tests, backend unit/integration tests, and Chrome end-to-end tests. The tests run in local test mode and never contact Supabase.
- The suites run sequentially; `npm test` fails immediately if any suite fails. Run the full command after changes that affect application behavior.
- The tests run the migrations and database queries only on H2, which doesn't behave exactly like Postgres. Until the Postgres tests in the Ideas for Later in `docs/STATUS.md` exist, try a new migration or a changed database query on a local Postgres 17 in Docker, the version Supabase runs, before calling it done.
