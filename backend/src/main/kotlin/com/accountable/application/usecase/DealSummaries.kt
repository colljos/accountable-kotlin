package com.accountable.application.usecase

import com.accountable.application.port.inbound.DealSummary
import com.accountable.application.port.outbound.ContactRepository
import com.accountable.application.port.outbound.OrganizationRepository
import com.accountable.domain.model.Deal

/** Adds the organization and main-contact names and the overdue flag that every deal listing shows. */
class DealSummaries(
    private val organizations: OrganizationRepository,
    private val contacts: ContactRepository,
    private val calendar: LocalCalendar,
) {
    fun summarize(deals: List<Deal>): List<DealSummary> {
        if (deals.isEmpty()) return emptyList()
        val organizationNames = organizations.findAll().associate { it.id to it.name }
        val contactNames = contacts.findAll().associate { it.id to it.name }
        val today = calendar.today()
        return deals.map { deal ->
            DealSummary(
                deal = deal,
                organizationName = deal.organizationId?.let(organizationNames::get),
                mainContactName = deal.mainContactId?.let(contactNames::get),
                overdue = deal.isOverdue(today),
            )
        }
    }

    fun summarize(deal: Deal): DealSummary = summarize(listOf(deal)).single()
}
