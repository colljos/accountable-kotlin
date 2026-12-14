# Platform

Part of the [Accountable product specification](../spec.md), which holds the rules that apply across the product.

## Support and sample data

The product supports US dollars, light and dark modes, and desktop/laptop layouts. Google Chrome is the supported browser. The app runs locally on macOS, Linux, and Windows, with no internet required during use. It includes realistic sample data across organizations, contact statuses, all deal stages, recent and historical close dates, and follow-ups due soon and overdue.

## Stack and storage

The frontend uses TypeScript, React, and Vite; the backend uses Kotlin, Spring Boot 4.2, and Spring Web MVC with Gradle Kotlin DSL. The frontend and backend communicate through a JSON REST API. Data is stored in a local H2 database file using Spring Data JPA, and sample data is seeded when the database is first created.

The database can be reset to sample data with the documented command; manual database backup and restore instructions are documented.

## Commands and tests

Root commands are `npm run dev` to start the app, `npm test` to run the full suite, and `npm run seed` to reset sample data. Tests use an isolated database and cover frontend behavior with Vitest, backend behavior with Kotlin unit tests, and browser flows in installed Google Chrome through Playwright Test (`@playwright/test`) in `e2e/`. Run instructions and manual database backup/restore steps are in `docs/STATUS.md`.

## Related

- [Design and theme](design.md): how light and dark modes look, and the bundled fonts that keep the app working offline.
