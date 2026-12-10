package com.accountable.domain.service

import com.accountable.domain.model.Activity
import com.accountable.domain.model.Deal
import com.accountable.domain.model.DealStage
import com.accountable.domain.model.FollowUpStatus
import kotlinx.datetime.LocalDate

private const val MONTHS_PER_YEAR = 12

data class PipelineTotals(val dealCount: Int, val valueUsd: Long, val expectedRevenueUsd: Long)

data class StageTotal(val stage: DealStage, val dealCount: Int, val valueUsd: Long, val expectedRevenueUsd: Long)

data class CalendarMonth(val year: Int, val month: Int) {
    init {
        require(month in 1..MONTHS_PER_YEAR) { "Month must be from 1 to 12" }
    }

    fun contains(date: LocalDate): Boolean = date.year == year && date.month.ordinal + 1 == month

    fun minusMonths(count: Int): CalendarMonth {
        val index = year * MONTHS_PER_YEAR + (month - 1) - count
        return CalendarMonth(
            Math.floorDiv(index, MONTHS_PER_YEAR),
            Math.floorMod(index, MONTHS_PER_YEAR) + 1,
        )
    }

    override fun toString(): String = "%04d-%02d".format(year, month)

    companion object {
        fun of(date: LocalDate): CalendarMonth = CalendarMonth(date.year, date.month.ordinal + 1)
    }
}

data class MonthlyWins(val month: CalendarMonth, val dealsWon: Int, val revenueUsd: Long)

data class FollowUpCounts(val open: Int, val overdue: Int, val dueToday: Int, val upcoming: Int)

/** The dashboard and pipeline figures, calculated from saved deals and activities. */
object SalesMetrics {
    const val TRAILING_MONTHS = MONTHS_PER_YEAR
    private const val CENTS_PER_DOLLAR = 100
    private const val HALF_DOLLAR_CENTS = 50

    fun totals(deals: List<Deal>): PipelineTotals = PipelineTotals(
        dealCount = deals.size,
        valueUsd = deals.sumOf { it.valueUsd },
        expectedRevenueUsd = roundCentsToDollars(deals.sumOf { it.weightedValueCents }),
    )

    /** Open pipeline: New, Qualified, Proposal and Negotiation. Won and Lost never count towards it. */
    fun openPipeline(deals: List<Deal>): PipelineTotals = totals(deals.filter { it.isOpen })

    fun stageTotals(deals: List<Deal>): List<StageTotal> = DealStage.entries.map { stage ->
        val totals = totals(deals.filter { it.stage == stage })
        StageTotal(stage, totals.dealCount, totals.valueUsd, totals.expectedRevenueUsd)
    }

    /** Deals won by local calendar month of their close date, oldest month first, ending with the current month. */
    fun monthlyWins(deals: List<Deal>, today: LocalDate, months: Int = TRAILING_MONTHS): List<MonthlyWins> {
        val currentMonth = CalendarMonth.of(today)
        val won = deals.filter { it.stage == DealStage.WON }
        return (months - 1 downTo 0).map { offset ->
            val month = currentMonth.minusMonths(offset)
            val wonInMonth = won.filter { month.contains(it.closeDate) }
            MonthlyWins(month, wonInMonth.size, wonInMonth.sumOf { it.valueUsd })
        }
    }

    fun wonThisMonth(deals: List<Deal>, today: LocalDate): MonthlyWins = monthlyWins(deals, today, months = 1).single()

    fun followUpCounts(activities: List<Activity>, today: LocalDate): FollowUpCounts {
        val statuses = activities.mapNotNull { it.followUpStatus(today) }
        return FollowUpCounts(
            open = statuses.size,
            overdue = statuses.count { it == FollowUpStatus.OVERDUE },
            dueToday = statuses.count { it == FollowUpStatus.DUE_TODAY },
            upcoming = statuses.count { it == FollowUpStatus.UPCOMING },
        )
    }

    private fun roundCentsToDollars(cents: Long): Long =
        Math.floorDiv(cents + HALF_DOLLAR_CENTS, CENTS_PER_DOLLAR)
}
