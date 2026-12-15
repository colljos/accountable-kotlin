package com.accountable.config

import com.nimbusds.jose.JWSAlgorithm
import com.nimbusds.jose.JWSHeader
import com.nimbusds.jose.crypto.ECDSASigner
import com.nimbusds.jose.crypto.MACSigner
import com.nimbusds.jose.jwk.Curve
import com.nimbusds.jose.jwk.ECKey
import com.nimbusds.jose.jwk.JWKSet
import com.nimbusds.jose.jwk.gen.ECKeyGenerator
import com.nimbusds.jose.jwk.source.ImmutableJWKSet
import com.nimbusds.jwt.JWTClaimsSet
import com.nimbusds.jwt.PlainJWT
import com.nimbusds.jwt.SignedJWT
import org.springframework.security.oauth2.jwt.JwtException
import java.time.Duration
import java.time.Instant
import java.util.Date
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith

class TokenValidationTest {
    private val projectKey = ecKey("project-key")
    private val decoder = TokenValidation.decoder(ImmutableJWKSet(JWKSet(projectKey.toPublicJWK())), ISSUER)

    private fun ecKey(id: String): ECKey = ECKeyGenerator(Curve.P_256).keyID(id).generate()

    private fun claims(change: JWTClaimsSet.Builder.() -> Unit = {}): JWTClaimsSet = JWTClaimsSet.Builder()
        .issuer(ISSUER)
        .audience("authenticated")
        .subject(USER_ID)
        .issueTime(Date.from(Instant.now()))
        .expirationTime(Date.from(Instant.now() + Duration.ofHours(1)))
        .apply(change)
        .build()

    private fun signed(claims: JWTClaimsSet = claims(), key: ECKey = projectKey): String =
        SignedJWT(JWSHeader.Builder(JWSAlgorithm.ES256).keyID(key.keyID).build(), claims)
            .apply { sign(ECDSASigner(key)) }
            .serialize()

    private fun assertRefused(token: String) {
        assertFailsWith<JwtException> { decoder.decode(token) }
    }

    @Test
    fun `should accept a token signed by the project's key for a signed-in user`() {
        assertEquals(USER_ID, decoder.decode(signed()).subject)
    }

    @Test
    fun `should refuse a token from another issuer or for another audience`() {
        assertRefused(signed(claims { issuer("https://other-project.supabase.co/auth/v1") }))
        assertRefused(signed(claims { audience("anon") }))
    }

    @Test
    fun `should refuse an expired token or one without an expiry`() {
        assertRefused(signed(claims { expirationTime(Date.from(Instant.now() - Duration.ofHours(1))) }))
        assertRefused(signed(claims { expirationTime(null) }))
    }

    @Test
    fun `should refuse a token without a subject or whose subject is not a user id`() {
        assertRefused(signed(claims { subject(null) }))
        assertRefused(signed(claims { subject("service_role") }))
    }

    @Test
    fun `should refuse a token signed with an unknown key, with HS256 or with none`() {
        assertRefused(signed(key = ecKey("project-key")))
        assertRefused(
            SignedJWT(JWSHeader(JWSAlgorithm.HS256), claims())
                .apply { sign(MACSigner(ByteArray(32) { 7 })) }
                .serialize(),
        )
        assertRefused(PlainJWT(claims()).serialize())
    }

    private companion object {
        const val ISSUER = "https://abcdefgh.supabase.co/auth/v1"
        const val USER_ID = "5d6f4c2e-8a1b-4c3d-9e0f-123456789abc"
    }
}
