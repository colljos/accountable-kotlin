# Dark mode implementation plan

### Files that change

- `docs/changes/dark-mode/plan.md` — this implementation plan.
- `frontend/src/components/Layout.tsx` — add a shared, accessible light/dark toggle; initialize the light default or saved browser preference and keep it across routed pages.
- `frontend/src/styles.css` — define centralized light and dark theme tokens and apply them to the shared shell, forms, cards, dialogs, tables, messages, and focus states while preserving current light values.
- `frontend/src/components/Charts.tsx`, `frontend/src/components/Badges.tsx`, and `frontend/src/lib/domain.ts` — replace hard-coded theme colors and stage tints with values that resolve through the theme tokens, including chart axes, tooltips, labels, and stage badges.
- `frontend/src/components/Layout.test.tsx` — add unit coverage for default theme, stored preference, and toggle behavior.
- `e2e/dark-mode.spec.ts` — add browser coverage for the toggle, cross-page application, and persistence after reload; capture the required screenshots.
- `package.json` — add a root `check` script as an alias for the complete existing `npm test` command.
- Save `dashboard-light.png`, `dashboard-dark.png`, `pipeline-light.png`, and `pipeline-dark.png` in `docs/changes/dark-mode/`.

No backend changes, automatic device-theme detection, phone layout, or new dependencies are planned.

### Order of work

**Phase 1 — Add shared theme preference and toggle.** Use the existing shared `Layout` around all routes as the theme control point. Load light mode when no preference exists, restore the saved choice from browser storage, apply the theme at the document root so portal-rendered dialogs inherit it, and expose an accessible toggle in the persistent navigation.

**Phase 2 — Apply centralized tokens across the interface.** Extend `styles.css` with light/dark token sets and migrate current color uses in the charts and stage badges to those tokens. Cover dashboard charts, pipeline stages, dialogs, form controls, status/error messages, and focus states; keep the existing light palette and layout unchanged apart from the toggle.

**Phase 3 — Prove behavior and save artifacts.** Add focused unit coverage and a Playwright end-to-end test for the default, switching, and reload-persistence flows. Run `npm run check` and save dashboard and pipeline screenshots in both themes under `docs/changes/dark-mode/`.

### Risks

- Existing light appearance may shift when hard-coded colors are moved into tokens; preserve the current light values and compare the light screenshots with the existing UI.
- The brand guide does not define every semantic dark color. Check WCAG AA contrast for normal and large text across muted text, alerts, badges, chart labels, controls, and focus indicators.
- `Modal` renders through a portal into `document.body`, so applying the theme only to the React layout wrapper would leave dialogs in the wrong mode; put the theme attribute on the document root.

### Proof

- **Unit tests:** `frontend/src/components/Layout.test.tsx` verifies light mode when storage is empty, restores a saved dark preference, and updates the active theme and stored preference when toggled.
- **End-to-end tests:** `e2e/dark-mode.spec.ts` verifies the light default, toggling on a routed page, theme coverage on dashboard/pipeline and a dialog, and persistence after reload; it also saves all four required screenshots.
- **Suite check:** `npm run check` runs the existing frontend unit, backend, and Chrome E2E suites.