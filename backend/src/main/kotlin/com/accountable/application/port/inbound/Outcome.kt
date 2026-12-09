package com.accountable.application.port.inbound

/** The result of a use case. Expected failures are values rather than exceptions. */
sealed interface Outcome<out T> {
    data class Success<out T>(val value: T) : Outcome<T>

    data class NotFound(val message: String) : Outcome<Nothing>

    data class Invalid(val errors: Map<String, String>) : Outcome<Nothing>

    /** The change is not allowed while other records depend on it. */
    data class Blocked(val message: String, val blockingDeals: List<DealSummary>) : Outcome<Nothing>
}
