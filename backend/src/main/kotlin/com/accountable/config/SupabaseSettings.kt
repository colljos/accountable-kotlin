package com.accountable.config

import com.accountable.adapter.inbound.http.ClientConfig
import com.zaxxer.hikari.HikariDataSource
import org.springframework.boot.context.properties.ConfigurationProperties
import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration
import org.springframework.context.annotation.Profile
import org.springframework.core.env.Environment
import org.springframework.security.oauth2.jwt.JwtDecoder

/** The three settings that connect Accountable to Supabase. `npm run dev` reads them from `.env`; Render sets them. */
data class SupabaseSettings(val databaseUrl: String, val supabaseUrl: String, val publishableKey: String) {
    /** Where Supabase Auth answers, and the issuer of its tokens. */
    val authUrl: String get() = "${supabaseUrl.trimEnd('/')}/auth/v1"

    override fun toString(): String = "SupabaseSettings(supabaseUrl=$supabaseUrl)"

    companion object {
        const val DATABASE_URL = "DATABASE_URL"
        const val SUPABASE_URL = "SUPABASE_URL"
        const val SUPABASE_PUBLISHABLE_KEY = "SUPABASE_PUBLISHABLE_KEY"
        private val NAMES = listOf(DATABASE_URL, SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY)

        /** Reads every setting by name, and names all the missing ones at once. */
        fun read(setting: (String) -> String?): SupabaseSettings {
            val values = NAMES.associateWith { setting(it)?.trim().orEmpty() }
            val missing = values.filterValues { it.isEmpty() }.keys
            require(missing.isEmpty()) {
                "Accountable needs ${missing.joinToString(", ")} to connect to Supabase. " +
                    "Put them in .env, as .env.example shows, or start the app in local test mode with the local profile."
            }
            return SupabaseSettings(
                databaseUrl = values.getValue(DATABASE_URL),
                supabaseUrl = values.getValue(SUPABASE_URL),
                publishableKey = values.getValue(SUPABASE_PUBLISHABLE_KEY),
            )
        }
    }
}

/** Connects to Supabase's Postgres and Auth. Local test mode replaces all of this, and never reads the settings. */
@Configuration(proxyBeanMethods = false)
@Profile("!local")
class SupabaseConfiguration {
    @Bean
    fun supabaseSettings(environment: Environment): SupabaseSettings = SupabaseSettings.read(environment::getProperty)

    /** The pool's size and other options come from `spring.datasource.hikari.*`. */
    @Bean
    @ConfigurationProperties("spring.datasource.hikari")
    fun dataSource(settings: SupabaseSettings): HikariDataSource {
        val database = DatabaseUrl.parse(settings.databaseUrl)
        return HikariDataSource().apply {
            jdbcUrl = database.jdbcUrl
            username = database.username
            password = database.password
        }
    }

    @Bean
    fun jwtDecoder(settings: SupabaseSettings): JwtDecoder = TokenValidation.supabaseDecoder(settings.authUrl)

    @Bean
    fun clientConfig(settings: SupabaseSettings) = ClientConfig(settings.authUrl, settings.publishableKey)
}
