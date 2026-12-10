# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to start

- Read `docs/spec.md` first. It is the authoritative description of the product as it stands today.
- For the current branch, read only `docs/changes/<branch name>/intent.md` and `docs/changes/<branch name>/plan.md`. Each change has its own folder under `docs/changes/`; do not read other change folders.
- Follow the coding standards in `docs/STANDARDS.md`.
- `docs/TECH_STACK.md`: the stack
- `docs/STATUS.md`: what's done so far

Update `docs/STATUS.md` when you finish a piece of work

## Hooks

- `npm install` installs Lefthook. The pre-commit hook formats staged Prettier-supported files, then runs frontend lint, typechecking, and Gitleaks; it does not run tests.
- Junie hooks are defined in `.junie/config.json`. Project hooks are ignored unless that file is explicitly loaded; launch Junie with `JUNIE_STOP_HOOK_BLOCK_CAP=1 junie --config-location .junie/config.json` to allow at most one Stop-hook block per task.

## Tests

- Run `npm run check` from the repository root for frontend formatting, linting, typechecking, unit coverage, backend checks, Gitleaks, and Chrome end-to-end tests. `npm run check:quick` runs the same checks without end-to-end tests; `npm run format` fixes frontend formatting.
- Run `./gradlew check` from `backend/` for Ktlint, Detekt, and JUnit tests. `./gradlew check-quick` runs the static checks without tests.
- Run `npm test` from the repository root to execute all frontend unit tests, backend unit/integration tests, and Chrome end-to-end tests.
- The suites run sequentially; `npm test` fails immediately if any suite fails. Run the full command after changes that affect application behavior.
