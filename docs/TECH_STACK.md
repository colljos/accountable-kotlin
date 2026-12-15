This project will use the following high level technical stack:

1. Node.js 26, the current LTS (24 or later works) / TypeScript for the frontend, using React and Vite, in `frontend/`
2. Kotlin for the backend, using Spring Boot 4.2, Spring Web MVC for exposing REST endpoints
3. Gradle using Kotlin DSL for backend dependency management.
4. Follow the Kotlin guidelines in `docs/KOTLIN_GUIDELINES.md`.

The frontend gets its data from the backend's JSON API. The backend keeps the data in Postgres on Supabase, in the `accountable` schema, using Spring Data JPA to map CRUD endpoint operations to database operations, and fills it with the sample data when the database is new. Flyway migrations in `backend/src/main/resources/db/migration/` create and change the schema when the app starts; Hibernate only checks that the schema matches. Migrations that only Postgres can run go in `db/postgresql/`, which local test mode leaves out. V3 there turns on row-level security, with no policies, for every table: the app connects as the tables' owner, which it doesn't restrict, and Supabase's API roles have no access to the schema anyway. A migration that adds a table turns it on there too, and `MigrationFilesTest` checks it. Flyway takes a session lock on Postgres rather than its default transactional one, which would leave V3 waiting forever on Flyway's own history table.

People sign in with Supabase Auth, through `@supabase/auth-js` in the frontend. The backend is an OAuth2 resource server: it checks each request's Supabase token against the project's public signing keys, so it holds no secret. Local test mode (the Spring `local` profile) stands in for both, with a local H2 database and a made-up test user, for the end-to-end tests and ui-check.

Prefer popular, well-supported libraries to custom code, such as for the data tables, the charts and the drag-and-drop pipeline. Don't hand-roll what a mature library does well.

The app deploys to Render's free plan as one Docker web service, described in `render.yaml`: Spring Boot serves both the built frontend and the API. The `Dockerfile` builds the frontend with Node, the jar with JDK 25, and runs it on a JRE 25.

Commands are npm scripts in a `package.json` at the repo root, with `frontend/` as an npm workspace, so they work the same on Mac, Linux and Windows:

- `npm run dev` starts the backend and the frontend together against Supabase, with the settings from `.env`
- `npm run dev:local` starts them in local test mode, without Supabase
- `npm run start:docker` builds the Docker image and runs it against Supabase, the way Render runs it
- `npm test` runs all the tests and fails if any test fails
- `npm run seed` resets the local test-mode database to the sample data; it never touches Supabase

`docs/STATUS.md` says how to run the app. `README.md` is the course's own guide, so leave it as it is.

Testing will cover:

1. Unit tests for the frontend, using Vitest
2. Unit tests for the backend, using Kotlin, with coverage measured by JaCoCo, Gradle's built-in coverage plugin
3. End-to-end tests of the whole app in a browser, in `e2e/`, using Playwright Test (`@playwright/test`) with the installed Google Chrome. They start the app themselves, so `npm test` needs nothing else running.

The tests run in local test mode on in-memory databases of their own, so running them never changes your data, never contacts Supabase, and needs no `.env`.
