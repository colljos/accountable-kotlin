package com.accountable.adapter.inbound.http

import com.accountable.application.port.inbound.SampleDataUseCases
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import kotlinx.serialization.json.int as primitiveInt
import kotlinx.serialization.json.long as primitiveLong
import org.junit.jupiter.api.BeforeEach
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.beans.factory.annotation.Value
import org.springframework.boot.test.context.SpringBootTest
import java.net.URI
import java.net.http.HttpClient
import java.net.http.HttpRequest
import java.net.http.HttpResponse

/** Starts the whole app on a random port with its own in-memory database, reset to the sample data before each test. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
abstract class ApiTestSupport {
    @Value("\${local.server.port}")
    private var port: Int = 0

    @Autowired
    private lateinit var sampleData: SampleDataUseCases

    private val http = HttpClient.newHttpClient()

    data class ApiResponse(val status: Int, val body: JsonElement)

    @BeforeEach
    fun resetToSampleData() = sampleData.reset()

    fun get(path: String) = send("GET", path)

    fun post(path: String, body: String) = send("POST", path, body)

    fun put(path: String, body: String) = send("PUT", path, body)

    fun delete(path: String) = send("DELETE", path)

    fun send(method: String, path: String, body: String? = null): ApiResponse {
        val request = HttpRequest.newBuilder(URI.create("http://localhost:$port$path"))
            .header("Content-Type", "application/json")
            .header("Accept", "application/json")
            .method(method, body?.let(HttpRequest.BodyPublishers::ofString) ?: HttpRequest.BodyPublishers.noBody())
            .build()
        val response = http.send(request, HttpResponse.BodyHandlers.ofString())
        val json = response.body().takeIf { it.isNotBlank() }?.let(Json::parseToJsonElement) ?: JsonNull
        return ApiResponse(response.statusCode(), json)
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
