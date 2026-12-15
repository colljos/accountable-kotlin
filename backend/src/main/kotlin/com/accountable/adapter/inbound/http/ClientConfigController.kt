package com.accountable.adapter.inbound.http

import kotlinx.serialization.Serializable
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.RestController

/**
 * What the frontend needs to sign people in: where Supabase Auth is and its publishable key. Both are public, and
 * the page loads them before anyone signs in.
 */
@Serializable
data class ClientConfig(val authUrl: String, val publishableKey: String)

@RestController
class ClientConfigController(private val config: ClientConfig) {
    @GetMapping("/config.json")
    fun config(): ClientConfig = config
}
