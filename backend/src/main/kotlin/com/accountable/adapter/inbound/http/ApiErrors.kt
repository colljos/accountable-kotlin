package com.accountable.adapter.inbound.http

import com.accountable.application.port.inbound.Outcome
import org.springframework.http.HttpStatus
import org.springframework.http.ResponseEntity
import org.springframework.http.converter.HttpMessageNotReadableException
import org.springframework.web.bind.annotation.ExceptionHandler
import org.springframework.web.bind.annotation.RestControllerAdvice
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException

class ApiException(val status: HttpStatus, val error: ApiErrorDto) : RuntimeException(error.message)

fun invalid(fieldErrors: Map<String, String>): ApiException =
    ApiException(HttpStatus.BAD_REQUEST, ApiErrorDto("Check the highlighted fields.", fieldErrors, emptyList()))

/** Returns the successful value, or throws the matching HTTP error for an expected failure. */
fun <T> Outcome<T>.orThrow(): T = when (this) {
    is Outcome.Success -> value
    is Outcome.NotFound -> throw ApiException(HttpStatus.NOT_FOUND, ApiErrorDto(message, emptyMap(), emptyList()))
    is Outcome.Invalid -> throw invalid(errors)
    is Outcome.Blocked -> throw ApiException(
        HttpStatus.CONFLICT,
        ApiErrorDto(message, emptyMap(), blockingDeals.map { it.toDto() }),
    )
}

@RestControllerAdvice
class ApiExceptionHandler {
    @ExceptionHandler(ApiException::class)
    fun handleApiException(exception: ApiException): ResponseEntity<ApiErrorDto> =
        ResponseEntity.status(exception.status).body(exception.error)

    @ExceptionHandler(HttpMessageNotReadableException::class, MethodArgumentTypeMismatchException::class)
    fun handleUnreadableRequest(): ResponseEntity<ApiErrorDto> = ResponseEntity.badRequest().body(
        ApiErrorDto("The request could not be read. Check the values and try again.", emptyMap(), emptyList()),
    )
}
