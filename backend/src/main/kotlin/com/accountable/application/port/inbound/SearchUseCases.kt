package com.accountable.application.port.inbound

interface SearchUseCases {
    /**
     * Finds the organizations, contacts and deals whose name contains the text, in any case: up to five of each,
     * sorted by name from A to Z. Blank text finds nothing.
     */
    fun search(text: String): Outcome<SearchResults>
}

data class SearchResults(
    val organizations: List<SearchMatch>,
    val contacts: List<SearchMatch>,
    val deals: List<SearchMatch>,
) {
    companion object {
        val NONE = SearchResults(emptyList(), emptyList(), emptyList())
    }
}

/** A record whose name matched. A contact or deal carries its organization's name; an organization has none. */
data class SearchMatch(val id: Long, val name: String, val organizationName: String?)
