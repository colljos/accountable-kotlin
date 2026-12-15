package com.accountable.application.usecase

import com.accountable.application.port.inbound.Caller
import com.accountable.application.port.inbound.Dashboard
import com.accountable.application.port.inbound.DashboardUseCases
import com.accountable.application.port.inbound.FollowUp
import com.accountable.application.port.inbound.RecentActivity
import com.accountable.application.port.inbound.SubjectType
import com.accountable.application.port.outbound.ActivityRepository
import com.accountable.application.port.outbound.ContactRepository
import com.accountable.application.port.outbound.DealRepository
import com.accountable.application.port.outbound.StageChangeRepository
import com.accountable.domain.model.ActivitySubject
import com.accountable.domain.model.Deal
import com.accountable.domain.model.TimelineEntry
import com.accountable.domain.service.SalesMetrics

class DashboardService(
    private val deals: DealRepository,
    private val contacts: ContactRepository,
    private val activities: ActivityRepository,
    private val stageChanges: StageChangeRepository,
    private val addedByNames: AddedByNames,
    private val calendar: LocalCalendar,
) : DashboardUseCases {
    override fun dashboard(caller: Caller): Dashboard {
        val today = calendar.today(caller.timeZone)
        val allDeals = deals.findAll()
        val dealsById = allDeals.associateBy { it.id }
        val contactNames = contacts.findAll().associate { it.id to it.name }
        val openFollowUps = activities.findOpenFollowUps()
        val monthlyWins = SalesMetrics.monthlyWins(allDeals, today)

        fun subjectOf(subject: ActivitySubject): Triple<SubjectType, Long, String> = when (subject) {
            is ActivitySubject.OfContact ->
                Triple(SubjectType.CONTACT, subject.contactId, contactNames[subject.contactId].orEmpty())
            is ActivitySubject.OfDeal ->
                Triple(SubjectType.DEAL, subject.dealId, dealsById[subject.dealId]?.name.orEmpty())
        }

        val followUps = addedByNames
            .entries(openFollowUps.sortedWith(compareBy({ it.followUpDate }, { it.occurredAt })))
            .map { (activity, addedBy) ->
                val (type, _, name) = subjectOf(activity.subject)
                FollowUp(activity, requireNotNull(activity.followUpStatus(today)), type, name, addedBy)
            }

        val recentActivity = TimelineEntry
            .newestFirst(
                addedByNames.entries(activities.findRecent(RECENT_LIMIT)),
                stageChanges.findRecent(RECENT_LIMIT),
            )
            .take(RECENT_LIMIT)
            .map { entry ->
                when (entry) {
                    is TimelineEntry.ActivityEntry -> {
                        val (type, id, name) = subjectOf(entry.activity.subject)
                        val dealValue = if (type == SubjectType.DEAL) dealsById[id]?.valueUsd else null
                        RecentActivity(entry, type, id, name, dealValue)
                    }
                    is TimelineEntry.StageChangeEntry -> {
                        val deal: Deal? = dealsById[entry.stageChange.dealId]
                        RecentActivity(
                            entry,
                            SubjectType.DEAL,
                            entry.stageChange.dealId,
                            deal?.name.orEmpty(),
                            deal?.valueUsd,
                        )
                    }
                }
            }

        return Dashboard(
            today = today,
            wonThisMonth = monthlyWins.last(),
            openPipeline = SalesMetrics.openPipeline(allDeals),
            stageTotals = SalesMetrics.stageTotals(allDeals),
            monthlyWins = monthlyWins,
            followUpCounts = SalesMetrics.followUpCounts(openFollowUps, today),
            followUps = followUps,
            recentActivity = recentActivity,
        )
    }

    private companion object {
        const val RECENT_LIMIT = 8
    }
}
