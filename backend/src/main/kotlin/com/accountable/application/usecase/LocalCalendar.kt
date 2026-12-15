package com.accountable.application.usecase

import kotlinx.datetime.LocalDate
import kotlinx.datetime.LocalDateTime
import kotlinx.datetime.LocalTime
import kotlinx.datetime.TimeZone
import kotlinx.datetime.toLocalDateTime
import kotlinx.datetime.todayIn
import kotlin.time.Clock

/** Local dates and times in a given time zone. Business rules use the local calendar days of the person asking. */
class LocalCalendar(private val clock: Clock) {
    fun today(zone: TimeZone): LocalDate = clock.todayIn(zone)

    /** The current local time, to the second. */
    fun now(zone: TimeZone): LocalDateTime = clock.now().toLocalDateTime(zone).let {
        LocalDateTime(it.date, LocalTime(it.hour, it.minute, it.second))
    }
}
