package com.accountable.application.usecase

import com.accountable.application.port.inbound.Outcome
import com.accountable.application.port.inbound.SearchMatch
import com.accountable.application.port.inbound.SearchResults
import com.accountable.application.port.outbound.RecordSearch
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertIs
import kotlin.test.assertTrue

class SearchServiceTest {
    private val records = FakeRecordSearch(
        organizations = listOf("Acme Corp", "Northwind Acme Supply", "Granite Works"),
        contacts = listOf("Ann Acme", "Ben Ortiz"),
        deals = (1..7).map { "Acme rollout $it" },
    )
    private val service = SearchService(records)

    private fun found(text: String): SearchResults = assertIs<Outcome.Success<SearchResults>>(service.search(text)).value

    @Test
    fun `should ignore spaces at the start and end of the text`() {
        val results = found("  acme \t")

        assertEquals(listOf("acme"), records.asked.distinct())
        assertEquals(listOf("Acme Corp", "Northwind Acme Supply"), results.organizations.map { it.name })
        assertEquals(listOf("Ann Acme"), results.contacts.map { it.name })
    }

    @Test
    fun `should find nothing for blank text without asking for any records`() {
        listOf("", "   ", "\t\n").forEach { text -> assertEquals(SearchResults.NONE, found(text)) }

        assertTrue(records.asked.isEmpty())
    }

    @Test
    fun `should refuse text over 100 characters`() {
        val outcome = service.search("a".repeat(101))

        assertIs<Outcome.Invalid>(outcome)
        assertEquals(setOf("q"), outcome.errors.keys)
        assertTrue(records.asked.isEmpty())
    }

    @Test
    fun `should accept 100 characters, counted after the spaces around them are ignored`() {
        assertIs<Outcome.Success<SearchResults>>(service.search("  " + "a".repeat(100) + "  "))
    }

    @Test
    fun `should return at most five matches of each type`() {
        val results = found("acme")

        assertEquals((1..5).map { "Acme rollout $it" }, results.deals.map { it.name })
    }
}

/** Matches names the way the database does: anywhere in the name, in any case, sorted A to Z. */
private class FakeRecordSearch(
    private val organizations: List<String>,
    private val contacts: List<String>,
    private val deals: List<String>,
) : RecordSearch {
    val asked = mutableListOf<String>()

    override fun organizations(text: String, limit: Int) = find(organizations, text, limit)

    override fun contacts(text: String, limit: Int) = find(contacts, text, limit)

    override fun deals(text: String, limit: Int) = find(deals, text, limit)

    private fun find(names: List<String>, text: String, limit: Int): List<SearchMatch> {
        asked += text
        return names.withIndex()
            .filter { it.value.contains(text, ignoreCase = true) }
            .sortedBy { it.value.lowercase() }
            .take(limit)
            .map { SearchMatch(it.index.toLong(), it.value, organizationName = null) }
    }
}
