package com.accountable.application.usecase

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
import com.accountable.domain.model.Organization

class OrganizationService(
    private val organizations: OrganizationRepository,
    private val contacts: ContactRepository,
    private val deals: DealRepository,
    private val dealSummaries: DealSummaries,
    private val transactions: Transactions,
) : OrganizationUseCases {
    override fun list(): List<OrganizationSummary> {
        val contactCounts = contacts.findAll().groupingBy { it.organizationId }.eachCount()
        val dealCounts = deals.findAll().groupingBy { it.organizationId }.eachCount()
        return organizations.findAll().map {
            OrganizationSummary(it, contactCount = contactCounts[it.id] ?: 0, dealCount = dealCounts[it.id] ?: 0)
        }
    }

    override fun get(id: Long): Outcome<OrganizationDetail> {
        val organization = organizations.findById(id) ?: return notFound(id)
        val linkedContacts = contacts.findByOrganizationId(id)
            .sortedBy { it.name.lowercase() }
            .map { ContactSummary(it, organization.name) }
        val linkedDeals = dealSummaries.summarize(deals.findByOrganizationId(id).sortedBy { it.closeDate })
        return Outcome.Success(OrganizationDetail(organization, linkedContacts, linkedDeals))
    }

    override fun create(organization: Organization): Outcome<Organization> {
        val errors = organization.validate()
        if (errors.isNotEmpty()) return Outcome.Invalid(errors)
        return Outcome.Success(organizations.save(organization.copy(id = null)))
    }

    override fun update(id: Long, organization: Organization): Outcome<Organization> {
        organizations.findById(id) ?: return notFound(id)
        val errors = organization.validate()
        if (errors.isNotEmpty()) return Outcome.Invalid(errors)
        return Outcome.Success(organizations.save(organization.copy(id = id)))
    }

    override fun delete(id: Long): Outcome<OrganizationDeletion> {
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
