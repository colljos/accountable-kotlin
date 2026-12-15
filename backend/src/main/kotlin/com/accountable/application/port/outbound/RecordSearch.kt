package com.accountable.application.port.outbound

import com.accountable.application.port.inbound.SearchMatch

/**
 * Finds records whose name contains the text, in any case, where every character matches itself. Each method
 * returns at most `limit` matches, sorted by name from A to Z in any case, then by id.
 */
interface RecordSearch {
    fun organizations(text: String, limit: Int): List<SearchMatch>

    fun contacts(text: String, limit: Int): List<SearchMatch>

    fun deals(text: String, limit: Int): List<SearchMatch>
}
