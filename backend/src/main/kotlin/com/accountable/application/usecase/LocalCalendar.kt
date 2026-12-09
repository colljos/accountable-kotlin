package com.accountable.application.usecase

import kotlinx.datetime.LocalDate
import kotlinx.datetime.LocalDateTime
import kotlinx.datetime.LocalTime
import kotlinx.datetime.TimeZone
import kotlinx.datetime.toLocalDateTime
import kotlinx.datetime.todayIn
import kotlin.time.Clock

/** The computer's local dates and times. Business rules use local calendar days. */
class LocalCalendar(private val clock: Clock, private val timeZone: TimeZone) {
    fun today(): LocalDate = clock.todayIn(timeZone)

    /** The current local time, to the second. */
    fun now(): LocalDateTime = clock.now().toLocalDateTime(timeZone).let {
        LocalDateTime(it.date, LocalTime(it.hour, it.minute, it.second))
    }
}
