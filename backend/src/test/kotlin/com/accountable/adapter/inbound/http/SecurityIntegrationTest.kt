package com.accountable.adapter.inbound.http

import com.accountable.adapter.inbound.auth.LocalTokens
import com.accountable.adapter.inbound.auth.TestUser
import com.accountable.config.LocalAuthConfiguration
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.beans.factory.annotation.Qualifier
import org.springframework.web.servlet.mvc.method.annotation.RequestMappingHandlerMapping
import kotlin.test.Test
import kotlin.test.assertContains
import kotlin.test.assertEquals
import kotlin.test.assertTrue

class SecurityIntegrationTest : ApiTestSupport() {
    @Autowired
    @Qualifier("requestMappingHandlerMapping")
    private lateinit var handlerMapping: RequestMappingHandlerMapping

    /** Every API route the app maps, with its method, so a new route is checked without changing this test. */
    private val apiRoutes: List<Pair<String, String>> by lazy {
        handlerMapping.handlerMethods.keys.flatMap { mapping ->
            val methods = mapping.methodsCondition.methods.map { it.name }.ifEmpty { listOf("GET") }
            mapping.patternValues.filter { it.startsWith("/api/") }.flatMap { pattern ->
                val path = pattern.replace(Regex("\\{[^}]+}"), "1")
                methods.map { it to path }
            }
        }
    }

    @Test
    fun `should refuse every API route without a token or with a badly signed one`() {
        val forgedToken = LocalTokens().accessToken(TestUser.user)
        assertTrue(apiRoutes.size >= 20, "Expected the app's API routes, found $apiRoutes")

        apiRoutes.forEach { (method, path) ->
            assertEquals(401, send(method, path, body = "{}", token = null).status, "$method $path without a token")
            assertEquals(401, send(method, path, body = "{}", token = forgedToken).status, "$method $path with a forged token")
        }
    }

    @Test
    fun `should explain a refusal with the usual error body`() {
        val response = send("GET", "/api/dashboard", token = null)

        assertEquals(401, response.status)
        assertEquals("Sign in to continue.", response.body["message"].text)
    }

    @Test
    fun `should let a request with a good token through`() {
        assertEquals(200, send("GET", "/api/dashboard").status)
    }

    @Test
    fun `should refuse a route that needs the time zone when it is missing or unknown`() {
        listOf(null, "", "Mars/Olympus_Mons").forEach { zone ->
            val response = send("GET", "/api/dashboard", timeZone = zone)
            assertEquals(400, response.status, "X-Time-Zone: $zone")
            assertContains(response.body["message"].text, "X-Time-Zone")
        }
        assertEquals(200, send("GET", "/api/dashboard", timeZone = "America/Los_Angeles").status)
        assertEquals(200, send("GET", "/api/organizations", timeZone = null).status)
    }

    @Test
    fun `should serve the pages, their addresses and the client settings without a token`() {
        for (path in listOf("/", "/pipeline", "/deals/5", "/organizations/12")) {
            val page = send("GET", path, token = null, timeZone = null)
            assertEquals(200, page.status, path)
            assertContains(page.text, "Accountable test page", message = path)
        }

        val config = send("GET", "/config.json", token = null, timeZone = null)
        assertEquals(200, config.status)
        assertEquals("/auth/v1", config.body["authUrl"].text)
        assertEquals(LocalAuthConfiguration.LOCAL_PUBLISHABLE_KEY, config.body["publishableKey"].text)
    }
}
