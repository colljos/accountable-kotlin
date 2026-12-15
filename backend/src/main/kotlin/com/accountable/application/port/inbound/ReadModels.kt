package com.accountable.application.port.inbound

import com.accountable.domain.model.Activity
import com.accountable.domain.model.Contact
import com.accountable.domain.model.Deal
import com.accountable.domain.model.DealStage
import com.accountable.domain.model.FollowUpStatus
import com.accountable.domain.model.Organization
import com.accountable.domain.model.TimelineEntry
import com.accountable.domain.service.FollowUpCounts
import com.accountable.domain.service.MonthlyWins
import com.accountable.domain.service.PipelineTotals
import com.accountable.domain.service.StageTotal
import kotlinx.datetime.LocalDate

// Each `addedBy` is the name to show as who added the record: the person's name, or Sample data.

data class OrganizationSummary(
    val organization: Organization,
    val contactCount: Int,
    val dealCount: Int,
    val addedBy: String,
)

data class OrganizationDetail(
    val summary: OrganizationSummary,
    val contacts: List<ContactSummary>,
    val deals: List<DealSummary>,
)

data class OrganizationDeletion(val unlinkedContacts: Int, val unlinkedDeals: Int)

data class ContactSummary(val contact: Contact, val organizationName: String?, val addedBy: String)

data class ContactDetail(
    val summary: ContactSummary,
    val organization: Organization?,
    val deals: List<DealSummary>,
    val timeline: List<TimelineEntry>,
)

data class ContactDeletion(val deletedActivities: Int)

data class DealSummary(
    val deal: Deal,
    val organizationName: String?,
    val mainContactName: String?,
    val overdue: Boolean,
    val addedBy: String,
)

data class DealDetail(
    val summary: DealSummary,
    val organization: OrganizationSummary?,
    val mainContact: ContactSummary?,
    val timeline: List<TimelineEntry>,
)

data class DealDeletion(val deletedActivities: Int, val deletedStageChanges: Int)

data class PipelineColumn(val stage: DealStage, val deals: List<DealSummary>, val totals: StageTotal)

data class PipelineBoard(val columns: List<PipelineColumn>, val open: PipelineTotals)

enum class SubjectType { CONTACT, DEAL }

data class FollowUp(
    val activity: Activity,
    val status: FollowUpStatus,
    val subjectType: SubjectType,
    val subjectName: String,
    val addedBy: String,
)

data class RecentActivity(
    val entry: TimelineEntry,
    val subjectType: SubjectType,
    val subjectId: Long,
    val subjectName: String,
    val dealValueUsd: Long?,
)

data class Dashboard(
    val today: LocalDate,
    val wonThisMonth: MonthlyWins,
    val openPipeline: PipelineTotals,
    val stageTotals: List<StageTotal>,
    val monthlyWins: List<MonthlyWins>,
    val followUpCounts: FollowUpCounts,
    val followUps: List<FollowUp>,
    val recentActivity: List<RecentActivity>,
)
