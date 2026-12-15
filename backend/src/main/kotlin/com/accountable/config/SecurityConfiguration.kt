package com.accountable.config

import com.accountable.adapter.inbound.http.RememberPersonFilter
import com.accountable.adapter.inbound.http.SignInRequired
import com.accountable.application.port.inbound.PersonUseCases
import org.springframework.boot.autoconfigure.condition.ConditionalOnWebApplication
import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration
import org.springframework.security.config.annotation.web.builders.HttpSecurity
import org.springframework.security.config.annotation.web.invoke
import org.springframework.security.config.http.SessionCreationPolicy
import org.springframework.security.oauth2.server.resource.web.authentication.BearerTokenAuthenticationFilter
import org.springframework.security.web.SecurityFilterChain

/**
 * Every `/api` route needs a valid access token, checked by the `JwtDecoder` bean of the mode the app runs in.
 * Nothing else is guarded, so the pages, their files and `/config.json` load and the sign-in screen can show.
 */
@Configuration(proxyBeanMethods = false)
@ConditionalOnWebApplication
class SecurityConfiguration {
    @Bean
    fun apiSecurity(http: HttpSecurity, people: PersonUseCases): SecurityFilterChain {
        val signInRequired = SignInRequired()
        http {
            securityMatcher("/api/**")
            authorizeHttpRequests { authorize(anyRequest, authenticated) }
            oauth2ResourceServer {
                jwt { }
                authenticationEntryPoint = signInRequired
            }
            exceptionHandling { authenticationEntryPoint = signInRequired }
            addFilterAfter<BearerTokenAuthenticationFilter>(RememberPersonFilter(people))
            // Each request carries its token in a header, so there are no sessions and no cookies to forge.
            sessionManagement { sessionCreationPolicy = SessionCreationPolicy.STATELESS }
            csrf { disable() }
        }
        return http.build()
    }
}
