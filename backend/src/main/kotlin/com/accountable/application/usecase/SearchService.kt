package com.accountable.application.usecase

import com.accountable.application.port.inbound.Outcome
import com.accountable.application.port.inbound.SearchResults
import com.accountable.application.port.inbound.SearchUseCases
import com.accountable.application.port.outbound.RecordSearch

class SearchService(private val records: RecordSearch) : SearchUseCases {
    override fun search(text: String): Outcome<SearchResults> {
        val wanted = text.trim()
        return when {
            wanted.isEmpty() -> Outcome.Success(SearchResults.NONE)
            wanted.length > MAX_LENGTH -> Outcome.Invalid(mapOf("q" to "Search for $MAX_LENGTH characters or fewer."))
            else -> Outcome.Success(
                SearchResults(
                    organizations = records.organizations(wanted, MATCHES_PER_TYPE),
                    contacts = records.contacts(wanted, MATCHES_PER_TYPE),
                    deals = records.deals(wanted, MATCHES_PER_TYPE),
                ),
            )
        }
    }

    companion object {
        const val MAX_LENGTH = 100
        const val MATCHES_PER_TYPE = 5
    }
}
