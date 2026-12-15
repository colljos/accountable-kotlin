package com.accountable.adapter.inbound.http

import com.accountable.application.port.inbound.PersonUseCases
import jakarta.servlet.FilterChain
import jakarta.servlet.http.HttpServletRequest
import jakarta.servlet.http.HttpServletResponse
import org.springframework.security.core.context.SecurityContextHolder
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken
import org.springframework.web.filter.OncePerRequestFilter

/**
 * Runs once sign-in is checked and remembers the person from the token, so they exist before anything they add
 * points to them, and a name changed in Supabase shows on their records.
 */
class RememberPersonFilter(private val people: PersonUseCases) : OncePerRequestFilter() {
    override fun doFilterInternal(request: HttpServletRequest, response: HttpServletResponse, chain: FilterChain) {
        (SecurityContextHolder.getContext().authentication as? JwtAuthenticationToken)
            ?.let { people.remember(it.token.person()) }
        chain.doFilter(request, response)
    }
}
