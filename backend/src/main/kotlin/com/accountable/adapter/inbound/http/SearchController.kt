package com.accountable.adapter.inbound.http

import com.accountable.application.port.inbound.SearchMatch
import com.accountable.application.port.inbound.SearchResults
import com.accountable.application.port.inbound.SearchUseCases
import kotlinx.serialization.Serializable
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RequestParam
import org.springframework.web.bind.annotation.RestController

@RestController
@RequestMapping("/api/search")
class SearchController(private val search: SearchUseCases) {
    @GetMapping
    fun search(@RequestParam(name = "q", defaultValue = "") text: String): SearchResultsDto =
        search.search(text).orThrow().toDto()
}

@Serializable
data class SearchResultsDto(
    val organizations: List<OrganizationMatchDto>,
    val contacts: List<RecordMatchDto>,
    val deals: List<RecordMatchDto>,
)

@Serializable
data class OrganizationMatchDto(val id: Long, val name: String)

/** A contact or deal, with its organization's name, or null when it has no organization. */
@Serializable
data class RecordMatchDto(val id: Long, val name: String, val organizationName: String?)

private fun SearchResults.toDto() = SearchResultsDto(
    organizations = organizations.map { OrganizationMatchDto(it.id, it.name) },
    contacts = contacts.map { it.toDto() },
    deals = deals.map { it.toDto() },
)

private fun SearchMatch.toDto() = RecordMatchDto(id, name, organizationName)
