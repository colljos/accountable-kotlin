-- Turns on row-level security for every table, with no policies. Only Postgres runs the migrations in this folder:
-- H2 has no row-level security, so local test mode leaves the folder out (see application-local.properties).
--
-- Accountable reads and writes as the tables' owner, which row-level security doesn't restrict, so the app is
-- unaffected. Supabase's anon and authenticated roles already have no use of the accountable schema, and its Data API
-- doesn't serve it; with row-level security on and no policies, they would still see no rows if either changed.
--
-- A migration that adds a table turns row-level security on for it in this folder too. MigrationFilesTest checks it.

alter table organizations enable row level security;
alter table contacts enable row level security;
alter table deals enable row level security;
alter table activities enable row level security;
alter table stage_changes enable row level security;
alter table app_state enable row level security;
alter table people enable row level security;
alter table flyway_schema_history enable row level security;
