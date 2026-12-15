package com.accountable.application.usecase

import com.accountable.application.port.inbound.Caller
import com.accountable.application.port.inbound.ContactDeletion
import com.accountable.application.port.inbound.ContactDetail
import com.accountable.application.port.inbound.ContactSummary
import com.accountable.application.port.inbound.ContactUseCases
import com.accountable.application.port.inbound.Outcome
import com.accountable.application.port.outbound.ActivityRepository
import com.accountable.application.port.outbound.ContactRepository
import com.accountable.application.port.outbound.DealRepository
import com.accountable.application.port.outbound.OrganizationRepository
import com.accountable.application.port.outbound.Transactions
import com.accountable.domain.model.Authorship
import com.accountable.domain.model.Contact
import com.accountable.domain.model.TimelineEntry

class ContactService(
    private val contacts: ContactRepository,
    private val organizations: OrganizationRepository,
    private val deals: DealRepository,
    private val activities: ActivityRepository,
    private val dealSummaries: DealSummaries,
    private val addedByNames: AddedByNames,
    private val transactions: Transactions,
    private val calendar: LocalCalendar,
) : ContactUseCases {
    override fun list(): List<ContactSummary> {
        val organizationNames = organizations.findAll().associate { it.id to it.name }
        val all = contacts.findAll()
        val addedBy = addedByNames.of(all.map { it.authorship })
        return all.map { ContactSummary(it, it.organizationId?.let(organizationNames::get), addedBy(it.authorship)) }
    }

    override fun get(id: Long, caller: Caller): Outcome<ContactDetail> {
        val contact = contacts.findById(id) ?: return notFound(id)
        val organization = contact.organizationId?.let(organizations::findById)
        return Outcome.Success(
            ContactDetail(
                summary = ContactSummary(contact, organization?.name, addedByNames.of(contact.authorship)),
                organization = organization,
                deals = dealSummaries.summarize(
                    deals.findByMainContactId(id).sortedBy { it.closeDate },
                    calendar.today(caller.timeZone),
                ),
                timeline = TimelineEntry.newestFirst(addedByNames.entries(activities.findByContactId(id))),
            ),
        )
    }

    override fun create(contact: Contact, caller: Caller): Outcome<ContactSummary> {
        val errors = validate(contact)
        if (errors.isNotEmpty()) return Outcome.Invalid(errors)
        return Outcome.Success(
            summarize(contacts.save(contact.copy(id = null, authorship = Authorship.addedBy(caller.person.id)))),
        )
    }

    override fun update(id: Long, contact: Contact, caller: Caller): Outcome<ContactSummary> {
        val existing = contacts.findById(id) ?: return notFound(id)
        val errors = validate(contact)
        if (errors.isNotEmpty()) return Outcome.Invalid(errors)
        val authorship = existing.authorship.changed(by = caller.person.id)
        return Outcome.Success(summarize(contacts.save(contact.copy(id = id, authorship = authorship))))
    }

    override fun delete(id: Long, caller: Caller): Outcome<ContactDeletion> {
        contacts.findById(id) ?: return notFound(id)
        val dealsWithContact = deals.findByMainContactId(id)
        if (dealsWithContact.isNotEmpty()) {
            val count = dealsWithContact.size
            return Outcome.Blocked(
                message = "This contact is the main contact on $count ${if (count == 1) "deal" else "deals"}. " +
                    "Choose another main contact for ${if (count == 1) "it" else "them"} first.",
                blockingDeals = dealSummaries.summarize(dealsWithContact, calendar.today(caller.timeZone)),
            )
        }
        return Outcome.Success(
            transactions.inTransaction {
                val deletedActivities = activities.deleteByContactId(id)
                contacts.deleteById(id)
                ContactDeletion(deletedActivities)
            },
        )
    }

    private fun validate(contact: Contact): Map<String, String> = contact.validate() + buildMap {
        val organizationId = contact.organizationId
        if (organizationId != null && organizations.findById(organizationId) == null) {
            put("organizationId", "Choose an existing organization.")
        }
    }

    private fun summarize(contact: Contact) = ContactSummary(
        contact,
        contact.organizationId?.let(organizations::findById)?.name,
        addedByNames.of(contact.authorship),
    )

    private fun notFound(id: Long) = Outcome.NotFound("Contact $id was not found.")
}
