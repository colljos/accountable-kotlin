package com.accountable.adapter.inbound.http

import kotlinx.serialization.json.JsonElement
import java.net.URLEncoder
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

class SearchApiIntegrationTest : ApiTestSupport() {
    private fun createOrganization(name: String): Long {
        val response = post("/api/organizations", """{"name":"$name","website":"","industry":"","notes":""}""")
        assertEquals(201, response.status)
        return response.body["id"].long
    }

    private fun createContact(name: String, organizationId: Long?) {
        val response = post("/api/contacts", """{"name":"$name","email":"","phone":"","jobTitle":"","organizationId":$organizationId,"status":"LEAD"}""")
        assertEquals(201, response.status)
    }

    private fun createDeal(name: String, organizationId: Long?) {
        val response = post("/api/deals", """{"name":"$name","organizationId":$organizationId,"mainContactId":null,"stage":"NEW","valueUsd":1000,"probability":null,"closeDate":"2027-01-20"}""")
        assertEquals(201, response.status)
    }

    private fun search(text: String): JsonElement {
        val response = get("/api/search?q=${URLEncoder.encode(text, Charsets.UTF_8)}")
        assertEquals(200, response.status, response.text)
        return response.body
    }

    private fun JsonElement.names(type: String): List<String> = this[type].array.map { it["name"].text }

    @Test
    fun `should find organizations, contacts and deals by part of a name in any case`() {
        val acme = createOrganization("Acme Corp")
        val northwind = createOrganization("Northwind ACME Supply")
        createContact("Lena acme", acme)
        createDeal("Shelving for Acme", northwind)
        createDeal("Acme renewal", organizationId = null)

        val results = search("aCmE")

        assertEquals(listOf("Acme Corp", "Northwind ACME Supply"), results.names("organizations"))
        assertEquals(setOf("id", "name"), results["organizations"][0].obj.keys)
        assertEquals("Lena acme", results["contacts"][0]["name"].text)
        assertEquals("Acme Corp", results["contacts"][0]["organizationName"].text)
        assertEquals(listOf("Acme renewal", "Shelving for Acme"), results.names("deals"))
        assertTrue(results["deals"][0]["organizationName"].isNull)
        assertEquals("Northwind ACME Supply", results["deals"][1]["organizationName"].text)
    }

    @Test
    fun `should match percent, underscore and backslash as themselves`() {
        listOf("100% Growth", "a_b", """a\\b""", "axb").forEach(::createOrganization)

        assertEquals(listOf("100% Growth"), search("%").names("organizations"))
        assertEquals(listOf("a_b"), search("_").names("organizations"))
        assertEquals(listOf("""a\b"""), search("""\""").names("organizations"))
    }

    @Test
    fun `should sort from A to Z in any case and return at most five of each type`() {
        listOf("Acme Corp", "acme foxtrot", "ACME alpha", "Acme echo", "acme beta", "acme delta")
            .forEach(::createOrganization)

        val names = search("acme").names("organizations")

        assertEquals(listOf("ACME alpha", "acme beta", "Acme Corp", "acme delta", "Acme echo"), names)
    }

    @Test
    fun `should find nothing for blank text and refuse text over 100 characters`() {
        for (blank in listOf("/api/search", "/api/search?q=", "/api/search?q=%20%20")) {
            val response = get(blank)
            assertEquals(200, response.status, blank)
            listOf("organizations", "contacts", "deals").forEach { assertTrue(response.body[it].array.isEmpty(), blank) }
        }
        assertEquals(400, get("/api/search?q=${"a".repeat(101)}").status)
    }

    @Test
    fun `should refuse a search without a token`() {
        assertEquals(401, send("GET", "/api/search?q=acme", token = null).status)
    }
}
