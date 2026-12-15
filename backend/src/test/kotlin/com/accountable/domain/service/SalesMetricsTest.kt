package com.accountable.domain.service

import com.accountable.domain.model.Activity
import com.accountable.domain.model.ActivitySubject
import com.accountable.domain.model.ActivityType
import com.accountable.domain.model.Authorship
import com.accountable.domain.model.Deal
import com.accountable.domain.model.DealStage
import kotlinx.datetime.LocalDate
import kotlinx.datetime.LocalDateTime
import kotlin.test.Test
import kotlin.test.assertEquals

class SalesMetricsTest {
    private val today = LocalDate(2026, 12, 9)
    private var nextId = 1L

    private fun deal(stage: DealStage, valueUsd: Long, closeDate: LocalDate = today, probability: Int = stage.defaultProbability) =
        Deal(id = nextId++, name = "Deal $nextId", stage = stage, valueUsd = valueUsd, probability = probability, closeDate = closeDate, authorship = Authorship.SAMPLE_DATA)

    @Test
    fun `should total open pipeline and expected revenue from open stages only`() {
        val deals = listOf(
            deal(DealStage.NEW, 70_000),
            deal(DealStage.QUALIFIED, 92_000),
            deal(DealStage.PROPOSAL, 66_000),
            deal(DealStage.NEGOTIATION, 58_000),
            deal(DealStage.WON, 134_400),
            deal(DealStage.LOST, 78_000),
        )

        val open = SalesMetrics.openPipeline(deals)

        assertEquals(PipelineTotals(dealCount = 4, valueUsd = 286_000, expectedRevenueUsd = 106_500), open)
    }

    @Test
    fun `should weight each deal by its own probability, including manual probabilities`() {
        val deals = listOf(deal(DealStage.PROPOSAL, 10_000, probability = 65), deal(DealStage.NEW, 1_000))
        assertEquals(6_600, SalesMetrics.openPipeline(deals).expectedRevenueUsd)
    }

    @Test
    fun `should round expected revenue to the nearest dollar only once`() {
        // 3 × ($1,001 × 25%) = $750.75, which rounds to $751; rounding each deal first would give $750.
        val deals = List(3) { deal(DealStage.QUALIFIED, 1_001) }
        assertEquals(751, SalesMetrics.openPipeline(deals).expectedRevenueUsd)
    }

    @Test
    fun `should total the value currently assigned to every stage`() {
        val deals = listOf(deal(DealStage.NEW, 5_000), deal(DealStage.NEW, 7_000), deal(DealStage.LOST, 3_000))

        val totals = SalesMetrics.stageTotals(deals).associateBy { it.stage }

        assertEquals(DealStage.entries.toList(), SalesMetrics.stageTotals(deals).map { it.stage })
        assertEquals(StageTotal(DealStage.NEW, 2, 12_000, 1_200), totals[DealStage.NEW])
        assertEquals(StageTotal(DealStage.LOST, 1, 3_000, 0), totals[DealStage.LOST])
        assertEquals(StageTotal(DealStage.WON, 0, 0, 0), totals[DealStage.WON])
    }

    @Test
    fun `should count won deals by the local calendar month of their close date over the trailing 12 months`() {
        val deals = listOf(
            deal(DealStage.WON, 16_400, LocalDate(2026, 12, 9)),
            deal(DealStage.WON, 22_000, LocalDate(2026, 12, 1)),
            deal(DealStage.WON, 18_500, LocalDate(2026, 11, 30)),
            deal(DealStage.WON, 7_500, LocalDate(2026, 1, 1)),
            deal(DealStage.WON, 9_999, LocalDate(2025, 12, 31)),
            deal(DealStage.LOST, 50_000, LocalDate(2026, 12, 2)),
            deal(DealStage.NEGOTIATION, 40_000, LocalDate(2026, 12, 3)),
        )

        val months = SalesMetrics.monthlyWins(deals, today)

        assertEquals(12, months.size)
        assertEquals("2026-01", months.first().month.toString())
        assertEquals("2026-12", months.last().month.toString())
        assertEquals(MonthlyWins(CalendarMonth(2026, 12), 2, 38_400), months.last())
        assertEquals(MonthlyWins(CalendarMonth(2026, 11), 1, 18_500), months[10])
        assertEquals(MonthlyWins(CalendarMonth(2026, 1), 1, 7_500), months.first())
        assertEquals(MonthlyWins(CalendarMonth(2026, 12), 2, 38_400), SalesMetrics.wonThisMonth(deals, today))
    }

    @Test
    fun `should span the year boundary when the current month is early in the year`() {
        val months = SalesMetrics.monthlyWins(emptyList(), LocalDate(2027, 2, 15))
        assertEquals("2026-03", months.first().month.toString())
        assertEquals("2027-02", months.last().month.toString())
    }

    @Test
    fun `should count open follow-ups by due state and ignore completed ones`() {
        fun followUp(date: LocalDate?, completed: Boolean = false) = Activity(
            id = nextId++,
            type = ActivityType.EMAIL,
            description = "Follow up",
            occurredAt = LocalDateTime(2026, 12, 1, 9, 0),
            followUpDate = date,
            completed = completed,
            subject = ActivitySubject.OfContact(1),
            authorship = Authorship.SAMPLE_DATA,
        )
        val activities = listOf(
            followUp(LocalDate(2026, 12, 7)),
            followUp(LocalDate(2026, 12, 8)),
            followUp(today),
            followUp(LocalDate(2026, 12, 20)),
            followUp(LocalDate(2026, 12, 1), completed = true),
            followUp(null),
        )

        assertEquals(FollowUpCounts(open = 4, overdue = 2, dueToday = 1, upcoming = 1), SalesMetrics.followUpCounts(activities, today))
    }
}
