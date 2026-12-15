package com.accountable.application.usecase

import com.accountable.application.port.inbound.DealSummary
import com.accountable.application.port.outbound.ContactRepository
import com.accountable.application.port.outbound.OrganizationRepository
import com.accountable.domain.model.Deal
import kotlinx.datetime.LocalDate

/** Adds the organization and main-contact names, the overdue flag and who added it, which every deal listing shows. */
class DealSummaries(
    private val organizations: OrganizationRepository,
    private val contacts: ContactRepository,
    private val addedByNames: AddedByNames,
) {
    /** A deal is overdue once [today], in the time zone of the person asking, is past its close date. */
    fun summarize(deals: List<Deal>, today: LocalDate): List<DealSummary> {
        if (deals.isEmpty()) return emptyList()
        val organizationNames = organizations.findAll().associate { it.id to it.name }
        val contactNames = contacts.findAll().associate { it.id to it.name }
        val addedBy = addedByNames.of(deals.map { it.authorship })
        return deals.map { deal ->
            DealSummary(
                deal = deal,
                organizationName = deal.organizationId?.let(organizationNames::get),
                mainContactName = deal.mainContactId?.let(contactNames::get),
                overdue = deal.isOverdue(today),
                addedBy = addedBy(deal.authorship),
            )
        }
    }

    fun summarize(deal: Deal, today: LocalDate): DealSummary = summarize(listOf(deal), today).single()
}
