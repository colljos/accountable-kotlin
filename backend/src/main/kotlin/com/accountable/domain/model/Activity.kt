package com.accountable.domain.model

import kotlinx.datetime.LocalDate
import kotlinx.datetime.LocalDateTime

enum class ActivityType { NOTE, CALL, EMAIL }

/** The single contact or deal an activity relates to. */
sealed interface ActivitySubject {
    data class OfContact(val contactId: Long) : ActivitySubject

    data class OfDeal(val dealId: Long) : ActivitySubject
}

enum class FollowUpStatus {
    OVERDUE,
    DUE_TODAY,
    UPCOMING,
    ;

    companion object {
        fun of(followUpDate: LocalDate, today: LocalDate): FollowUpStatus = when {
            followUpDate < today -> OVERDUE
            followUpDate == today -> DUE_TODAY
            else -> UPCOMING
        }
    }
}

data class Activity(
    val id: Long? = null,
    val type: ActivityType,
    val description: String,
    val occurredAt: LocalDateTime,
    val followUpDate: LocalDate? = null,
    val completed: Boolean = false,
    val subject: ActivitySubject,
    val authorship: Authorship,
) {
    val isOpenFollowUp: Boolean get() = followUpDate != null && !completed

    fun followUpStatus(today: LocalDate): FollowUpStatus? =
        followUpDate?.takeIf { !completed }?.let { FollowUpStatus.of(it, today) }

    fun validate(): Map<String, String> = buildMap {
        if (description.isBlank()) put("description", "Enter a description.")
    }
}
