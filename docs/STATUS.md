The MVP implementation is in place against the Kotlin/Spring Boot plan, using Mockup 2, Northstar, as the dashboard and pipeline direction. Organizations, contacts, deals, activities, the dashboard, and the six-stage pipeline are implemented with local persistence. The full automated suite passes; the visual comparison to Northstar is complete, with Chrome screenshots at `docs/mockups/02-northstar-live-dashboard.png` and `docs/mockups/02-northstar-live-pipeline.png`. The final product-owner walkthrough and a manual backup/restore rehearsal remain part of acceptance.

Dark mode is implemented with a persistent accessible toggle, centralized light and dark tokens, and unit and browser coverage for preferences, routed pages, dialogs, and reload persistence. Dashboard and pipeline screenshots in both themes are saved under `docs/changes/dark-mode/`; `npm run check` passes.

The deployment improvement guide now requires checking review findings against the final tree, including verifying exact deliverable paths and removing stale draft or runner metadata.

### Documentation

`docs/spec.md` is the authoritative description of the current product. The MVP-specific intent and plan are kept in `docs/changes/mvp/`; change-specific intent and plans belong in their own `docs/changes/<branch name>/` folders. `docs/STANDARDS.md` defines coding standards and is referenced by the contributor and review guidance.

### Run and test

- Prerequisites: Node.js 24 or later and JDK 25. Install dependencies with `npm install`.
- Run the app with `npm run dev`, then open `http://localhost:5173/` in a browser. The backend listens on port 8080.
- The app stores data in `backend/data/accountable.mv.db` by default. A new database is filled with sample data once; later starts preserve saved changes.
- Run `npm test` to execute all frontend unit, backend unit/integration, and Chrome end-to-end suites. They run sequentially, and the command fails if any suite fails. The E2E tests use their own isolated database and do not change the default local data.

### Reset sample data

Run `npm run seed` to replace the local database contents with the sample data. This removes the current CRM records; back up the database first if you need to keep them.

### Back up and restore

Stop the app before copying the database file. Copy `backend/data/accountable.mv.db` to a secure backup location. To restore, stop the app and replace that file with the backup copy before starting the app again. Keep the file private because it contains local CRM data.

### Bugs to fix
When creating a new deal, the dialog box allow selection of a contact from any organisation, not from the organisation selected.
When moving a Deal from one stage (source) of the pipeline to the next (destination) where the next pipeline has more than one deal, the newly moved deal card hides (is superimposed on top of) the last deal card from the destination pipeline column. The disappeared card will reappear again once dragging the new deal back or forward in the pipeline.

### Ideas for Later
In the Dashboard, I would like the "Deal value by stage" graph to be rendered like a funnel (e.g. a funnel chart).