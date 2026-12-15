package com.accountable.adapter.inbound.http

import com.accountable.application.port.inbound.ContactSummary
import com.accountable.application.port.inbound.DealSummary
import com.accountable.application.port.inbound.OrganizationSummary
import com.accountable.application.port.inbound.SubjectType
import com.accountable.domain.model.Activity
import com.accountable.domain.model.ActivitySubject
import com.accountable.domain.model.ActivityType
import com.accountable.domain.model.ContactStatus
import com.accountable.domain.model.DealStage
import com.accountable.domain.model.FollowUpStatus
import com.accountable.domain.model.TimelineEntry
import com.accountable.domain.service.PipelineTotals
import com.accountable.domain.service.StageTotal
import kotlinx.datetime.LocalDate
import kotlinx.datetime.LocalDateTime
import kotlinx.serialization.Serializable

// Response DTOs have no default values, so every field is always present in the JSON.
// Each `addedBy` is the name to show as who added the record. Requests never carry who added or changed a record:
// that comes from the signed-in person's token.

@Serializable
data class ApiErrorDto(
    val message: String,
    val fieldErrors: Map<String, String>,
    val blockingDeals: List<DealDto>,
)

@Serializable
data class OrganizationRequest(
    val name: String = "",
    val website: String = "",
    val industry: String = "",
    val notes: String = "",
)

@Serializable
data class OrganizationDto(
    val id: Long,
    val name: String,
    val website: String,
    val industry: String,
    val notes: String,
    val contactCount: Int,
    val dealCount: Int,
    val addedBy: String,
)

@Serializable
data class OrganizationDetailDto(
    val organization: OrganizationDto,
    val contacts: List<ContactDto>,
    val deals: List<DealDto>,
)

@Serializable
data class OrganizationDeletionDto(val unlinkedContacts: Int, val unlinkedDeals: Int)

@Serializable
data class ContactRequest(
    val name: String = "",
    val email: String = "",
    val phone: String = "",
    val jobTitle: String = "",
    val organizationId: Long? = null,
    val status: ContactStatus = ContactStatus.LEAD,
)

@Serializable
data class ContactDto(
    val id: Long,
    val name: String,
    val email: String,
    val phone: String,
    val jobTitle: String,
    val organizationId: Long?,
    val organizationName: String?,
    val status: ContactStatus,
    val addedBy: String,
)

@Serializable
data class ContactDetailDto(
    val contact: ContactDto,
    val deals: List<DealDto>,
    val timeline: List<TimelineEntryDto>,
)

@Serializable
data class ContactDeletionDto(val deletedActivities: Int)

@Serializable
data class DealRequest(
    val name: String = "",
    val organizationId: Long? = null,
    val mainContactId: Long? = null,
    val stage: DealStage = DealStage.NEW,
    val valueUsd: Long? = null,
    val probability: Int? = null,
    val closeDate: LocalDate? = null,
)

@Serializable
data class DealDto(
    val id: Long,
    val name: String,
    val organizationId: Long?,
    val organizationName: String?,
    val mainContactId: Long?,
    val mainContactName: String?,
    val stage: DealStage,
    val valueUsd: Long,
    val probability: Int,
    val closeDate: LocalDate,
    val position: Int,
    val overdue: Boolean,
    val addedBy: String,
)

@Serializable
data class DealDetailDto(
    val deal: DealDto,
    val organization: OrganizationDto?,
    val mainContact: ContactDto?,
    val timeline: List<TimelineEntryDto>,
)

@Serializable
data class DealDeletionDto(val deletedActivities: Int, val deletedStageChanges: Int)

@Serializable
data class ActivityRequest(
    val type: ActivityType = ActivityType.NOTE,
    val description: String = "",
    val occurredAt: LocalDateTime? = null,
    val followUpDate: LocalDate? = null,
    val completed: Boolean = false,
    val contactId: Long? = null,
    val dealId: Long? = null,
)

@Serializable
data class ActivityCompletionRequest(val completed: Boolean)

@Serializable
data class ActivityDto(
    val id: Long,
    val type: ActivityType,
    val description: String,
    val occurredAt: LocalDateTime,
    val followUpDate: LocalDate?,
    val completed: Boolean,
    val contactId: Long?,
    val dealId: Long?,
    val addedBy: String,
)

@Serializable
enum class TimelineKind { ACTIVITY, STAGE_CHANGE }

@Serializable
data class TimelineEntryDto(
    val kind: TimelineKind,
    val id: Long,
    val occurredAt: LocalDateTime,
    val description: String,
    val activity: ActivityDto?,
    val fromStage: DealStage?,
    val toStage: DealStage?,
)

@Serializable
data class StageTotalDto(val stage: DealStage, val dealCount: Int, val valueUsd: Long, val expectedRevenueUsd: Long)

@Serializable
data class PipelineTotalsDto(val dealCount: Int, val valueUsd: Long, val expectedRevenueUsd: Long)

@Serializable
data class PipelineColumnDto(
    val stage: DealStage,
    val defaultProbability: Int,
    val deals: List<DealDto>,
    val totals: StageTotalDto,
)

@Serializable
data class PipelineBoardDto(val columns: List<PipelineColumnDto>, val open: PipelineTotalsDto)

@Serializable
data class PipelineMoveRequest(val dealId: Long, val stage: DealStage, val index: Int)

@Serializable
data class MonthlyWinsDto(val month: String, val dealsWon: Int, val revenueUsd: Long)

@Serializable
data class FollowUpCountsDto(val open: Int, val overdue: Int, val dueToday: Int, val upcoming: Int)

@Serializable
data class FollowUpDto(
    val activity: ActivityDto,
    val status: FollowUpStatus,
    val subjectType: SubjectType,
    val subjectName: String,
)

@Serializable
data class RecentActivityDto(
    val entry: TimelineEntryDto,
    val subjectType: SubjectType,
    val subjectId: Long,
    val subjectName: String,
    val dealValueUsd: Long?,
)

@Serializable
data class DashboardDto(
    val today: LocalDate,
    val wonThisMonth: MonthlyWinsDto,
    val openPipeline: PipelineTotalsDto,
    val stageTotals: List<StageTotalDto>,
    val monthlyWins: List<MonthlyWinsDto>,
    val followUpCounts: FollowUpCountsDto,
    val followUps: List<FollowUpDto>,
    val recentActivity: List<RecentActivityDto>,
)

fun OrganizationSummary.toDto() = OrganizationDto(
    id = requireNotNull(organization.id),
    name = organization.name,
    website = organization.website,
    industry = organization.industry,
    notes = organization.notes,
    contactCount = contactCount,
    dealCount = dealCount,
    addedBy = addedBy,
)

fun ContactSummary.toDto() = ContactDto(
    id = requireNotNull(contact.id),
    name = contact.name,
    email = contact.email,
    phone = contact.phone,
    jobTitle = contact.jobTitle,
    organizationId = contact.organizationId,
    organizationName = organizationName,
    status = contact.status,
    addedBy = addedBy,
)

fun DealSummary.toDto() = DealDto(
    id = requireNotNull(deal.id),
    name = deal.name,
    organizationId = deal.organizationId,
    organizationName = organizationName,
    mainContactId = deal.mainContactId,
    mainContactName = mainContactName,
    stage = deal.stage,
    valueUsd = deal.valueUsd,
    probability = deal.probability,
    closeDate = deal.closeDate,
    position = deal.position,
    overdue = overdue,
    addedBy = addedBy,
)

fun TimelineEntry.ActivityEntry.toDto() = activity.toDto(addedBy)

fun Activity.toDto(addedBy: String) = ActivityDto(
    id = requireNotNull(id),
    type = type,
    description = description,
    occurredAt = occurredAt,
    followUpDate = followUpDate,
    completed = completed,
    contactId = (subject as? ActivitySubject.OfContact)?.contactId,
    dealId = (subject as? ActivitySubject.OfDeal)?.dealId,
    addedBy = addedBy,
)

fun TimelineEntry.toDto(): TimelineEntryDto = when (this) {
    is TimelineEntry.ActivityEntry -> TimelineEntryDto(
        kind = TimelineKind.ACTIVITY,
        id = requireNotNull(activity.id),
        occurredAt = occurredAt,
        description = activity.description,
        activity = toDto(),
        fromStage = null,
        toStage = null,
    )
    is TimelineEntry.StageChangeEntry -> TimelineEntryDto(
        kind = TimelineKind.STAGE_CHANGE,
        id = requireNotNull(stageChange.id),
        occurredAt = occurredAt,
        description = stageChange.description,
        activity = null,
        fromStage = stageChange.fromStage,
        toStage = stageChange.toStage,
    )
}

fun StageTotal.toDto() = StageTotalDto(stage, dealCount, valueUsd, expectedRevenueUsd)

fun PipelineTotals.toDto() = PipelineTotalsDto(dealCount, valueUsd, expectedRevenueUsd)
