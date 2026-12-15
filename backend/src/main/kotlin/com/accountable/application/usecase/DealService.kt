package com.accountable.application.usecase

import com.accountable.application.port.inbound.Caller
import com.accountable.application.port.inbound.ContactSummary
import com.accountable.application.port.inbound.DealDeletion
import com.accountable.application.port.inbound.DealDetail
import com.accountable.application.port.inbound.DealSummary
import com.accountable.application.port.inbound.DealUseCases
import com.accountable.application.port.inbound.OrganizationSummary
import com.accountable.application.port.inbound.Outcome
import com.accountable.application.port.outbound.ActivityRepository
import com.accountable.application.port.outbound.ContactRepository
import com.accountable.application.port.outbound.DealRepository
import com.accountable.application.port.outbound.OrganizationRepository
import com.accountable.application.port.outbound.StageChangeRepository
import com.accountable.application.port.outbound.Transactions
import com.accountable.domain.model.Authorship
import com.accountable.domain.model.Contact
import com.accountable.domain.model.Deal
import com.accountable.domain.model.Organization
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
    private val addedByNames: AddedByNames,
    private val transactions: Transactions,
    private val calendar: LocalCalendar,
) : DealUseCases {
    override fun list(caller: Caller): List<DealSummary> =
        dealSummaries.summarize(deals.findAll(), calendar.today(caller.timeZone))

    override fun get(id: Long, caller: Caller): Outcome<DealDetail> {
        val deal = deals.findById(id) ?: return notFound(id)
        return Outcome.Success(
            DealDetail(
                summary = dealSummaries.summarize(deal, calendar.today(caller.timeZone)),
                organization = deal.organizationId?.let(organizations::findById)?.let(::summarize),
                mainContact = deal.mainContactId?.let(contacts::findById)?.let(::summarize),
                timeline = TimelineEntry.newestFirst(
                    addedByNames.entries(activities.findByDealId(id)),
                    stageChanges.findByDealId(id),
                ),
            ),
        )
    }

    override fun create(deal: Deal, probability: Int?, caller: Caller): Outcome<DealSummary> {
        val newDeal = deal.copy(
            id = null,
            probability = probability ?: deal.stage.defaultProbability,
            authorship = Authorship.addedBy(caller.person.id),
        )
        val errors = validate(newDeal)
        if (errors.isNotEmpty()) return Outcome.Invalid(errors)
        val saved = transactions.inTransaction {
            deals.save(newDeal.copy(position = PipelineOrdering.nextPosition(deals.findAll(), newDeal.stage)))
        }
        return Outcome.Success(dealSummaries.summarize(saved, calendar.today(caller.timeZone)))
    }

    override fun update(id: Long, deal: Deal, caller: Caller): Outcome<DealSummary> {
        val existing = deals.findById(id) ?: return notFound(id)
        val errors = validate(deal)
        if (errors.isNotEmpty()) return Outcome.Invalid(errors)
        val changed = deal.copy(authorship = existing.authorship.changed(by = caller.person.id))
        val saved = transactions.inTransaction {
            if (changed.stage == existing.stage) {
                deals.save(changed.copy(id = id, position = existing.position))
            } else {
                val moved = changed.copy(stage = existing.stage).withStage(deal.stage)
                val position = PipelineOrdering.nextPosition(deals.findAll(), deal.stage)
                stageChanges.save(
                    StageChange(
                        dealId = id,
                        fromStage = existing.stage,
                        toStage = deal.stage,
                        occurredAt = calendar.now(caller.timeZone),
                    ),
                )
                deals.save(moved.copy(id = id, position = position))
            }
        }
        return Outcome.Success(dealSummaries.summarize(saved, calendar.today(caller.timeZone)))
    }

    override fun delete(id: Long, caller: Caller): Outcome<DealDeletion> {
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

    private fun summarize(organization: Organization) = OrganizationSummary(
        organization = organization,
        contactCount = contacts.findByOrganizationId(requireNotNull(organization.id)).size,
        dealCount = deals.findByOrganizationId(requireNotNull(organization.id)).size,
        addedBy = addedByNames.of(organization.authorship),
    )

    private fun summarize(contact: Contact) = ContactSummary(
        contact,
        contact.organizationId?.let(organizations::findById)?.name,
        addedByNames.of(contact.authorship),
    )

    private fun notFound(id: Long) = Outcome.NotFound("Deal $id was not found.")
}
