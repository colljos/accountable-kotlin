package com.accountable.adapter.inbound.http

import com.accountable.adapter.inbound.auth.TestUser
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

class RecordApiIntegrationTest : ApiTestSupport() {
    private fun createOrganization(name: String): Long {
        val response = post("/api/organizations", """{"name":"$name","website":"example.com","industry":"Retail","notes":""}""")
        assertEquals(201, response.status)
        return response.body["id"].long
    }

    private fun createContact(name: String, organizationId: Long? = null): Long {
        val response = post("/api/contacts", """{"name":"$name","email":"","phone":"","jobTitle":"","organizationId":$organizationId,"status":"LEAD"}""")
        assertEquals(201, response.status)
        return response.body["id"].long
    }

    private fun dealBody(name: String, organizationId: Long? = null, mainContactId: Long? = null, stage: String = "PROPOSAL", probability: Int? = null) =
        """{"name":"$name","organizationId":$organizationId,"mainContactId":$mainContactId,"stage":"$stage","valueUsd":24000,"probability":$probability,"closeDate":"2027-01-20"}"""

    private fun createDeal(name: String, organizationId: Long? = null, mainContactId: Long? = null, stage: String = "PROPOSAL"): Long {
        val response = post("/api/deals", dealBody(name, organizationId, mainContactId, stage))
        assertEquals(201, response.status)
        return response.body["id"].long
    }

    @Test
    fun `should serve the sample data from a new database`() {
        assertEquals(10, get("/api/organizations").body.array.size)
        assertEquals(16, get("/api/contacts").body.array.size)
        val deals = get("/api/deals").body.array
        assertEquals(28, deals.size)
        assertEquals(setOf("NEW", "QUALIFIED", "PROPOSAL", "NEGOTIATION", "WON", "LOST"), deals.map { it["stage"].text }.toSet())
    }

    @Test
    fun `should create, read, update and delete an organization`() {
        val id = createOrganization("Juniper Supply")

        val updated = put("/api/organizations/$id", """{"name":"Juniper Supply Co.","website":"juniper.example","industry":"Wholesale","notes":"Met at expo"}""")
        val detail = get("/api/organizations/$id")

        assertEquals(200, updated.status)
        assertEquals("Juniper Supply Co.", detail.body["organization"]["name"].text)
        assertEquals("Wholesale", detail.body["organization"]["industry"].text)
        assertEquals(200, delete("/api/organizations/$id").status)
        assertEquals(404, get("/api/organizations/$id").status)
    }

    @Test
    fun `should explain validation errors by field`() {
        val response = post("/api/organizations", """{"name":"  "}""")

        assertEquals(400, response.status)
        assertEquals("Enter a name.", response.body["fieldErrors"]["name"].text)

        val deal = post("/api/deals", """{"name":"No value","stage":"NEW"}""")
        assertEquals(400, deal.status)
        assertEquals(setOf("valueUsd", "closeDate"), deal.body["fieldErrors"].obj.keys)
    }

    @Test
    fun `should reject unreadable requests and unknown records`() {
        assertEquals(400, post("/api/contacts", """{"name":"Ann","status":"VIP"}""").status)
        assertEquals(400, get("/api/deals/not-a-number").status)
        assertEquals(404, get("/api/contacts/999999").status)
        assertEquals(404, put("/api/deals/999999", dealBody("Missing")).status)
    }

    @Test
    fun `should keep linked contacts and deals when deleting an organization and clear their links`() {
        val organizationId = createOrganization("Juniper Supply")
        val contactId = createContact("Ann Lee", organizationId)
        val dealId = createDeal("Shelving rollout", organizationId, contactId)
        assertEquals(1, get("/api/organizations/$organizationId").body["contacts"].array.size)

        val deletion = delete("/api/organizations/$organizationId")

        assertEquals(1, deletion.body["unlinkedContacts"].int)
        assertEquals(1, deletion.body["unlinkedDeals"].int)
        val contact = get("/api/contacts/$contactId").body["contact"]
        val deal = get("/api/deals/$dealId").body["deal"]
        assertTrue(contact["organizationId"].isNull)
        assertTrue(deal["organizationId"].isNull)
        assertEquals(contactId, deal["mainContactId"].long)
    }

    @Test
    fun `should block deleting a main contact, then delete it and its activities once replaced`() {
        val annId = createContact("Ann Lee")
        val benId = createContact("Ben Ortiz")
        val dealId = createDeal("Shelving rollout", mainContactId = annId)
        post("/api/activities", """{"type":"CALL","description":"Intro call","occurredAt":"2026-12-01T10:00","contactId":$annId}""")
        post("/api/activities", """{"type":"NOTE","description":"Prefers email","occurredAt":"2026-12-02T10:00","contactId":$annId}""")

        val blocked = delete("/api/contacts/$annId")

        assertEquals(409, blocked.status)
        assertEquals(dealId, blocked.body["blockingDeals"][0]["id"].long)
        assertEquals(200, get("/api/contacts/$annId").status)

        assertEquals(200, put("/api/deals/$dealId", dealBody("Shelving rollout", mainContactId = benId)).status)
        val deletion = delete("/api/contacts/$annId")

        assertEquals(200, deletion.status)
        assertEquals(2, deletion.body["deletedActivities"].int)
        assertEquals(404, get("/api/contacts/$annId").status)
    }

    @Test
    fun `should show a contact's organization, main-contact deals and newest-first timeline`() {
        val organizationId = createOrganization("Juniper Supply")
        val contactId = createContact("Ann Lee", organizationId)
        createDeal("Shelving rollout", organizationId, contactId)
        post("/api/activities", """{"type":"CALL","description":"Older call","occurredAt":"2026-11-01T10:00","contactId":$contactId}""")
        post("/api/activities", """{"type":"EMAIL","description":"Newer email","occurredAt":"2026-12-01T10:00","contactId":$contactId}""")

        val detail = get("/api/contacts/$contactId").body

        assertEquals("Juniper Supply", detail["contact"]["organizationName"].text)
        assertEquals("Shelving rollout", detail["deals"][0]["name"].text)
        assertEquals(listOf("Newer email", "Older call"), detail["timeline"].array.map { it["description"].text })
    }

    @Test
    fun `should keep a manual probability until the stage changes, then apply the default and log the change`() {
        val dealId = createDeal("Shelving rollout")

        val manual = put("/api/deals/$dealId", dealBody("Shelving rollout", probability = 65))
        assertEquals(65, manual.body["probability"].int)

        val moved = put("/api/deals/$dealId", dealBody("Shelving rollout", stage = "NEGOTIATION", probability = 65))
        assertEquals(75, moved.body["probability"].int)

        val timeline = get("/api/deals/$dealId").body["timeline"].array
        assertEquals("STAGE_CHANGE", timeline[0]["kind"].text)
        assertEquals("Moved from Proposal to Negotiation", timeline[0]["description"].text)
    }

    @Test
    fun `should delete a deal with its activities and stage-change history`() {
        val dealId = createDeal("Shelving rollout")
        post("/api/activities", """{"type":"EMAIL","description":"Sent quote","occurredAt":"2026-12-01T10:00","dealId":$dealId}""")
        put("/api/deals/$dealId", dealBody("Shelving rollout", stage = "NEGOTIATION"))

        val deletion = delete("/api/deals/$dealId")

        assertEquals(1, deletion.body["deletedActivities"].int)
        assertEquals(1, deletion.body["deletedStageChanges"].int)
        assertEquals(404, get("/api/deals/$dealId").status)
    }

    @Test
    fun `should create, edit, complete and delete an activity`() {
        val contactId = createContact("Ann Lee")
        val created = post(
            "/api/activities",
            """{"type":"CALL","description":"Intro call","occurredAt":"2026-12-01T10:30","followUpDate":"2026-12-20","completed":false,"contactId":$contactId}""",
        )
        assertEquals(201, created.status)
        val id = created.body["id"].long
        assertEquals("2026-12-01T10:30", created.body["occurredAt"].text.take(16))

        val edited = put("/api/activities/$id", """{"type":"EMAIL","description":"Sent agenda","occurredAt":"2026-12-01T11:00","followUpDate":"2026-12-21","contactId":$contactId}""")
        assertEquals("EMAIL", edited.body["type"].text)
        assertEquals("2026-12-21", edited.body["followUpDate"].text)

        val completed = put("/api/activities/$id/completed", """{"completed":true}""")
        assertEquals(true, completed.body["completed"].text.toBoolean())

        assertEquals(204, delete("/api/activities/$id").status)
        assertTrue(get("/api/contacts/$contactId").body["timeline"].array.isEmpty())
    }

    @Test
    fun `should require an activity to belong to exactly one contact or deal`() {
        val response = post("/api/activities", """{"type":"NOTE","description":"Orphan","occurredAt":"2026-12-01T10:00"}""")
        assertEquals(400, response.status)
        assertTrue("subject" in response.body["fieldErrors"].obj.keys)
    }

    @Test
    fun `should show the signed-in person as who added new records, and Sample data for sample records`() {
        val organizationId = createOrganization("Juniper Supply")
        val contactId = createContact("Ann Lee", organizationId)
        val dealId = createDeal("Juniper rollout", organizationId, contactId)
        val activity = post(
            "/api/activities",
            """{"type":"CALL","description":"Intro call","occurredAt":"2026-12-01T10:30","followUpDate":"2026-12-20","dealId":$dealId}""",
        )

        assertEquals("Test User", activity.body["addedBy"].text)
        val organization = get("/api/organizations/$organizationId").body
        assertEquals("Test User", organization["organization"]["addedBy"].text)
        assertEquals("Test User", organization["contacts"][0]["addedBy"].text)
        assertEquals("Test User", organization["deals"][0]["addedBy"].text)
        val deal = get("/api/deals/$dealId").body
        assertEquals(listOf("Test User", "Test User", "Test User"), listOf(deal["deal"]["addedBy"].text, deal["organization"]["addedBy"].text, deal["mainContact"]["addedBy"].text))
        assertEquals("Test User", deal["timeline"][0]["activity"]["addedBy"].text)
        val followUp = get("/api/dashboard").body["followUps"].findBy("subjectName", "Juniper rollout")
        assertEquals("Test User", followUp["activity"]["addedBy"].text)

        assertEquals("Sample data", get("/api/organizations").body.findBy("name", "Northstar Labs")["addedBy"].text)
        assertEquals("Sample data", get("/api/deals").body.findBy("name", "Advisory retainer")["addedBy"].text)
        val sampleActivities = get("/api/dashboard").body["recentActivity"].array.map { it["entry"] }
            .filter { it["kind"].text == "ACTIVITY" && it["activity"]["description"].text != "Intro call" }
        assertTrue(sampleActivities.isNotEmpty())
        assertEquals(setOf("Sample data"), sampleActivities.map { it["activity"]["addedBy"].text }.toSet())
    }

    @Test
    fun `should ignore a request body that names someone else as who added a record`() {
        val created = post(
            "/api/organizations",
            """{"name":"Juniper Supply","addedBy":"Someone Else","addedById":"7b0c8a52-3f7e-4f2a-9d55-0c6c1e5f2b10","authorship":{"addedBy":"7b0c8a52-3f7e-4f2a-9d55-0c6c1e5f2b10"}}""",
        )

        assertEquals(201, created.status)
        assertEquals("Test User", created.body["addedBy"].text)
        assertEquals("Test User", get("/api/organizations/${created.body["id"].long}").body["organization"]["addedBy"].text)
    }

    @Test
    fun `should show a person's new name on their records once their token carries it`() {
        val id = createOrganization("Juniper Supply")
        val renamed = tokens.accessToken(TestUser.user.copy(displayName = "Tess Usher"))

        assertEquals("Tess Usher", send("GET", "/api/organizations/$id", token = renamed).body["organization"]["addedBy"].text)
        assertEquals("Test User", get("/api/organizations/$id").body["organization"]["addedBy"].text)
    }
}
