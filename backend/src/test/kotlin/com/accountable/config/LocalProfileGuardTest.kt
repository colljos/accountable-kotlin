package com.accountable.config

import com.accountable.LOCAL_PROFILE
import com.accountable.adapter.inbound.auth.LocalAuthController
import com.accountable.adapter.inbound.auth.LocalTokens
import com.accountable.adapter.inbound.cli.SampleDataRunner
import com.accountable.application.port.inbound.SampleDataUseCases
import org.springframework.boot.DefaultApplicationArguments
import org.springframework.boot.test.context.runner.ApplicationContextRunner
import org.springframework.context.support.GenericApplicationContext
import kotlin.test.Test
import kotlin.test.assertContains
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertNull
import kotlin.test.assertTrue

/** Test mode must never reach the deployed app, and resetting the data must never reach Supabase. */
class LocalProfileGuardTest {
    private val testModeParts = ApplicationContextRunner()
        .withUserConfiguration(LocalAuthConfiguration::class.java, LocalAuthController::class.java)
    private val localMode = testModeParts.withPropertyValues("spring.profiles.active=$LOCAL_PROFILE")

    @Test
    fun `should leave out the stand-in sign-in and its key outside local test mode`() {
        testModeParts
            .withPropertyValues("spring.datasource.url=jdbc:postgresql://db.example.com:5432/postgres")
            .run { context ->
                assertNull(context.startupFailure)
                assertTrue(context.getBeanNamesForType(LocalAuthController::class.java).isEmpty())
                assertTrue(context.getBeanNamesForType(LocalTokens::class.java).isEmpty())
            }
    }

    @Test
    fun `should refuse to start local test mode with a Postgres database`() {
        localMode
            .withPropertyValues("spring.datasource.url=jdbc:postgresql://db.example.com:5432/postgres")
            .run { context ->
                val failure = requireNotNull(context.startupFailure)
                assertContains(failure.message.orEmpty(), "only on a local H2 database")
            }
    }

    @Test
    fun `should start local test mode with an H2 database`() {
        localMode
            .withPropertyValues("spring.datasource.url=jdbc:h2:mem:guard-test")
            .run { context ->
                assertNull(context.startupFailure)
                assertEquals(1, context.getBeanNamesForType(LocalAuthController::class.java).size)
            }
    }

    @Test
    fun `should refuse the reset modes outside local test mode`() {
        val sampleData = CountingSampleData()

        listOf("reset", "reset-and-exit").forEach { mode ->
            val error = assertFailsWith<IllegalStateException>(mode) { runner(sampleData, mode).run(NO_ARGUMENTS) }
            assertContains(error.message.orEmpty(), "never against Supabase")
        }
        assertEquals(0, sampleData.resets)
    }

    @Test
    fun `should reset the data in local test mode`() {
        val sampleData = CountingSampleData()

        runner(sampleData, "reset", LOCAL_PROFILE).run(NO_ARGUMENTS)

        assertEquals(1, sampleData.resets)
    }

    private fun runner(sampleData: SampleDataUseCases, mode: String, vararg profiles: String): SampleDataRunner {
        val context = GenericApplicationContext().apply { environment.setActiveProfiles(*profiles) }
        return SampleDataRunner(sampleData, context, mode)
    }

    private class CountingSampleData : SampleDataUseCases {
        var resets = 0

        override fun seedIfNew() = false

        override fun reset() {
            resets++
        }
    }

    private companion object {
        val NO_ARGUMENTS = DefaultApplicationArguments()
    }
}
