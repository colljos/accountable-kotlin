package com.accountable.domain.model

import kotlinx.datetime.LocalDate
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertTrue

class DealTest {
    private val today = LocalDate(2026, 12, 9)
    private fun deal(stage: DealStage = DealStage.NEW, probability: Int = stage.defaultProbability, closeDate: LocalDate = today) =
        Deal(id = 1, name = "Route planning rollout", stage = stage, valueUsd = 32_000, probability = probability, closeDate = closeDate, authorship = Authorship.SAMPLE_DATA)

    @Test
    fun `should use the agreed default probability for each stage`() {
        val defaults = DealStage.entries.associateWith { it.defaultProbability }
        assertEquals(
            mapOf(
                DealStage.NEW to 10,
                DealStage.QUALIFIED to 25,
                DealStage.PROPOSAL to 50,
                DealStage.NEGOTIATION to 75,
                DealStage.WON to 100,
                DealStage.LOST to 0,
            ),
            defaults,
        )
    }

    @Test
    fun `should start a new deal at its stage default probability`() {
        assertEquals(50, Deal(name = "Pilot", stage = DealStage.PROPOSAL, valueUsd = 1_000, closeDate = today, authorship = Authorship.SAMPLE_DATA).probability)
    }

    @Test
    fun `should replace a manual probability with the new stage default when the stage changes`() {
        val moved = deal(DealStage.PROPOSAL, probability = 65).withStage(DealStage.NEGOTIATION)
        assertEquals(DealStage.NEGOTIATION, moved.stage)
        assertEquals(75, moved.probability)
    }

    @Test
    fun `should keep a manual probability while the stage stays the same`() {
        val unchanged = deal(DealStage.PROPOSAL, probability = 65).withStage(DealStage.PROPOSAL)
        assertEquals(65, unchanged.probability)
    }

    @Test
    fun `should treat only open deals past their close date as overdue`() {
        assertTrue(deal(DealStage.NEGOTIATION, closeDate = LocalDate(2026, 12, 8)).isOverdue(today))
        assertFalse(deal(DealStage.NEGOTIATION, closeDate = today).isOverdue(today))
        assertFalse(deal(DealStage.WON, closeDate = LocalDate(2026, 12, 1)).isOverdue(today))
        assertFalse(deal(DealStage.LOST, closeDate = LocalDate(2026, 12, 1)).isOverdue(today))
    }

    @Test
    fun `should reject a missing name, a negative value and a probability outside 0 to 100`() {
        val errors = Deal(name = " ", valueUsd = -1, probability = 101, closeDate = today, authorship = Authorship.SAMPLE_DATA).validate()
        assertEquals(setOf("name", "valueUsd", "probability"), errors.keys)
    }
}
