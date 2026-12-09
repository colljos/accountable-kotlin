package com.accountable.adapter.inbound.http

import com.accountable.application.port.inbound.SampleDataUseCases
import kotlinx.datetime.LocalDate
import kotlinx.datetime.TimeZone
import kotlinx.datetime.todayIn
import org.springframework.beans.factory.annotation.Autowired
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue
import kotlin.time.Clock

class WorkflowApiIntegrationTest : ApiTestSupport() {
    @Autowired
    private lateinit var sampleData: SampleDataUseCases

    private fun column(board: kotlinx.serialization.json.JsonElement, stage: String) = board["columns"].findBy("stage", stage)

    private fun dealId(name: String): Long = get("/api/deals").body.findBy("name", name)["id"].long

    @Test
    fun `should show the sample dashboard figures`() {
        val dashboard = get("/api/dashboard").body

        assertEquals(286_000, dashboard["openPipeline"]["valueUsd"].long)
        assertEquals(106_500, dashboard["openPipeline"]["expectedRevenueUsd"].long)
        assertEquals(14, dashboard["openPipeline"]["dealCount"].int)
        assertEquals(38_400, dashboard["wonThisMonth"]["revenueUsd"].long)
        assertEquals(2, dashboard["wonThisMonth"]["dealsWon"].int)
        assertEquals(12, dashboard["monthlyWins"].array.size)
        assertEquals(6, dashboard["stageTotals"].array.size)
        assertTrue(dashboard["followUpCounts"]["overdue"].int >= 2)
        assertTrue(dashboard["recentActivity"].array.isNotEmpty())
    }

    @Test
    fun `should order the board columns by stage and exclude Won and Lost from open totals`() {
        val board = get("/api/pipeline").body

        assertEquals(listOf("NEW", "QUALIFIED", "PROPOSAL", "NEGOTIATION", "WON", "LOST"), board["columns"].array.map { it["stage"].text })
        assertEquals(286_000, board["open"]["valueUsd"].long)
        assertEquals(70_000, column(board, "NEW")["totals"]["valueUsd"].long)
        assertEquals(7_000, column(board, "NEW")["totals"]["expectedRevenueUsd"].long)
        assertEquals(10, column(board, "NEW")["defaultProbability"].int)
    }

    @Test
    fun `should persist a reorder within a column across reloads`() {
        val before = column(get("/api/pipeline").body, "NEW")["deals"].array.map { it["id"].long }
        val last = before.last()

        val response = post("/api/pipeline/moves", """{"dealId":$last,"stage":"NEW","index":0}""")

        assertEquals(200, response.status)
        val after = column(get("/api/pipeline").body, "NEW")["deals"].array.map { it["id"].long }
        assertEquals(listOf(last) + before.dropLast(1), after)
        assertEquals("NEW", get("/api/deals/$last").body["deal"]["stage"].text)
        assertTrue(get("/api/deals/$last").body["timeline"].array.none { it["kind"].text == "STAGE_CHANGE" })
    }

    @Test
    fun `should move a card to another stage, update its probability and totals, and log the change`() {
        val id = dealId("Store analytics pilot")

        val board = post("/api/pipeline/moves", """{"dealId":$id,"stage":"PROPOSAL","index":1}""").body

        assertEquals(id, column(board, "PROPOSAL")["deals"][1]["id"].long)
        assertEquals(52_000, column(board, "NEW")["totals"]["valueUsd"].long)
        assertEquals(84_000, column(board, "PROPOSAL")["totals"]["valueUsd"].long)
        assertEquals(286_000, board["open"]["valueUsd"].long)
        assertEquals(113_700, board["open"]["expectedRevenueUsd"].long)
        val deal = get("/api/deals").body.findBy("name", "Store analytics pilot")
        assertEquals("PROPOSAL", deal["stage"].text)
        assertEquals(50, deal["probability"].int)
        val timeline = get("/api/deals/$id").body["timeline"].array
        assertEquals("Moved from New to Proposal", timeline[0]["description"].text)
        assertEquals("Moved from New to Proposal", get("/api/dashboard").body["recentActivity"][0]["entry"]["description"].text)
    }

    @Test
    fun `should count a deal marked won in this month's revenue and remove it from the open pipeline`() {
        val id = dealId("Route planning rollout")

        post("/api/pipeline/moves", """{"dealId":$id,"stage":"WON","index":0}""")
        val dashboard = get("/api/dashboard").body

        assertEquals(70_400, dashboard["wonThisMonth"]["revenueUsd"].long)
        assertEquals(254_000, dashboard["openPipeline"]["valueUsd"].long)
        val today = Clock.System.todayIn(TimeZone.currentSystemDefault())
        assertEquals(today, LocalDate.parse(get("/api/deals/$id").body["deal"]["closeDate"].text))
        assertEquals(false, get("/api/deals/$id").body["deal"]["overdue"].text.toBoolean())
    }

    @Test
    fun `should show a new follow-up on the dashboard until it is marked done`() {
        val id = dealId("Supplier portal")
        val today = Clock.System.todayIn(TimeZone.currentSystemDefault())
        val before = get("/api/dashboard").body["followUpCounts"]

        val created = post("/api/activities", """{"type":"CALL","description":"Confirm budget owner","occurredAt":"${today}T09:00","followUpDate":"$today","dealId":$id}""").body
        val withFollowUp = get("/api/dashboard").body

        assertEquals(before["open"].int + 1, withFollowUp["followUpCounts"]["open"].int)
        assertEquals(before["dueToday"].int + 1, withFollowUp["followUpCounts"]["dueToday"].int)
        val item = withFollowUp["followUps"].array.first { it["activity"]["id"].long == created["id"].long }
        assertEquals("DUE_TODAY", item["status"].text)
        assertEquals("Supplier portal", item["subjectName"].text)

        put("/api/activities/${created["id"].long}/completed", """{"completed":true}""")
        val afterDone = get("/api/dashboard").body
        assertEquals(before["open"].int, afterDone["followUpCounts"]["open"].int)
    }

    @Test
    fun `should restore the sample data on reset`() {
        delete("/api/deals/${dealId("Supplier portal")}")
        post("/api/organizations", """{"name":"Scratch Co"}""")

        sampleData.reset()

        assertEquals(28, get("/api/deals").body.array.size)
        assertEquals(10, get("/api/organizations").body.array.size)
        assertTrue(get("/api/organizations").body.array.none { it["name"].text == "Scratch Co" })
    }
}
