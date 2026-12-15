package com.accountable.domain.model

import kotlinx.datetime.LocalDate

private const val NEW_DEFAULT_PROBABILITY = 10
private const val QUALIFIED_DEFAULT_PROBABILITY = 25
private const val PROPOSAL_DEFAULT_PROBABILITY = 50
private const val NEGOTIATION_DEFAULT_PROBABILITY = 75
private const val WON_DEFAULT_PROBABILITY = 100
private const val MIN_PROBABILITY = 0
private const val MAX_PROBABILITY = WON_DEFAULT_PROBABILITY

enum class DealStage(val label: String, val defaultProbability: Int, val isOpen: Boolean) {
    NEW("New", NEW_DEFAULT_PROBABILITY, true),
    QUALIFIED("Qualified", QUALIFIED_DEFAULT_PROBABILITY, true),
    PROPOSAL("Proposal", PROPOSAL_DEFAULT_PROBABILITY, true),
    NEGOTIATION("Negotiation", NEGOTIATION_DEFAULT_PROBABILITY, true),
    WON("Won", WON_DEFAULT_PROBABILITY, false),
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
    val authorship: Authorship,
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
        if (probability !in MIN_PROBABILITY..MAX_PROBABILITY) {
            put("probability", "Enter a probability from 0 to 100.")
        }
    }
}
