package com.accountable.adapter.inbound.auth

import com.accountable.LOCAL_PROFILE
import com.nimbusds.jose.JOSEObjectType
import com.nimbusds.jose.JWSAlgorithm
import com.nimbusds.jose.JWSHeader
import com.nimbusds.jose.crypto.ECDSASigner
import com.nimbusds.jose.jwk.Curve
import com.nimbusds.jose.jwk.ECKey
import com.nimbusds.jose.jwk.JWKSet
import com.nimbusds.jose.jwk.gen.ECKeyGenerator
import com.nimbusds.jose.jwk.source.ImmutableJWKSet
import com.nimbusds.jose.jwk.source.JWKSource
import com.nimbusds.jose.proc.SecurityContext
import com.nimbusds.jwt.JWTClaimsSet
import com.nimbusds.jwt.SignedJWT
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable
import org.springframework.context.annotation.Profile
import org.springframework.http.HttpHeaders
import org.springframework.http.HttpStatus
import org.springframework.http.ResponseEntity
import org.springframework.security.oauth2.jwt.JwtDecoder
import org.springframework.security.oauth2.jwt.JwtException
import org.springframework.web.bind.annotation.ExceptionHandler
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestHeader
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RestController
import java.time.Duration
import java.time.Instant
import java.util.Date
import java.util.UUID
import java.util.concurrent.ConcurrentHashMap

/** Someone who can sign in to local test mode. */
data class LocalUser(val id: UUID, val email: String, val displayName: String)

/** The made-up test user: the only person local test mode lets in. The password belongs to no real account. */
object TestUser {
    val user = LocalUser(UUID.fromString("00000000-0000-4000-8000-00000000a11e"), "test.user@example.com", "Test User")
    const val PASSWORD = "accountable-test"
}

/** Signs access tokens shaped like Supabase Auth's, with an ES256 key made at startup and kept only in memory. */
class LocalTokens(private val key: ECKey = ECKeyGenerator(Curve.P_256).keyID(KEY_ID).generate()) {
    /** The public half of the key, which the token check uses. */
    val publicKeys: JWKSource<SecurityContext> = ImmutableJWKSet(JWKSet(key.toPublicJWK()))

    fun accessToken(user: LocalUser, sessionId: UUID = UUID.randomUUID(), issuedAt: Instant = Instant.now()): String {
        val claims = JWTClaimsSet.Builder()
            .issuer(ISSUER)
            .subject(user.id.toString())
            .audience("authenticated")
            .issueTime(Date.from(issuedAt))
            .expirationTime(Date.from(issuedAt + LIFETIME))
            .claim("email", user.email)
            .claim("role", "authenticated")
            .claim("session_id", sessionId.toString())
            .claim("user_metadata", mapOf("display_name" to user.displayName))
            .build()
        val header = JWSHeader.Builder(JWSAlgorithm.ES256).keyID(KEY_ID).type(JOSEObjectType.JWT).build()
        return SignedJWT(header, claims).apply { sign(ECDSASigner(key)) }.serialize()
    }

    companion object {
        /** Local tokens name this issuer, as Supabase's name the project's `/auth/v1` address. */
        const val ISSUER = "http://localhost/auth/v1"
        val LIFETIME: Duration = Duration.ofHours(1)
        private const val KEY_ID = "local-test-mode"
    }
}

/**
 * Answers the parts of Supabase Auth that `@supabase/auth-js` calls, for the test user only, so the sign-in screen
 * works in local test mode without contacting Supabase. It exists only in local test mode.
 */
@RestController
@Profile(LOCAL_PROFILE)
@RequestMapping("/auth/v1")
class LocalAuthController(private val tokens: LocalTokens, private val tokenCheck: JwtDecoder) {
    /** Each refresh token the stand-in has issued, with the session it belongs to. A refresh token works once. */
    private val refreshTokens = ConcurrentHashMap<String, UUID>()

    @PostMapping("/token", params = ["grant_type=password"])
    fun signIn(@RequestBody request: PasswordGrant): LocalSession {
        val user = TestUser.user
        if (!request.email.trim().equals(user.email, ignoreCase = true) || request.password != TestUser.PASSWORD) {
            throw LocalAuthException(HttpStatus.BAD_REQUEST, "invalid_credentials", "Invalid login credentials")
        }
        return session(UUID.randomUUID())
    }

    @PostMapping("/token", params = ["grant_type=refresh_token"])
    fun refresh(@RequestBody request: RefreshGrant): LocalSession {
        val sessionId = refreshTokens.remove(request.refreshToken) ?: throw LocalAuthException(
            HttpStatus.BAD_REQUEST,
            "refresh_token_not_found",
            "Invalid Refresh Token: Refresh Token Not Found",
        )
        return session(sessionId)
    }

    @PostMapping("/logout")
    fun signOut(@RequestHeader(HttpHeaders.AUTHORIZATION) authorization: String): ResponseEntity<Unit> {
        val sessionId = checkedToken(authorization).getClaimAsString("session_id")
        refreshTokens.values.removeIf { it.toString() == sessionId }
        return ResponseEntity.noContent().build()
    }

    @GetMapping("/user")
    fun user(@RequestHeader(HttpHeaders.AUTHORIZATION) authorization: String): LocalUserDto {
        checkedToken(authorization)
        return TestUser.user.toDto()
    }

    @ExceptionHandler(LocalAuthException::class)
    fun handle(exception: LocalAuthException): ResponseEntity<LocalAuthError> =
        ResponseEntity.status(exception.status)
            .body(LocalAuthError(exception.status.value(), exception.code, exception.message))

    private fun checkedToken(authorization: String) = try {
        tokenCheck.decode(authorization.removePrefix("Bearer ").trim())
    } catch (exception: JwtException) {
        throw LocalAuthException(HttpStatus.FORBIDDEN, "bad_jwt", "invalid JWT: ${exception.message}", exception)
    }

    private fun session(sessionId: UUID): LocalSession {
        val issuedAt = Instant.now()
        val refreshToken = UUID.randomUUID().toString()
        refreshTokens[refreshToken] = sessionId
        return LocalSession(
            accessToken = tokens.accessToken(TestUser.user, sessionId, issuedAt),
            tokenType = "bearer",
            expiresIn = LocalTokens.LIFETIME.toSeconds(),
            expiresAt = (issuedAt + LocalTokens.LIFETIME).epochSecond,
            refreshToken = refreshToken,
            user = TestUser.user.toDto(),
        )
    }

    private fun LocalUser.toDto() = LocalUserDto(
        id = id.toString(),
        aud = "authenticated",
        role = "authenticated",
        email = email,
        appMetadata = mapOf("provider" to "email"),
        userMetadata = mapOf("display_name" to displayName),
        createdAt = CREATED_AT,
    )

    private companion object {
        const val CREATED_AT = "2026-01-01T00:00:00Z"
    }
}

class LocalAuthException(
    val status: HttpStatus,
    val code: String,
    override val message: String,
    cause: Throwable? = null,
) : RuntimeException(message, cause)

@Serializable
data class PasswordGrant(val email: String = "", val password: String = "")

@Serializable
data class RefreshGrant(@SerialName("refresh_token") val refreshToken: String = "")

// The response shapes follow Supabase Auth's. They have no default values, so every field is always sent.

@Serializable
data class LocalSession(
    @SerialName("access_token") val accessToken: String,
    @SerialName("token_type") val tokenType: String,
    @SerialName("expires_in") val expiresIn: Long,
    @SerialName("expires_at") val expiresAt: Long,
    @SerialName("refresh_token") val refreshToken: String,
    val user: LocalUserDto,
)

@Serializable
data class LocalUserDto(
    val id: String,
    val aud: String,
    val role: String,
    val email: String,
    @SerialName("app_metadata") val appMetadata: Map<String, String>,
    @SerialName("user_metadata") val userMetadata: Map<String, String>,
    @SerialName("created_at") val createdAt: String,
)

@Serializable
data class LocalAuthError(val code: Int, @SerialName("error_code") val errorCode: String, val msg: String)
