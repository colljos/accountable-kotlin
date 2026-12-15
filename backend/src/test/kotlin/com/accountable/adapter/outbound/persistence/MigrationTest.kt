package com.accountable.adapter.outbound.persistence

import com.accountable.adapter.inbound.http.ApiTestSupport
import org.flywaydb.core.Flyway
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.core.env.Environment
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

/**
 * The app under test started on an empty in-memory database, so Flyway built it from the migrations, and Hibernate
 * then checked that the schema matches the entities: the app would not have started otherwise. The tests run in local
 * test mode on H2, which leaves out the Postgres-only migrations in db/postgresql; MigrationFilesTest checks those.
 */
class MigrationTest : ApiTestSupport() {
    @Autowired
    private lateinit var flyway: Flyway

    @Autowired
    private lateinit var environment: Environment

    @Test
    fun `should build an empty database from V1 and V2, and pass Hibernate's check of the schema`() {
        // Flyway also lists its own step that created the schema, which has no version.
        val applied = flyway.info().applied().filter { it.version != null }

        assertEquals(listOf("1", "2"), applied.map { it.version.version })
        assertTrue(applied.all { it.state.isApplied && !it.state.isFailed })
        assertTrue(flyway.info().pending().isEmpty())
        assertEquals(listOf("accountable"), flyway.configuration.schemas.toList())
        assertEquals(listOf("classpath:db/migration"), flyway.configuration.locations.map { it.toString() })
        assertEquals("validate", environment.getProperty("spring.jpa.hibernate.ddl-auto"))
    }
}
