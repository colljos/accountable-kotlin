package com.accountable.application.usecase

import com.accountable.application.port.inbound.Outcome
import com.accountable.application.port.inbound.OrganizationDeletion
import com.accountable.domain.model.Activity
import com.accountable.domain.model.ActivitySubject
import com.accountable.domain.model.ActivityType
import com.accountable.domain.model.Contact
import com.accountable.domain.model.ContactStatus
import com.accountable.domain.model.Deal
import com.accountable.domain.model.DealStage
import com.accountable.domain.model.Organization
import com.accountable.domain.model.StageChange
import com.accountable.domain.model.TimelineEntry
import kotlinx.datetime.LocalDate
import kotlinx.datetime.LocalDateTime
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertIs
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.test.assertTrue

class RecordUseCasesTest {
    private val world = TestWorld()
    private val closeDate = LocalDate(2027, 1, 20)

    private fun <T> Outcome<T>.value(): T = assertIs<Outcome.Success<T>>(this).value

    private fun organization(name: String = "Atlas Freight") =
        world.organizationService.create(Organization(name = name, industry = "Logistics")).value()

    private fun contact(name: String = "Maya Chen", organizationId: Long? = null) =
        world.contactService.create(Contact(name = name, organizationId = organizationId, status = ContactStatus.QUALIFIED)).value().contact

    private fun deal(stage: DealStage = DealStage.PROPOSAL, organizationId: Long? = null, mainContactId: Long? = null, probability: Int? = null) =
        world.dealService.create(
            Deal(name = "Route planning rollout", organizationId = organizationId, mainContactId = mainContactId, stage = stage, valueUsd = 32_000, closeDate = closeDate),
            probability,
        ).value().deal

    private fun activity(subject: ActivitySubject, description: String = "Discussed terms") =
        world.activityService.create(
            Activity(type = ActivityType.CALL, description = description, occurredAt = LocalDateTime(2026, 12, 8, 10, 0), subject = subject),
        ).value()

    @Test
    fun `should reject an organization without a name`() {
        val outcome = world.organizationService.create(Organization(name = "  "))
        assertEquals(mapOf("name" to "Enter a name."), assertIs<Outcome.Invalid>(outcome).errors)
    }

    @Test
    fun `should keep contacts and deals when their organization is deleted, clearing the link`() {
        val atlas = organization()
        val maya = contact(organizationId = atlas.id)
        val rollout = deal(organizationId = atlas.id, mainContactId = maya.id)

        val deletion = world.organizationService.delete(requireNotNull(atlas.id)).value()

        assertEquals(OrganizationDeletion(unlinkedContacts = 1, unlinkedDeals = 1), deletion)
        assertNull(world.organizations.findById(requireNotNull(atlas.id)))
        assertNull(world.contacts.findById(requireNotNull(maya.id))?.organizationId)
        val keptDeal = assertNotNull(world.deals.findById(requireNotNull(rollout.id)))
        assertNull(keptDeal.organizationId)
        assertEquals(maya.id, keptDeal.mainContactId)
    }

    @Test
    fun `should list an organization's linked contacts and deals in its detail`() {
        val atlas = organization()
        contact(organizationId = atlas.id)
        deal(organizationId = atlas.id)
        contact(name = "Unrelated")

        val detail = world.organizationService.get(requireNotNull(atlas.id)).value()

        assertEquals(listOf("Maya Chen"), detail.contacts.map { it.contact.name })
        assertEquals(listOf("Route planning rollout"), detail.deals.map { it.deal.name })
        assertEquals("Atlas Freight", detail.deals.single().organizationName)
    }

    @Test
    fun `should block deleting a contact that is the main contact on a deal`() {
        val maya = contact()
        val rollout = deal(mainContactId = maya.id)
        activity(ActivitySubject.OfContact(requireNotNull(maya.id)))

        val outcome = world.contactService.delete(requireNotNull(maya.id))

        val blocked = assertIs<Outcome.Blocked>(outcome)
        assertEquals(listOf(rollout.id), blocked.blockingDeals.map { it.deal.id })
        assertNotNull(world.contacts.findById(requireNotNull(maya.id)))
        assertEquals(1, world.activities.findByContactId(requireNotNull(maya.id)).size)
    }

    @Test
    fun `should delete a contact and its activities once no deal names it as main contact`() {
        val maya = contact()
        val luis = contact(name = "Luis Ortega")
        val rollout = deal(mainContactId = maya.id)
        activity(ActivitySubject.OfContact(requireNotNull(maya.id)))
        activity(ActivitySubject.OfContact(requireNotNull(maya.id)), "Sent pricing")
        activity(ActivitySubject.OfContact(requireNotNull(luis.id)))
        world.dealService.update(requireNotNull(rollout.id), rollout.copy(mainContactId = luis.id)).value()

        val deletion = world.contactService.delete(requireNotNull(maya.id)).value()

        assertEquals(2, deletion.deletedActivities)
        assertNull(world.contacts.findById(requireNotNull(maya.id)))
        assertEquals(1, world.activities.findAll().size)
    }

    @Test
    fun `should reject a contact linked to an organization that does not exist`() {
        val outcome = world.contactService.create(Contact(name = "Maya Chen", organizationId = 999))
        assertEquals(setOf("organizationId"), assertIs<Outcome.Invalid>(outcome).errors.keys)
    }

    @Test
    fun `should create a deal at its stage default probability unless one is given`() {
        assertEquals(50, deal(DealStage.PROPOSAL).probability)
        assertEquals(40, deal(DealStage.PROPOSAL, probability = 40).probability)
    }

    @Test
    fun `should keep a manually edited probability when the stage does not change`() {
        val rollout = deal(DealStage.PROPOSAL)

        val updated = world.dealService.update(requireNotNull(rollout.id), rollout.copy(probability = 65)).value().deal

        assertEquals(65, updated.probability)
        assertTrue(world.stageChanges.findAll().isEmpty())
    }

    @Test
    fun `should apply the stage default and record history when an edit changes the stage`() {
        val rollout = deal(DealStage.PROPOSAL)
        world.dealService.update(requireNotNull(rollout.id), rollout.copy(probability = 65)).value()

        val updated = world.dealService.update(requireNotNull(rollout.id), rollout.copy(stage = DealStage.NEGOTIATION, probability = 65)).value().deal

        assertEquals(DealStage.NEGOTIATION, updated.stage)
        assertEquals(75, updated.probability)
        val change = world.stageChanges.findAll().single()
        assertEquals(StageChange(change.id, requireNotNull(rollout.id), DealStage.PROPOSAL, DealStage.NEGOTIATION, LocalDateTime(2026, 12, 9, 15, 0)), change)
        val timeline = world.dealService.get(requireNotNull(rollout.id)).value().timeline
        assertEquals("Moved from Proposal to Negotiation", assertIs<TimelineEntry.StageChangeEntry>(timeline.first()).stageChange.description)
    }

    @Test
    fun `should delete a deal with its activities and stage-change history`() {
        val rollout = deal(DealStage.PROPOSAL)
        val other = deal(DealStage.NEW)
        activity(ActivitySubject.OfDeal(requireNotNull(rollout.id)))
        activity(ActivitySubject.OfDeal(requireNotNull(other.id)))
        world.dealService.update(requireNotNull(rollout.id), rollout.copy(stage = DealStage.NEGOTIATION)).value()

        val deletion = world.dealService.delete(requireNotNull(rollout.id)).value()

        assertEquals(1, deletion.deletedActivities)
        assertEquals(1, deletion.deletedStageChanges)
        assertNull(world.deals.findById(requireNotNull(rollout.id)))
        assertEquals(listOf(other.id), world.deals.findAll().map { it.id })
        assertEquals(1, world.activities.findAll().size)
    }

    @Test
    fun `should flag an open deal past its close date as overdue in listings`() {
        world.dealService.create(Deal(name = "Late", stage = DealStage.NEGOTIATION, valueUsd = 1_000, closeDate = LocalDate(2026, 12, 8)), null)
        world.dealService.create(Deal(name = "Due today", stage = DealStage.NEGOTIATION, valueUsd = 1_000, closeDate = LocalDate(2026, 12, 9)), null)

        val overdue = world.dealService.list().associate { it.deal.name to it.overdue }

        assertEquals(mapOf("Late" to true, "Due today" to false), overdue)
    }

    @Test
    fun `should require an activity's contact or deal to exist`() {
        val outcome = world.activityService.create(
            Activity(type = ActivityType.NOTE, description = "Note", occurredAt = LocalDateTime(2026, 12, 8, 10, 0), subject = ActivitySubject.OfDeal(42)),
        )
        assertEquals(setOf("dealId"), assertIs<Outcome.Invalid>(outcome).errors.keys)
    }

    @Test
    fun `should edit, complete and delete activities`() {
        val maya = contact()
        val call = activity(ActivitySubject.OfContact(requireNotNull(maya.id)))

        val edited = world.activityService.update(requireNotNull(call.id), call.copy(description = "Agreed next steps", followUpDate = LocalDate(2026, 12, 12))).value()
        val completed = world.activityService.setCompleted(requireNotNull(call.id), true).value()

        assertEquals("Agreed next steps", edited.description)
        assertTrue(completed.completed)
        assertEquals(LocalDate(2026, 12, 12), completed.followUpDate)
        world.activityService.delete(requireNotNull(call.id)).value()
        assertTrue(world.activities.findAll().isEmpty())
        assertIs<Outcome.NotFound>(world.activityService.delete(requireNotNull(call.id)))
    }
}
