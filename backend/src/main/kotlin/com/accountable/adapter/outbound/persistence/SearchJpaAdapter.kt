package com.accountable.adapter.outbound.persistence

import com.accountable.application.port.inbound.SearchMatch
import com.accountable.application.port.outbound.RecordSearch
import org.springframework.data.domain.Limit
import org.springframework.data.domain.Sort
import org.springframework.data.jpa.repository.EntityGraph
import org.springframework.data.repository.Repository
import org.springframework.stereotype.Component

// Spring Data escapes `%`, `_` and its escape character in a Containing match, so every character typed matches
// itself. IgnoreCase upper-cases both sides, which H2 and Postgres do alike.

interface OrganizationSearchRepository : Repository<OrganizationEntity, Long> {
    fun findByNameContainingIgnoreCase(text: String, sort: Sort, limit: Limit): List<OrganizationEntity>
}

interface ContactSearchRepository : Repository<ContactEntity, Long> {
    @EntityGraph(attributePaths = ["organization"])
    fun findByNameContainingIgnoreCase(text: String, sort: Sort, limit: Limit): List<ContactEntity>
}

interface DealSearchRepository : Repository<DealEntity, Long> {
    @EntityGraph(attributePaths = ["organization"])
    fun findByNameContainingIgnoreCase(text: String, sort: Sort, limit: Limit): List<DealEntity>
}

@Component
class SearchJpaAdapter(
    private val organizations: OrganizationSearchRepository,
    private val contacts: ContactSearchRepository,
    private val deals: DealSearchRepository,
) : RecordSearch {
    override fun organizations(text: String, limit: Int): List<SearchMatch> =
        organizations.findByNameContainingIgnoreCase(text, BY_NAME, Limit.of(limit))
            .map { SearchMatch(requireNotNull(it.id), it.name, organizationName = null) }

    override fun contacts(text: String, limit: Int): List<SearchMatch> =
        contacts.findByNameContainingIgnoreCase(text, BY_NAME, Limit.of(limit))
            .map { SearchMatch(requireNotNull(it.id), it.name, it.organization?.name) }

    override fun deals(text: String, limit: Int): List<SearchMatch> =
        deals.findByNameContainingIgnoreCase(text, BY_NAME, Limit.of(limit))
            .map { SearchMatch(requireNotNull(it.id), it.name, it.organization?.name) }

    private companion object {
        /** The lower-case name, then the id, so H2 and Postgres give the same order whatever their collation. */
        val BY_NAME: Sort = Sort.by(Sort.Order.asc("name").ignoreCase(), Sort.Order.asc("id"))
    }
}
