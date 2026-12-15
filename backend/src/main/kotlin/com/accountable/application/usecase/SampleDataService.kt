package com.accountable.application.usecase

import com.accountable.application.port.inbound.SampleDataUseCases
import com.accountable.application.port.outbound.ActivityRepository
import com.accountable.application.port.outbound.ContactRepository
import com.accountable.application.port.outbound.DealRepository
import com.accountable.application.port.outbound.OrganizationRepository
import com.accountable.application.port.outbound.SampleDataState
import com.accountable.application.port.outbound.StageChangeRepository
import com.accountable.application.port.outbound.Transactions
import com.accountable.domain.model.ActivitySubject
import kotlinx.datetime.TimeZone

class SampleDataService(
    private val organizations: OrganizationRepository,
    private val contacts: ContactRepository,
    private val deals: DealRepository,
    private val activities: ActivityRepository,
    private val stageChanges: StageChangeRepository,
    private val state: SampleDataState,
    private val transactions: Transactions,
    private val calendar: LocalCalendar,
) : SampleDataUseCases {
    override fun seedIfNew(): Boolean = transactions.inTransaction {
        if (state.isSeeded()) {
            false
        } else {
            load()
            state.markSeeded()
            true
        }
    }

    override fun reset() {
        transactions.inTransaction {
            activities.deleteAll()
            stageChanges.deleteAll()
            deals.deleteAll()
            contacts.deleteAll()
            organizations.deleteAll()
            load()
            state.markSeeded()
        }
    }

    private fun load() {
        // The sample data is dated in UTC, whoever first loads it.
        val data = SampleData.build(calendar.today(TimeZone.UTC), calendar.now(TimeZone.UTC))
        val organizationIds = data.organizations.associate {
            it.name to requireNotNull(organizations.save(it).id)
        }
        val contactIds = data.contacts.associate { sample ->
            val saved = contacts.save(
                sample.contact.copy(organizationId = sample.organization?.let(organizationIds::getValue)),
            )
            sample.contact.name to requireNotNull(saved.id)
        }
        val positioned = data.deals.groupBy { it.deal.stage }.values.flatMap { column ->
            column.mapIndexed { index, sample -> sample to index }
        }
        val dealIds = positioned.associate { (sample, position) ->
            val saved = deals.save(
                sample.deal.copy(
                    organizationId = sample.organization?.let(organizationIds::getValue),
                    mainContactId = sample.mainContact?.let(contactIds::getValue),
                    position = position,
                ),
            )
            sample.deal.name to requireNotNull(saved.id)
        }
        data.activities.forEach { sample ->
            val subject = when {
                sample.dealName != null -> ActivitySubject.OfDeal(dealIds.getValue(sample.dealName))
                else -> ActivitySubject.OfContact(contactIds.getValue(requireNotNull(sample.contactName)))
            }
            activities.save(sample.activity.copy(subject = subject))
        }
        data.stageChanges.forEach { sample ->
            stageChanges.save(sample.stageChange.copy(dealId = dealIds.getValue(sample.dealName)))
        }
    }
}
