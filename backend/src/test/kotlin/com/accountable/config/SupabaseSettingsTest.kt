package com.accountable.config

import kotlin.test.Test
import kotlin.test.assertContains
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertFalse

class SupabaseSettingsTest {
    private val complete = mapOf(
        "DATABASE_URL" to "postgresql://postgres:secret@db.example.com:5432/postgres",
        "SUPABASE_URL" to "https://abcdefgh.supabase.co/",
        "SUPABASE_PUBLISHABLE_KEY" to "sb_publishable_example",
    )

    @Test
    fun `should read the three settings and give the auth URL`() {
        val settings = SupabaseSettings.read(complete::get)

        assertEquals("https://abcdefgh.supabase.co/auth/v1", settings.authUrl)
        assertEquals("sb_publishable_example", settings.publishableKey)
    }

    @Test
    fun `should give the frontend the auth URL and the publishable key`() {
        val config = SupabaseConfiguration().clientConfig(SupabaseSettings.read(complete::get))

        assertEquals("https://abcdefgh.supabase.co/auth/v1", config.authUrl)
        assertEquals("sb_publishable_example", config.publishableKey)
    }

    @Test
    fun `should name every missing setting`() {
        val error = assertFailsWith<IllegalArgumentException> {
            SupabaseSettings.read(mapOf("SUPABASE_URL" to "https://abcdefgh.supabase.co", "DATABASE_URL" to "  ")::get)
        }

        val message = error.message.orEmpty()
        assertContains(message, "DATABASE_URL, SUPABASE_PUBLISHABLE_KEY")
        assertFalse("SUPABASE_URL" in message)
    }

    @Test
    fun `should keep the settings out of its printed form`() {
        val printed = SupabaseSettings.read(complete::get).toString()

        assertFalse("secret" in printed)
        assertFalse("sb_publishable_example" in printed)
    }
}
