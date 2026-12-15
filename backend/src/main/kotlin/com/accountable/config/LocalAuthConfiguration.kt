package com.accountable.config

import com.accountable.LOCAL_PROFILE
import com.accountable.adapter.inbound.http.ClientConfig
import com.accountable.adapter.inbound.auth.LocalTokens
import org.springframework.beans.factory.config.BeanFactoryPostProcessor
import org.springframework.beans.factory.config.ConfigurableListableBeanFactory
import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration
import org.springframework.context.annotation.Profile
import org.springframework.core.env.Environment
import org.springframework.security.oauth2.jwt.JwtDecoder

/**
 * Local test mode. A signing key made at startup stands in for Supabase Auth's, and the token check trusts only it.
 * It never reads the Supabase settings and runs only on a local H2 database.
 */
@Configuration(proxyBeanMethods = false)
@Profile(LOCAL_PROFILE)
class LocalAuthConfiguration {
    @Bean
    fun localTokens() = LocalTokens()

    @Bean
    fun jwtDecoder(tokens: LocalTokens): JwtDecoder = TokenValidation.decoder(tokens.publicKeys, LocalTokens.ISSUER)

    /**
     * The stand-in for Supabase Auth runs in this app, so the frontend finds it at `/auth/v1` on the page's own
     * address. It needs no key, but the frontend sends one, as it does to Supabase.
     */
    @Bean
    fun clientConfig() = ClientConfig(authUrl = "/auth/v1", publishableKey = LOCAL_PUBLISHABLE_KEY)

    companion object {
        const val LOCAL_PUBLISHABLE_KEY = "local-test-mode"

        @JvmStatic
        @Bean
        fun localDatabaseGuard(environment: Environment) =
            LocalDatabaseGuard(environment.getProperty("spring.datasource.url"))
    }
}

/** Refuses to start local test mode on any database but H2. It runs before any bean can connect to one. */
class LocalDatabaseGuard(private val databaseUrl: String?) : BeanFactoryPostProcessor {
    override fun postProcessBeanFactory(beanFactory: ConfigurableListableBeanFactory) {
        check(databaseUrl.orEmpty().startsWith("jdbc:h2:")) {
            "Local test mode runs only on a local H2 database. Leave out the local profile to use Supabase."
        }
    }
}
