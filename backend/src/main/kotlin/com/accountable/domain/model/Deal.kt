package com.accountable.domain.model

import kotlinx.datetime.LocalDate

enum class DealStage(val label: String, val defaultProbability: Int, val isOpen: Boolean) {
    NEW("New", 10, true),
    QUALIFIED("Qualified", 25, true),
    PROPOSAL("Proposal", 50, true),
    NEGOTIATION("Negotiation", 75, true),
    WON("Won", 100, false),
    LOST("Lost", 0, false),
}

data class Deal(
    val id: Long? = null,
    val name: String,
    val organizationId: Long? = null,
    val mainContactId: Long? = null,
    val stage: DealStage = DealStage.NEW,
    val valueUsd: Long,
    val probability: Int = stage.defaultProbability,
    val closeDate: LocalDate,
    val position: Int = 0,
) {
    val isOpen: Boolean get() = stage.isOpen

    /** Value × probability, in cents, kept exact so that totals are rounded only once. */
    val weightedValueCents: Long get() = valueUsd * probability

    /** An open deal is overdue once its expected close date has passed. */
    fun isOverdue(today: LocalDate): Boolean = isOpen && closeDate < today

    /** A stage change always applies the new stage's default probability, replacing any manual value. */
    fun withStage(newStage: DealStage): Deal =
        if (newStage == stage) this else copy(stage = newStage, probability = newStage.defaultProbability)

    fun validate(): Map<String, String> = buildMap {
        if (name.isBlank()) put("name", "Enter a name.")
        if (valueUsd < 0) put("valueUsd", "Enter a value of zero or more.")
        if (probability !in 0..100) put("probability", "Enter a probability from 0 to 100.")
    }
}
