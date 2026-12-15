package com.accountable.adapter.outbound.persistence

import java.nio.file.Path
import kotlin.io.path.listDirectoryEntries
import kotlin.io.path.name
import kotlin.io.path.readText
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

/**
 * Checks the migration scripts themselves. The tests run on H2, which never runs the Postgres-only scripts in
 * db/postgresql, so a clash of versions or a table left without row-level security would otherwise first show on
 * Supabase.
 */
class MigrationFilesTest {
    private val shared = scripts("db/migration")
    private val postgresOnly = scripts("db/postgresql")

    @Test
    fun `should give every migration its own version across both folders`() {
        val versions = (shared + postgresOnly).keys.map { name ->
            requireNotNull(VERSION.find(name)) { "$name doesn't start with V<number>__" }.groupValues[1].toInt()
        }

        assertEquals(versions.size, versions.toSet().size, "Two migrations share a version: ${versions.sorted()}")
    }

    @Test
    fun `should turn on row-level security on Postgres for every table, Flyway's own included`() {
        val tables = shared.namesMatching(CREATE_TABLE)
        val withRowLevelSecurity = postgresOnly.namesMatching(ENABLE_RLS)

        assertTrue(tables.isNotEmpty(), "Found no create table statements")
        assertEquals(
            (tables + "flyway_schema_history").sorted(),
            withRowLevelSecurity.sorted(),
            "Each table needs one alter table <name> enable row level security in db/postgresql",
        )
    }

    private companion object {
        val VERSION = Regex("""^V(\d+)__""")
        val CREATE_TABLE = Regex("""create\s+table\s+(\w+)""", RegexOption.IGNORE_CASE)
        val ENABLE_RLS = Regex("""alter\s+table\s+(\w+)\s+enable\s+row\s+level\s+security""", RegexOption.IGNORE_CASE)

        fun scripts(folder: String): Map<String, String> {
            val url = requireNotNull(MigrationFilesTest::class.java.classLoader.getResource(folder)) {
                "$folder is not on the classpath"
            }
            return Path.of(url.toURI()).listDirectoryEntries("*.sql").associate { it.name to it.readText() }
        }

        /** The table names that [pattern]'s first group captures, across all the scripts. */
        fun Map<String, String>.namesMatching(pattern: Regex): List<String> =
            values.flatMap { script -> pattern.findAll(script).map { it.groupValues[1] } }
    }
}
