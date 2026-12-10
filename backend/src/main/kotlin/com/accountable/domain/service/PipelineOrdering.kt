package com.accountable.domain.service

import com.accountable.domain.model.Deal
import com.accountable.domain.model.DealStage
import kotlinx.datetime.LocalDate

/** Keeps the order of cards on the pipeline board. Each stage column is numbered from zero. */
object PipelineOrdering {
    private val BOARD_ORDER: Comparator<Deal> = compareBy<Deal> { it.position }.thenBy { it.id ?: Long.MAX_VALUE }

    fun column(deals: List<Deal>, stage: DealStage): List<Deal> =
        deals.filter { it.stage == stage }.sortedWith(BOARD_ORDER)

    fun nextPosition(deals: List<Deal>, stage: DealStage): Int =
        (deals.filter { it.stage == stage }.maxOfOrNull { it.position } ?: -1) + 1

    /**
     * Places the deal at [targetIndex] in the [targetStage] column and renumbers the affected columns.
     * Moving into another stage applies that stage's probability, and moving into Won or Lost records
     * [today] as the actual close date. Returns only the deals whose stage, probability or position changed.
     */
    fun move(deals: List<Deal>, dealId: Long, targetStage: DealStage, targetIndex: Int, today: LocalDate): List<Deal> {
        val moving = requireNotNull(deals.find { it.id == dealId }) { "Deal $dealId is not on the board" }
        val stageChanged = moving.stage != targetStage
        val source = column(deals, moving.stage).filter { it.id != dealId }
        val target = if (stageChanged) column(deals, targetStage) else source
        val moved = moving.withStage(targetStage).let {
            if (stageChanged && !targetStage.isOpen) it.copy(closeDate = today) else it
        }
        val reorderedTarget = target.toMutableList().apply {
            add(targetIndex.coerceIn(0, target.size), moved)
        }
        val renumbered = renumber(reorderedTarget) + if (stageChanged) renumber(source) else emptyList()
        val original = deals.associateBy { it.id }
        return renumbered.filter { it != original[it.id] }
    }

    private fun renumber(column: List<Deal>): List<Deal> =
        column.mapIndexed { index, deal -> deal.copy(position = index) }
}
