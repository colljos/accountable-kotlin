package com.accountable.application.usecase

import com.accountable.application.port.outbound.PersonRepository
import com.accountable.domain.model.Activity
import com.accountable.domain.model.Authorship
import com.accountable.domain.model.TimelineEntry.ActivityEntry

/** Finds the name to show as who added each record, looking up everyone a list of records needs at once. */
class AddedByNames(private val people: PersonRepository) {
    fun of(authorships: Iterable<Authorship>): (Authorship) -> String {
        val names = people.findNames(authorships.mapNotNullTo(mutableSetOf()) { it.addedBy })
        return { it.addedByName(names) }
    }

    fun of(authorship: Authorship): String = of(listOf(authorship))(authorship)

    fun entries(activities: List<Activity>): List<ActivityEntry> {
        val addedBy = of(activities.map { it.authorship })
        return activities.map { ActivityEntry(it, addedBy(it.authorship)) }
    }
}
