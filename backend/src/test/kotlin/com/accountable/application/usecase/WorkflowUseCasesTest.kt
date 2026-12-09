package com.accountable.application.usecase

import com.accountable.application.port.inbound.Outcome
import com.accountable.application.port.inbound.SubjectType
import com.accountable.domain.model.Activity
import com.accountable.domain.model.ActivitySubject
import com.accountable.domain.model.ActivityType
import com.accountable.domain.model.Deal
import com.accountable.domain.model.DealStage
import com.accountable.domain.model.FollowUpStatus
import com.accountable.domain.model.TimelineEntry
import com.accountable.domain.service.FollowUpCounts
import com.accountable.domain.service.PipelineTotals
import kotlinx.datetime.LocalDate
import kotlinx.datetime.LocalDateTime
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertIs
import kotlin.test.assertTrue

class WorkflowUseCasesTest {
    private val world = TestWorld()
    private val today = LocalDate(2026, 12, 9)

    private fun <T> Outcome<T>.value(): T = assertIs<Outcome.Success<T>>(this).value

    private fun deal(name: String, stage: DealStage, valueUsd: Long, closeDate: LocalDate = LocalDate(2027, 1, 20)) =
        world.dealService.create(Deal(name = name, stage = stage, valueUsd = valueUsd, closeDate = closeDate), null).value().deal

    @Test
    fun `should persist a reorder within a column without recording a stage change`() {
        val first = deal("First", DealStage.NEW, 1_000)
        deal("Second", DealStage.NEW, 2_000)
        val third = deal("Third", DealStage.NEW, 3_000)

        val board = world.pipelineService.move(requireNotNull(third.id), DealStage.NEW, 0).value()

        assertEquals(listOf("Third", "First", "Second"), board.columns.first().deals.map { it.deal.name })
        assertEquals(listOf("Third", "First", "Second"), world.pipelineService.board().columns.first().deals.map { it.deal.name })
        assertTrue(world.stageChanges.findAll().isEmpty())
        assertEquals(10, world.deals.findById(requireNotNull(first.id))?.probability)
    }

    @Test
    fun `should change stage and probability and record history when a card moves column`() {
        val pilot = deal("Pilot", DealStage.PROPOSAL, 10_000)
        world.dealService.update(requireNotNull(pilot.id), pilot.copy(probability = 65)).value()

        val board = world.pipelineService.move(requireNotNull(pilot.id), DealStage.NEGOTIATION, 0).value()

        val moved = board.columns.single { it.stage == DealStage.NEGOTIATION }.deals.single()
        assertEquals(75, moved.deal.probability)
        val change = world.stageChanges.findAll().single()
        assertEquals(DealStage.PROPOSAL to DealStage.NEGOTIATION, change.fromStage to change.toStage)
    }

    @Test
    fun `should update board and column totals as soon as a card moves, excluding Won and Lost`() {
        deal("New one", DealStage.NEW, 10_000)
        val proposal = deal("Proposal one", DealStage.PROPOSAL, 20_000)

        val before = world.pipelineService.board()
        val after = world.pipelineService.move(requireNotNull(proposal.id), DealStage.WON, 0).value()

        assertEquals(PipelineTotals(2, 30_000, 11_000), before.open)
        assertEquals(PipelineTotals(1, 10_000, 1_000), after.open)
        assertEquals(20_000, after.columns.single { it.stage == DealStage.WON }.totals.valueUsd)
        assertEquals(0, after.columns.single { it.stage == DealStage.PROPOSAL }.totals.valueUsd)
    }

    @Test
    fun `should report a not found outcome when moving a missing deal`() {
        assertIs<Outcome.NotFound>(world.pipelineService.move(404, DealStage.WON, 0))
    }

    @Test
    fun `should reflect a deal marked won in this month's won revenue`() {
        val rollout = deal("Route planning rollout", DealStage.NEGOTIATION, 32_000, closeDate = LocalDate(2027, 2, 1))
        val before = world.dashboardService.dashboard()

        world.pipelineService.move(requireNotNull(rollout.id), DealStage.WON, 0).value()
        val after = world.dashboardService.dashboard()

        assertEquals(0, before.wonThisMonth.revenueUsd)
        assertEquals(32_000, after.wonThisMonth.revenueUsd)
        assertEquals(1, after.wonThisMonth.dealsWon)
        assertEquals(PipelineTotals(0, 0, 0), after.openPipeline)
        val recent = after.recentActivity.first()
        assertIs<TimelineEntry.StageChangeEntry>(recent.entry)
        assertEquals("Route planning rollout", recent.subjectName)
        assertEquals(32_000, recent.dealValueUsd)
    }

    @Test
    fun `should list open follow-ups on the dashboard with their due state until completed`() {
        val rollout = deal("Route planning rollout", DealStage.NEGOTIATION, 32_000)
        fun followUp(date: LocalDate, description: String) = world.activityService.create(
            Activity(
                type = ActivityType.EMAIL,
                description = description,
                occurredAt = LocalDateTime(2026, 12, 1, 9, 0),
                followUpDate = date,
                subject = ActivitySubject.OfDeal(requireNotNull(rollout.id)),
            ),
        ).value()
        followUp(LocalDate(2026, 12, 12), "Upcoming")
        val overdue = followUp(LocalDate(2026, 12, 7), "Overdue")
        followUp(today, "Today")

        val dashboard = world.dashboardService.dashboard()

        assertEquals(listOf("Overdue", "Today", "Upcoming"), dashboard.followUps.map { it.activity.description })
        assertEquals(listOf(FollowUpStatus.OVERDUE, FollowUpStatus.DUE_TODAY, FollowUpStatus.UPCOMING), dashboard.followUps.map { it.status })
        assertEquals(SubjectType.DEAL, dashboard.followUps.first().subjectType)
        assertEquals(FollowUpCounts(open = 3, overdue = 1, dueToday = 1, upcoming = 1), dashboard.followUpCounts)

        world.activityService.setCompleted(requireNotNull(overdue.id), true).value()

        val afterCompletion = world.dashboardService.dashboard()
        assertEquals(listOf("Today", "Upcoming"), afterCompletion.followUps.map { it.activity.description })
        assertEquals(0, afterCompletion.followUpCounts.overdue)
    }

    @Test
    fun `should load the sample data only into a new database`() {
        assertTrue(world.sampleDataService.seedIfNew())
        val dealCount = world.deals.findAll().size
        world.deals.deleteAll()

        assertFalse(world.sampleDataService.seedIfNew())
        assertEquals(0, world.deals.findAll().size)
        assertTrue(dealCount > 0)
    }

    @Test
    fun `should reset to sample data that covers every stage, status and follow-up state`() {
        deal("Scratch deal", DealStage.NEW, 1)

        world.sampleDataService.reset()

        val deals = world.deals.findAll()
        assertFalse(deals.any { it.name == "Scratch deal" })
        assertEquals(DealStage.entries.toSet(), deals.map { it.stage }.toSet())
        assertEquals(3, world.contacts.findAll().map { it.status }.toSet().size)
        assertTrue(world.dealService.list().count { it.overdue } >= 2)
        val dashboard = world.dashboardService.dashboard()
        assertEquals(PipelineTotals(14, 286_000, 106_500), dashboard.openPipeline)
        assertEquals(38_400, dashboard.wonThisMonth.revenueUsd)
        assertTrue(dashboard.followUpCounts.overdue >= 2)
        assertTrue(dashboard.followUpCounts.dueToday >= 1)
        assertTrue(dashboard.followUpCounts.upcoming >= 1)
        assertTrue(dashboard.monthlyWins.count { it.dealsWon > 0 } >= 6)
        assertTrue(dashboard.recentActivity.isNotEmpty())
        val now = world.calendar.now()
        assertTrue(world.stageChanges.findAll().all { it.occurredAt <= now })
        assertTrue(deals.filter { !it.isOpen }.all { it.closeDate <= today })
    }
}
