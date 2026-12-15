package com.accountable.domain.service

import com.accountable.domain.model.Authorship
import com.accountable.domain.model.Deal
import com.accountable.domain.model.DealStage
import kotlinx.datetime.LocalDate
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

class PipelineOrderingTest {
    private val today = LocalDate(2026, 12, 9)
    private val closeDate = LocalDate(2027, 1, 15)

    private fun deal(id: Long, stage: DealStage, position: Int, probability: Int = stage.defaultProbability) =
        Deal(id = id, name = "Deal $id", stage = stage, valueUsd = 1_000 * id, probability = probability, closeDate = closeDate, position = position, authorship = Authorship.SAMPLE_DATA)

    private val board = listOf(
        deal(1, DealStage.NEW, 0),
        deal(2, DealStage.NEW, 1),
        deal(3, DealStage.NEW, 2),
        deal(4, DealStage.PROPOSAL, 0, probability = 65),
        deal(5, DealStage.PROPOSAL, 1),
    )

    private fun applied(changes: List<Deal>): List<Deal> {
        val changed = changes.associateBy { it.id }
        return board.map { changed[it.id] ?: it }
    }

    @Test
    fun `should reorder a card within its column without changing its stage or probability`() {
        val changes = PipelineOrdering.move(board, dealId = 3, targetStage = DealStage.NEW, targetIndex = 0, today = today)

        val column = PipelineOrdering.column(applied(changes), DealStage.NEW)

        assertEquals(listOf(3L, 1L, 2L), column.map { it.id })
        assertTrue(column.all { it.stage == DealStage.NEW && it.probability == 10 })
        assertTrue(changes.none { it.stage != DealStage.NEW })
    }

    @Test
    fun `should move a card to another column at the dropped position and apply the stage probability`() {
        val changes = PipelineOrdering.move(board, dealId = 2, targetStage = DealStage.PROPOSAL, targetIndex = 1, today = today)
        val result = applied(changes)

        assertEquals(listOf(4L, 2L, 5L), PipelineOrdering.column(result, DealStage.PROPOSAL).map { it.id })
        assertEquals(listOf(1L, 3L), PipelineOrdering.column(result, DealStage.NEW).map { it.id })
        val moved = result.single { it.id == 2L }
        assertEquals(50, moved.probability)
        assertEquals(closeDate, moved.closeDate)
        assertEquals(65, result.single { it.id == 4L }.probability)
    }

    @Test
    fun `should renumber both affected columns from zero`() {
        val result = applied(PipelineOrdering.move(board, dealId = 1, targetStage = DealStage.PROPOSAL, targetIndex = 0, today = today))

        assertEquals(listOf(0, 1), PipelineOrdering.column(result, DealStage.NEW).map { it.position })
        assertEquals(listOf(0, 1, 2), PipelineOrdering.column(result, DealStage.PROPOSAL).map { it.position })
    }

    @Test
    fun `should record today as the actual close date when a card moves to Won or Lost`() {
        val won = PipelineOrdering.move(board, dealId = 5, targetStage = DealStage.WON, targetIndex = 0, today = today).single { it.id == 5L }
        assertEquals(DealStage.WON, won.stage)
        assertEquals(100, won.probability)
        assertEquals(today, won.closeDate)

        val lost = PipelineOrdering.move(board, dealId = 5, targetStage = DealStage.LOST, targetIndex = 0, today = today).single { it.id == 5L }
        assertEquals(0, lost.probability)
        assertEquals(today, lost.closeDate)
    }

    @Test
    fun `should place a card at the end when the drop index is past the last card`() {
        val result = applied(PipelineOrdering.move(board, dealId = 1, targetStage = DealStage.PROPOSAL, targetIndex = 99, today = today))
        assertEquals(listOf(4L, 5L, 1L), PipelineOrdering.column(result, DealStage.PROPOSAL).map { it.id })
    }

    @Test
    fun `should return only the deals that changed`() {
        val changes = PipelineOrdering.move(board, dealId = 2, targetStage = DealStage.NEW, targetIndex = 1, today = today)
        assertTrue(changes.isEmpty())
    }

    @Test
    fun `should give a new card the next position in its column`() {
        assertEquals(3, PipelineOrdering.nextPosition(board, DealStage.NEW))
        assertEquals(0, PipelineOrdering.nextPosition(board, DealStage.WON))
    }
}
