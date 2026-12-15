package com.accountable.adapter.inbound.http

import com.accountable.adapter.inbound.auth.LocalTokens
import com.accountable.adapter.inbound.auth.TestUser
import com.accountable.application.port.inbound.SampleDataUseCases
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import org.junit.jupiter.api.BeforeEach
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.beans.factory.annotation.Value
import org.springframework.boot.test.context.SpringBootTest
import java.net.URI
import java.net.http.HttpClient
import java.net.http.HttpRequest
import java.net.http.HttpResponse
import kotlinx.serialization.json.int as primitiveInt
import kotlinx.serialization.json.long as primitiveLong

/**
 * Starts the whole app in local test mode on a random port with its own in-memory database, reset to the sample
 * data before each test. Every request is signed as the test user and sends a time zone, unless a test says not to.
 * Every test class shares this one configuration, so Spring starts the app only once.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
abstract class ApiTestSupport {
    @Value("\${local.server.port}")
    private var port: Int = 0

    @Autowired
    private lateinit var sampleData: SampleDataUseCases

    @Autowired
    lateinit var tokens: LocalTokens

    private val http = HttpClient.newHttpClient()

    val testUserToken: String by lazy { tokens.accessToken(TestUser.user) }

    class ApiResponse(val status: Int, val text: String) {
        val body: JsonElement get() = text.takeIf { it.isNotBlank() }?.let(Json::parseToJsonElement) ?: JsonNull
    }

    @BeforeEach
    fun resetToSampleData() = sampleData.reset()

    fun get(path: String) = send("GET", path)

    fun post(path: String, body: String) = send("POST", path, body)

    fun put(path: String, body: String) = send("PUT", path, body)

    fun delete(path: String) = send("DELETE", path)

    fun send(
        method: String,
        path: String,
        body: String? = null,
        token: String? = testUserToken,
        timeZone: String? = TIME_ZONE,
    ): ApiResponse {
        val request = HttpRequest.newBuilder(URI.create("http://localhost:$port$path"))
            .header("Content-Type", "application/json")
            .header("Accept", "application/json")
            .apply { token?.let { header("Authorization", "Bearer $it") } }
            .apply { timeZone?.let { header("X-Time-Zone", it) } }
            .method(method, body?.let(HttpRequest.BodyPublishers::ofString) ?: HttpRequest.BodyPublishers.noBody())
            .build()
        val response = http.send(request, HttpResponse.BodyHandlers.ofString())
        return ApiResponse(response.statusCode(), response.body())
    }

    companion object {
        /** The sample data is dated in UTC, so the tests ask for the dashboard in UTC too. */
        const val TIME_ZONE = "UTC"
    }

    operator fun JsonElement.get(key: String): JsonElement = jsonObject.getValue(key)

    operator fun JsonElement.get(index: Int): JsonElement = jsonArray[index]

    val JsonElement.text: String get() = jsonPrimitive.content
    val JsonElement.long: Long get() = jsonPrimitive.primitiveLong
    val JsonElement.int: Int get() = jsonPrimitive.primitiveInt
    val JsonElement.array: JsonArray get() = jsonArray
    val JsonElement.isNull: Boolean get() = this is JsonNull
    val JsonElement.obj: JsonObject get() = jsonObject

    fun JsonElement.findBy(key: String, value: String): JsonElement =
        array.first { it.obj[key]?.let { field -> field !is JsonNull && field.jsonPrimitive.content == value } == true }
}
