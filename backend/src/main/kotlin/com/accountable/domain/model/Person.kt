package com.accountable.domain.model

import java.util.UUID

/** A Supabase user's id. */
@JvmInline
value class PersonId(val value: UUID)

/** Someone who signs in, as Supabase Auth last described them. */
data class Person(val id: PersonId, val displayName: String, val email: String) {
    /** The name Accountable shows: the display name, or the email when no name is set. */
    val name: String get() = displayName.trim().ifEmpty { email }
}

/** Who added a record and who last changed it. Records from the sample data were added by no one. */
data class Authorship(val addedBy: PersonId?, val changedBy: PersonId?) {
    fun changed(by: PersonId): Authorship = copy(changedBy = by)

    /** The name to show as who added the record, given the names of the people who added records. */
    fun addedByName(names: Map<PersonId, String>): String = addedBy?.let(names::getValue) ?: SAMPLE_DATA_NAME

    companion object {
        const val SAMPLE_DATA_NAME = "Sample data"
        val SAMPLE_DATA = Authorship(addedBy = null, changedBy = null)

        /** A record the person is adding: they are also the last to change it. */
        fun addedBy(person: PersonId) = Authorship(addedBy = person, changedBy = person)
    }
}
