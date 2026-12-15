package com.accountable.adapter.outbound.persistence

import com.accountable.AccountableApplication
import com.accountable.adapter.inbound.auth.TestUser
import com.accountable.application.port.inbound.Caller
import com.accountable.application.port.inbound.ContactUseCases
import com.accountable.application.port.inbound.OrganizationSummary
import com.accountable.application.port.inbound.OrganizationUseCases
import com.accountable.application.port.inbound.PersonUseCases
import com.accountable.application.port.inbound.Outcome
import com.accountable.domain.model.Authorship
import com.accountable.domain.model.Contact
import com.accountable.domain.model.Organization
import com.accountable.domain.model.Person
import com.accountable.domain.model.PersonId
import kotlinx.datetime.TimeZone
import org.junit.jupiter.api.io.TempDir
import org.springframework.boot.builder.SpringApplicationBuilder
import org.springframework.context.ConfigurableApplicationContext
import java.nio.file.Files
import java.nio.file.Path
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertIs
import kotlin.test.assertTrue

/**
 * Starts and stops the app twice in local test mode on the same database file, as a user restarting it would.
 * Flyway builds the schema on the first start and finds it up to date on the second.
 */
class DatabaseFilePersistenceTest {
    @TempDir
    lateinit var directory: Path

    private val caller = TestUser.user.let { Caller(Person(PersonId(it.id), it.displayName, it.email), TimeZone.UTC) }

    private fun start(): ConfigurableApplicationContext = SpringApplicationBuilder(AccountableApplication::class.java).run(
        "--spring.main.web-application-type=none",
        "--spring.main.banner-mode=off",
        "--accountable.local-database=file:${directory.resolve("accountable").toAbsolutePath()}",
    )

    @Test
    fun `should seed a new database file once and keep every change across restarts`() {
        val createdId = start().use { context ->
            context.getBean(PersonUseCases::class.java).remember(caller.person)
            val organizations = context.getBean(OrganizationUseCases::class.java)
            assertEquals(10, organizations.list().size)
            val juniper = Organization(name = "Juniper Supply", authorship = Authorship.addedBy(caller.person.id))
            val created = assertIs<Outcome.Success<OrganizationSummary>>(organizations.create(juniper, caller)).value.organization
            val sample = organizations.list().first { it.organization.name == "Cedar & Stone" }
            organizations.delete(requireNotNull(sample.organization.id), caller)
            context.getBean(ContactUseCases::class.java).create(Contact(name = "Ann Lee", organizationId = created.id, authorship = Authorship.addedBy(caller.person.id)), caller)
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
