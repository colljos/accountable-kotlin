package com.accountable.adapter.inbound.http

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNotEquals

/** The stand-in for Supabase Auth that local test mode uses, answering as Supabase Auth does. */
class LocalAuthIntegrationTest : ApiTestSupport() {
    private fun signIn(email: String = "test.user@example.com", password: String = "accountable-test") = send(
        "POST",
        "/auth/v1/token?grant_type=password",
        """{"email":"$email","password":"$password","gotrue_meta_security":{}}""",
        token = null,
        timeZone = null,
    )

    private fun refresh(refreshToken: String) =
        send("POST", "/auth/v1/token?grant_type=refresh_token", """{"refresh_token":"$refreshToken"}""", token = null)

    @Test
    fun `should sign the test user in with a token the API accepts`() {
        val session = signIn()

        assertEquals(200, session.status)
        assertEquals("bearer", session.body["token_type"].text)
        assertEquals(3600, session.body["expires_in"].int)
        assertEquals("test.user@example.com", session.body["user"]["email"].text)
        assertEquals("Test User", session.body["user"]["user_metadata"]["display_name"].text)
        assertEquals(200, send("GET", "/api/dashboard", token = session.body["access_token"].text).status)
    }

    @Test
    fun `should refresh the session once for each refresh token`() {
        val first = signIn().body

        val second = refresh(first["refresh_token"].text)

        assertEquals(200, second.status)
        assertNotEquals(first["refresh_token"].text, second.body["refresh_token"].text)
        assertEquals(200, send("GET", "/api/dashboard", token = second.body["access_token"].text).status)
        val reused = refresh(first["refresh_token"].text)
        assertEquals(400, reused.status)
        assertEquals("refresh_token_not_found", reused.body["error_code"].text)
    }

    @Test
    fun `should refuse a wrong email or password with Supabase's error shape`() {
        listOf(signIn(password = "wrong-password"), signIn(email = "someone@example.com")).forEach { response ->
            assertEquals(400, response.status)
            assertEquals(400, response.body["code"].int)
            assertEquals("invalid_credentials", response.body["error_code"].text)
            assertEquals("Invalid login credentials", response.body["msg"].text)
        }
    }

    @Test
    fun `should give the signed-in user, and end the session on sign-out`() {
        val session = signIn().body
        val accessToken = session["access_token"].text

        val user = send("GET", "/auth/v1/user", token = accessToken)
        val signOut = send("POST", "/auth/v1/logout?scope=global", token = accessToken)

        assertEquals("test.user@example.com", user.body["email"].text)
        assertEquals(204, signOut.status)
        assertEquals(400, refresh(session["refresh_token"].text).status)
        assertEquals(403, send("GET", "/auth/v1/user", token = "not-a-token").status)
    }
}
