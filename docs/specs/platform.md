# Platform

Part of the [Accountable product specification](../spec.md), which holds the rules that apply across the product.

## Support and sample data

The product supports US dollars, light and dark modes, and desktop/laptop layouts. Google Chrome is the supported browser. The app runs on the web and needs an internet connection, for Supabase. Developers run it on macOS, Linux, and Windows. It includes realistic sample data across organizations, contact statuses, all deal stages, recent and historical close dates, and follow-ups due soon and overdue. The shared database on Supabase starts with the sample data.

## Stack and storage

The frontend uses TypeScript, React, and Vite; the backend uses Kotlin, Spring Boot 4.2, and Spring Web MVC with Gradle Kotlin DSL. The frontend and backend communicate through a JSON REST API. Data is stored in Postgres on Supabase using Spring Data JPA, and sample data is seeded when the database is first created. Flyway migrations create and change the schema when the app starts; Hibernate doesn't change the schema itself. The tables live in their own `accountable` schema, which Supabase's Data API doesn't serve, and every table has row-level security turned on with no policies. The app connects as the tables' owner, which row-level security doesn't restrict; Supabase's API roles would see no rows even if they were given the schema. A migration that adds a table turns row-level security on for that table too. Migrations that only Postgres can run, such as row-level security, live in `db/postgresql/`, which local test mode leaves out. Sign-in uses Supabase Auth, as [Sign-in and users](users.md) describes.

Manual backup and restore steps for the shared database are documented.

## Settings

The app's settings live in a git-ignored `.env` file as `DATABASE_URL`, `SUPABASE_URL`, and `SUPABASE_PUBLISHABLE_KEY`. Without them, `npm run dev` stops with a message that names the missing settings.

## Deployment

The app deploys to Render's free plan as one web service. Spring Boot serves the built frontend and the API, the Flyway migrations run when it starts, and it answers at its onrender.com address. A `render.yaml` in the repository describes the service; the Supabase settings are entered in Render, never written in the file. A documented command runs the built app on a developer's computer the way Render runs it, signed in against Supabase.

## Local test mode

Local test mode runs the app without Supabase, for the end-to-end tests and ui-check. It uses a local H2 database with the sample data and a made-up test user in place of Supabase Auth. The sign-in screen works as usual: the test user's email and password belong to no real person and are given in `docs/STATUS.md`. Test mode never contacts Supabase, and it runs only with a local database, so the deployed app never accepts the test user.

## Commands and tests

Root commands are `npm run dev` to start the app against Supabase with the real sign-in, `npm run dev:local` to start it in local test mode for ui-check, `npm test` to run the full suite, and `npm run seed` to reset the local test-mode data to the sample data. `npm run seed` never touches Supabase.

Tests use their own in-memory H2 databases and cover frontend behavior with Vitest, backend behavior with Kotlin unit tests, and browser flows in installed Google Chrome through Playwright Test (`@playwright/test`) in `e2e/`. The end-to-end tests run the app in local test mode and sign in as the test user. The tests never contact Supabase and need no internet connection, and they pass with or without the settings in `.env`, so CI needs no secrets. Every unit test runs in under a second on a developer's computer, because CI runs on a much slower machine. Run instructions and manual database backup/restore steps are in `docs/STATUS.md`.

## Related

- [Sign-in and users](users.md): signing in, and how the backend checks the token.
- [Design and theme](design.md): how light and dark modes look, and the bundled fonts.
