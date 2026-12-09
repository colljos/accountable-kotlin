package com.accountable.domain.model

import kotlinx.datetime.LocalDateTime

data class StageChange(
    val id: Long? = null,
    val dealId: Long,
    val fromStage: DealStage,
    val toStage: DealStage,
    val occurredAt: LocalDateTime,
) {
    val description: String get() = "Moved from ${fromStage.label} to ${toStage.label}"
}
