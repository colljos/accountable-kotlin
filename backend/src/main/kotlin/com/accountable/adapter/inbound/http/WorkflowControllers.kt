package com.accountable.adapter.inbound.http

import com.accountable.application.port.inbound.ActivityUseCases
import com.accountable.application.port.inbound.Caller
import com.accountable.application.port.inbound.DashboardUseCases
import com.accountable.application.port.inbound.PipelineBoard
import com.accountable.application.port.inbound.PipelineUseCases
import com.accountable.domain.model.Activity
import com.accountable.domain.model.ActivitySubject
import com.accountable.domain.model.Authorship
import org.springframework.http.HttpStatus
import org.springframework.http.ResponseEntity
import org.springframework.web.bind.annotation.DeleteMapping
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.PutMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RestController

@RestController
@RequestMapping("/api/activities")
class ActivityController(private val activities: ActivityUseCases) {
    @PostMapping
    fun create(@RequestBody request: ActivityRequest, caller: Caller): ResponseEntity<ActivityDto> =
        ResponseEntity.status(HttpStatus.CREATED)
            .body(activities.create(request.toDomain(caller), caller).orThrow().toDto())

    @PutMapping("/{id}")
    fun update(@PathVariable id: Long, @RequestBody request: ActivityRequest, caller: Caller): ActivityDto =
        activities.update(id, request.toDomain(caller), caller).orThrow().toDto()

    @PutMapping("/{id}/completed")
    fun setCompleted(
        @PathVariable id: Long,
        @RequestBody request: ActivityCompletionRequest,
        caller: Caller,
    ): ActivityDto = activities.setCompleted(id, request.completed, caller).orThrow().toDto()

    @DeleteMapping("/{id}")
    fun delete(@PathVariable id: Long, caller: Caller): ResponseEntity<Unit> {
        activities.delete(id, caller).orThrow()
        return ResponseEntity.noContent().build()
    }

    private fun ActivityRequest.toDomain(caller: Caller): Activity {
        val errors = buildMap {
            if ((contactId == null) == (dealId == null)) put("subject", "Link the activity to one contact or one deal.")
            if (occurredAt == null) put("occurredAt", "Enter when it happened.")
            if (description.isBlank()) put("description", "Enter a description.")
        }
        if (errors.isNotEmpty()) throw invalid(errors)
        val subject = dealId?.let(ActivitySubject::OfDeal) ?: ActivitySubject.OfContact(requireNotNull(contactId))
        return Activity(
            type = type,
            description = description.trim(),
            occurredAt = requireNotNull(occurredAt),
            followUpDate = followUpDate,
            completed = completed,
            subject = subject,
            authorship = Authorship.addedBy(caller.person.id),
        )
    }
}

@RestController
@RequestMapping("/api/pipeline")
class PipelineController(private val pipeline: PipelineUseCases) {
    @GetMapping
    fun board(caller: Caller): PipelineBoardDto = pipeline.board(caller).toDto()

    @PostMapping("/moves")
    fun move(@RequestBody request: PipelineMoveRequest, caller: Caller): PipelineBoardDto =
        pipeline.move(request.dealId, request.stage, request.index, caller).orThrow().toDto()

    private fun PipelineBoard.toDto() = PipelineBoardDto(
        columns = columns.map { column ->
            PipelineColumnDto(
                stage = column.stage,
                defaultProbability = column.stage.defaultProbability,
                deals = column.deals.map { it.toDto() },
                totals = column.totals.toDto(),
            )
        },
        open = open.toDto(),
    )
}

@RestController
@RequestMapping("/api/dashboard")
class DashboardController(private val dashboard: DashboardUseCases) {
    @GetMapping
    fun dashboard(caller: Caller): DashboardDto {
        val data = dashboard.dashboard(caller)
        return DashboardDto(
            today = data.today,
            wonThisMonth = data.wonThisMonth.let { MonthlyWinsDto(it.month.toString(), it.dealsWon, it.revenueUsd) },
            openPipeline = data.openPipeline.toDto(),
            stageTotals = data.stageTotals.map { it.toDto() },
            monthlyWins = data.monthlyWins.map {
                MonthlyWinsDto(it.month.toString(), it.dealsWon, it.revenueUsd)
            },
            followUpCounts = data.followUpCounts.let {
                FollowUpCountsDto(it.open, it.overdue, it.dueToday, it.upcoming)
            },
            followUps = data.followUps.map {
                FollowUpDto(it.activity.toDto(it.addedBy), it.status, it.subjectType, it.subjectName)
            },
            recentActivity = data.recentActivity.map {
                RecentActivityDto(
                    it.entry.toDto(),
                    it.subjectType,
                    it.subjectId,
                    it.subjectName,
                    it.dealValueUsd,
                )
            },
        )
    }
}
