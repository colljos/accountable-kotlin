package com.accountable.application.usecase

import com.accountable.application.port.inbound.ContactSummary
import com.accountable.application.port.inbound.DealDeletion
import com.accountable.application.port.inbound.DealDetail
import com.accountable.application.port.inbound.DealSummary
import com.accountable.application.port.inbound.DealUseCases
import com.accountable.application.port.inbound.Outcome
import com.accountable.application.port.outbound.ActivityRepository
import com.accountable.application.port.outbound.ContactRepository
import com.accountable.application.port.outbound.DealRepository
import com.accountable.application.port.outbound.OrganizationRepository
import com.accountable.application.port.outbound.StageChangeRepository
import com.accountable.application.port.outbound.Transactions
import com.accountable.domain.model.Deal
import com.accountable.domain.model.StageChange
import com.accountable.domain.model.TimelineEntry
import com.accountable.domain.service.PipelineOrdering

class DealService(
    private val deals: DealRepository,
    private val organizations: OrganizationRepository,
    private val contacts: ContactRepository,
    private val activities: ActivityRepository,
    private val stageChanges: StageChangeRepository,
    private val dealSummaries: DealSummaries,
    private val transactions: Transactions,
    private val calendar: LocalCalendar,
) : DealUseCases {
    override fun list(): List<DealSummary> = dealSummaries.summarize(deals.findAll())

    override fun get(id: Long): Outcome<DealDetail> {
        val deal = deals.findById(id) ?: return notFound(id)
        return Outcome.Success(
            DealDetail(
                summary = dealSummaries.summarize(deal),
                organization = deal.organizationId?.let(organizations::findById),
                mainContact = deal.mainContactId?.let(contacts::findById)?.let { contact ->
                    ContactSummary(contact, contact.organizationId?.let(organizations::findById)?.name)
                },
                timeline = TimelineEntry.newestFirst(activities.findByDealId(id), stageChanges.findByDealId(id)),
            ),
        )
    }

    override fun create(deal: Deal, probability: Int?): Outcome<DealSummary> {
        val newDeal = deal.copy(id = null, probability = probability ?: deal.stage.defaultProbability)
        val errors = validate(newDeal)
        if (errors.isNotEmpty()) return Outcome.Invalid(errors)
        val saved = transactions.inTransaction {
            deals.save(newDeal.copy(position = PipelineOrdering.nextPosition(deals.findAll(), newDeal.stage)))
        }
        return Outcome.Success(dealSummaries.summarize(saved))
    }

    override fun update(id: Long, deal: Deal): Outcome<DealSummary> {
        val existing = deals.findById(id) ?: return notFound(id)
        val errors = validate(deal)
        if (errors.isNotEmpty()) return Outcome.Invalid(errors)
        val saved = transactions.inTransaction {
            if (deal.stage == existing.stage) {
                deals.save(deal.copy(id = id, position = existing.position))
            } else {
                val moved = deal.copy(stage = existing.stage).withStage(deal.stage)
                val position = PipelineOrdering.nextPosition(deals.findAll(), deal.stage)
                stageChanges.save(
                    StageChange(
                        dealId = id,
                        fromStage = existing.stage,
                        toStage = deal.stage,
                        occurredAt = calendar.now(),
                    ),
                )
                deals.save(moved.copy(id = id, position = position))
            }
        }
        return Outcome.Success(dealSummaries.summarize(saved))
    }

    override fun delete(id: Long): Outcome<DealDeletion> {
        deals.findById(id) ?: return notFound(id)
        return Outcome.Success(
            transactions.inTransaction {
                val deletedActivities = activities.deleteByDealId(id)
                val deletedStageChanges = stageChanges.deleteByDealId(id)
                deals.deleteById(id)
                DealDeletion(deletedActivities, deletedStageChanges)
            },
        )
    }

    private fun validate(deal: Deal): Map<String, String> = deal.validate() + buildMap {
        val organizationId = deal.organizationId
        if (organizationId != null && organizations.findById(organizationId) == null) {
            put("organizationId", "Choose an existing organization.")
        }
        val mainContactId = deal.mainContactId
        if (mainContactId != null && contacts.findById(mainContactId) == null) {
            put("mainContactId", "Choose an existing contact.")
        }
    }

    private fun notFound(id: Long) = Outcome.NotFound("Deal $id was not found.")
}
