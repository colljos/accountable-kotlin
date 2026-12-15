package com.accountable.adapter.inbound.http

import com.accountable.application.port.inbound.Outcome
import jakarta.servlet.http.HttpServletRequest
import jakarta.servlet.http.HttpServletResponse
import kotlinx.serialization.json.Json
import org.springframework.http.HttpStatus
import org.springframework.http.MediaType
import org.springframework.http.ResponseEntity
import org.springframework.http.converter.HttpMessageNotReadableException
import org.springframework.security.core.AuthenticationException
import org.springframework.security.oauth2.server.resource.web.BearerTokenAuthenticationEntryPoint
import org.springframework.security.web.AuthenticationEntryPoint
import org.springframework.web.bind.annotation.ExceptionHandler
import org.springframework.web.bind.annotation.RestControllerAdvice
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException

class ApiException(val status: HttpStatus, val error: ApiErrorDto) : RuntimeException(error.message)

val SIGN_IN_REQUIRED = ApiErrorDto("Sign in to continue.", emptyMap(), emptyList())

fun timeZoneRequired(): ApiException = ApiException(
    HttpStatus.BAD_REQUEST,
    ApiErrorDto("Send your time zone in the X-Time-Zone header, such as America/New_York.", emptyMap(), emptyList()),
)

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

/**
 * Answers an API request without a valid access token: 401 with the usual error body, which makes the browser
 * show the sign-in screen, and the `WWW-Authenticate` header that says why.
 */
class SignInRequired : AuthenticationEntryPoint {
    private val bearerChallenge = BearerTokenAuthenticationEntryPoint()

    override fun commence(
        request: HttpServletRequest,
        response: HttpServletResponse,
        exception: AuthenticationException,
    ) {
        bearerChallenge.commence(request, response, exception)
        response.contentType = MediaType.APPLICATION_JSON_VALUE
        response.writer.write(Json.encodeToString(ApiErrorDto.serializer(), SIGN_IN_REQUIRED))
    }
}
