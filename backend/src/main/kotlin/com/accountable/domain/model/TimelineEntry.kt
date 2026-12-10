package com.accountable.domain.model

import kotlinx.datetime.LocalDateTime

/** An item in a contact's or deal's history: a logged activity or an automatic stage change. */
sealed interface TimelineEntry {
    val occurredAt: LocalDateTime
    val sequence: Long

    data class ActivityEntry(val activity: Activity) : TimelineEntry {
        override val occurredAt: LocalDateTime get() = activity.occurredAt
        override val sequence: Long get() = activity.id ?: 0
    }

    data class StageChangeEntry(val stageChange: StageChange) : TimelineEntry {
        override val occurredAt: LocalDateTime get() = stageChange.occurredAt
        override val sequence: Long get() = stageChange.id ?: 0
    }

    companion object {
        private val NEWEST_FIRST: Comparator<TimelineEntry> =
            compareByDescending<TimelineEntry> { it.occurredAt }
                .thenByDescending { it.sequence }

        fun newestFirst(
            activities: List<Activity>,
            stageChanges: List<StageChange> = emptyList(),
        ): List<TimelineEntry> =
            (activities.map(::ActivityEntry) + stageChanges.map(::StageChangeEntry)).sortedWith(NEWEST_FIRST)
    }
}
