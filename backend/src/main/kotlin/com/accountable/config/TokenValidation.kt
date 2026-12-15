package com.accountable.config

import com.nimbusds.jose.jwk.source.JWKSource
import com.nimbusds.jose.proc.SecurityContext
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator
import org.springframework.security.oauth2.core.OAuth2Error
import org.springframework.security.oauth2.core.OAuth2ErrorCodes
import org.springframework.security.oauth2.core.OAuth2TokenValidator
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult
import org.springframework.security.oauth2.jose.jws.SignatureAlgorithm
import org.springframework.security.oauth2.jwt.Jwt
import org.springframework.security.oauth2.jwt.JwtDecoder
import org.springframework.security.oauth2.jwt.JwtValidators
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder
import java.util.UUID

/**
 * The checks every access token passes before a request reaches the API: an ES256 signature from one of the
 * project's public signing keys, the issuer, the `authenticated` audience, an expiry that hasn't passed, and a
 * subject that is a Supabase user id. Any other algorithm, HS256 and `none` included, is refused.
 */
object TokenValidation {
    const val AUDIENCE = "authenticated"

    /** Checks Supabase's tokens against the key list it publishes, which the decoder caches and refreshes. */
    fun supabaseDecoder(authUrl: String): JwtDecoder =
        NimbusJwtDecoder.withJwkSetUri("$authUrl/.well-known/jwks.json")
            .jwsAlgorithm(SignatureAlgorithm.ES256)
            .build()
            .checking(authUrl)

    /** Checks tokens against keys held in memory, for local test mode and the tests. */
    fun decoder(keys: JWKSource<SecurityContext>, issuer: String): JwtDecoder =
        NimbusJwtDecoder.withJwkSource(keys)
            .jwsAlgorithm(SignatureAlgorithm.ES256)
            .build()
            .checking(issuer)

    private fun NimbusJwtDecoder.checking(issuer: String): JwtDecoder = apply {
        setJwtValidator(
            DelegatingOAuth2TokenValidator(
                JwtValidators.createDefaultWithIssuer(issuer),
                requiring("is for signed-in users") { AUDIENCE in it.audience.orEmpty() },
                requiring("has an expiry") { it.expiresAt != null },
                requiring("names a user") { isUserId(it.subject) },
            ),
        )
    }

    private fun requiring(rule: String, check: (Jwt) -> Boolean) = OAuth2TokenValidator<Jwt> { token ->
        if (check(token)) {
            OAuth2TokenValidatorResult.success()
        } else {
            OAuth2TokenValidatorResult.failure(
                OAuth2Error(OAuth2ErrorCodes.INVALID_TOKEN, "A token must say it $rule.", null),
            )
        }
    }

    private fun isUserId(subject: String?): Boolean =
        subject != null && runCatching { UUID.fromString(subject) }.isSuccess
}
