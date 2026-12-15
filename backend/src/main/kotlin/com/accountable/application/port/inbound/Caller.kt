package com.accountable.application.port.inbound

import com.accountable.domain.model.Person
import kotlinx.datetime.TimeZone

/** Who is asking, from their checked access token, and the time zone their dates are in. */
data class Caller(val person: Person, val timeZone: TimeZone)
