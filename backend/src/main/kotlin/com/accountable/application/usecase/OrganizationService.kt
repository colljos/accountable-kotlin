package com.accountable.application.usecase

import com.accountable.application.port.inbound.Caller
import com.accountable.application.port.inbound.ContactSummary
import com.accountable.application.port.inbound.OrganizationDeletion
import com.accountable.application.port.inbound.OrganizationDetail
import com.accountable.application.port.inbound.OrganizationSummary
import com.accountable.application.port.inbound.OrganizationUseCases
import com.accountable.application.port.inbound.Outcome
import com.accountable.application.port.outbound.ContactRepository
import com.accountable.application.port.outbound.DealRepository
import com.accountable.application.port.outbound.OrganizationRepository
import com.accountable.application.port.outbound.Transactions
import com.accountable.domain.model.Authorship
import com.accountable.domain.model.Organization

class OrganizationService(
    private val organizations: OrganizationRepository,
    private val contacts: ContactRepository,
    private val deals: DealRepository,
    private val dealSummaries: DealSummaries,
    private val addedByNames: AddedByNames,
    private val transactions: Transactions,
    private val calendar: LocalCalendar,
) : OrganizationUseCases {
    override fun list(): List<OrganizationSummary> {
        val contactCounts = contacts.findAll().groupingBy { it.organizationId }.eachCount()
        val dealCounts = deals.findAll().groupingBy { it.organizationId }.eachCount()
        val all = organizations.findAll()
        val addedBy = addedByNames.of(all.map { it.authorship })
        return all.map {
            OrganizationSummary(
                organization = it,
                contactCount = contactCounts[it.id] ?: 0,
                dealCount = dealCounts[it.id] ?: 0,
                addedBy = addedBy(it.authorship),
            )
        }
    }

    override fun get(id: Long, caller: Caller): Outcome<OrganizationDetail> {
        val organization = organizations.findById(id) ?: return notFound(id)
        val linkedContacts = contacts.findByOrganizationId(id).sortedBy { it.name.lowercase() }
        val contactAddedBy = addedByNames.of(linkedContacts.map { it.authorship })
        val linkedDeals = dealSummaries.summarize(
            deals.findByOrganizationId(id).sortedBy { it.closeDate },
            calendar.today(caller.timeZone),
        )
        return Outcome.Success(
            OrganizationDetail(
                summary = OrganizationSummary(
                    organization = organization,
                    contactCount = linkedContacts.size,
                    dealCount = linkedDeals.size,
                    addedBy = addedByNames.of(organization.authorship),
                ),
                contacts = linkedContacts.map { ContactSummary(it, organization.name, contactAddedBy(it.authorship)) },
                deals = linkedDeals,
            ),
        )
    }

    override fun create(organization: Organization, caller: Caller): Outcome<OrganizationSummary> {
        val errors = organization.validate()
        if (errors.isNotEmpty()) return Outcome.Invalid(errors)
        val saved = organizations.save(organization.copy(id = null, authorship = Authorship.addedBy(caller.person.id)))
        return Outcome.Success(OrganizationSummary(saved, 0, 0, addedByNames.of(saved.authorship)))
    }

    override fun update(id: Long, organization: Organization, caller: Caller): Outcome<Organization> {
        val existing = organizations.findById(id) ?: return notFound(id)
        val errors = organization.validate()
        if (errors.isNotEmpty()) return Outcome.Invalid(errors)
        val authorship = existing.authorship.changed(by = caller.person.id)
        return Outcome.Success(organizations.save(organization.copy(id = id, authorship = authorship)))
    }

    override fun delete(id: Long, caller: Caller): Outcome<OrganizationDeletion> {
        organizations.findById(id) ?: return notFound(id)
        return Outcome.Success(
            transactions.inTransaction {
                val unlinkedContacts = contacts.clearOrganization(id)
                val unlinkedDeals = deals.clearOrganization(id)
                organizations.deleteById(id)
                OrganizationDeletion(unlinkedContacts, unlinkedDeals)
            },
        )
    }

    private fun notFound(id: Long) = Outcome.NotFound("Organization $id was not found.")
}
