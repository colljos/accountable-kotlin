package com.accountable.adapter.outbound.persistence

import com.accountable.AccountableApplication
import com.accountable.application.port.inbound.ContactUseCases
import com.accountable.application.port.inbound.OrganizationUseCases
import com.accountable.application.port.inbound.Outcome
import com.accountable.domain.model.Contact
import com.accountable.domain.model.Organization
import org.junit.jupiter.api.io.TempDir
import org.springframework.boot.builder.SpringApplicationBuilder
import org.springframework.context.ConfigurableApplicationContext
import java.nio.file.Files
import java.nio.file.Path
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertIs
import kotlin.test.assertTrue

/** Starts and stops the app twice on the same database file, as a user restarting it would. */
class DatabaseFilePersistenceTest {
    @TempDir
    lateinit var directory: Path

    private fun start(): ConfigurableApplicationContext = SpringApplicationBuilder(AccountableApplication::class.java).run(
        "--spring.main.web-application-type=none",
        "--spring.main.banner-mode=off",
        "--spring.jpa.hibernate.ddl-auto=update",
        "--spring.datasource.url=jdbc:h2:file:${directory.resolve("accountable").toAbsolutePath()}",
    )

    @Test
    fun `should seed a new database file once and keep every change across restarts`() {
        val createdId = start().use { context ->
            val organizations = context.getBean(OrganizationUseCases::class.java)
            assertEquals(10, organizations.list().size)
            val created = assertIs<Outcome.Success<Organization>>(organizations.create(Organization(name = "Juniper Supply"))).value
            val sample = organizations.list().first { it.organization.name == "Cedar & Stone" }
            organizations.delete(requireNotNull(sample.organization.id))
            context.getBean(ContactUseCases::class.java).create(Contact(name = "Ann Lee", organizationId = created.id))
            requireNotNull(created.id)
        }
        assertTrue(Files.exists(directory.resolve("accountable.mv.db")))

        start().use { context ->
            val names = context.getBean(OrganizationUseCases::class.java).list().map { it.organization.name }
            assertEquals(10, names.size)
            assertTrue("Juniper Supply" in names)
            assertTrue("Cedar & Stone" !in names)
            val ann = context.getBean(ContactUseCases::class.java).list().single { it.contact.name == "Ann Lee" }
            assertEquals(createdId, ann.contact.organizationId)
            assertEquals("Juniper Supply", ann.organizationName)
        }
    }
}
