package com.accountable.adapter.inbound.http

import com.accountable.application.port.inbound.Caller
import com.accountable.domain.model.Person
import com.accountable.domain.model.PersonId
import kotlinx.datetime.IllegalTimeZoneException
import kotlinx.datetime.TimeZone
import org.springframework.context.annotation.Configuration
import org.springframework.core.MethodParameter
import org.springframework.http.HttpStatus
import org.springframework.security.oauth2.jwt.Jwt
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken
import org.springframework.web.bind.support.WebDataBinderFactory
import org.springframework.web.context.request.NativeWebRequest
import org.springframework.web.method.support.HandlerMethodArgumentResolver
import org.springframework.web.method.support.ModelAndViewContainer
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer
import java.util.UUID

const val TIME_ZONE_HEADER = "X-Time-Zone"

/**
 * Gives a controller the [Caller]: the person from the checked access token and the time zone from the
 * `X-Time-Zone` header. Who is asking never comes from the request's body, parameters or other headers.
 */
class CallerArgumentResolver : HandlerMethodArgumentResolver {
    override fun supportsParameter(parameter: MethodParameter): Boolean = parameter.parameterType == Caller::class.java

    override fun resolveArgument(
        parameter: MethodParameter,
        mavContainer: ModelAndViewContainer?,
        webRequest: NativeWebRequest,
        binderFactory: WebDataBinderFactory?,
    ): Caller {
        val token = (webRequest.userPrincipal as? JwtAuthenticationToken)?.token
            ?: throw ApiException(HttpStatus.UNAUTHORIZED, SIGN_IN_REQUIRED)
        return Caller(token.person(), timeZone(webRequest.getHeader(TIME_ZONE_HEADER)))
    }

    private fun timeZone(name: String?): TimeZone {
        if (name.isNullOrBlank()) throw timeZoneRequired()
        return try {
            TimeZone.of(name.trim())
        } catch (_: IllegalTimeZoneException) {
            throw timeZoneRequired()
        }
    }
}

/** The person a Supabase access token describes. Their name is in the token's user metadata, if they have one. */
fun Jwt.person(): Person = Person(
    id = PersonId(UUID.fromString(subject)),
    displayName = getClaimAsMap("user_metadata")?.get("display_name") as? String ?: "",
    email = getClaimAsString("email").orEmpty(),
)

@Configuration(proxyBeanMethods = false)
class CallerArgumentConfiguration : WebMvcConfigurer {
    override fun addArgumentResolvers(resolvers: MutableList<HandlerMethodArgumentResolver>) {
        resolvers.add(CallerArgumentResolver())
    }
}
