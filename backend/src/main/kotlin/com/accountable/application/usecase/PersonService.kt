package com.accountable.application.usecase

import com.accountable.application.port.inbound.PersonUseCases
import com.accountable.application.port.outbound.PersonRepository
import com.accountable.domain.model.Person
import com.accountable.domain.model.PersonId
import java.util.concurrent.ConcurrentHashMap

/**
 * Remembers each person's latest name and email from their token, so their records show the name they have now.
 * It runs on every API request, so it writes only when a name or email changed since it last saw them.
 */
class PersonService(private val people: PersonRepository) : PersonUseCases {
    private val lastSeen = ConcurrentHashMap<PersonId, Person>()

    override fun remember(person: Person) {
        if (lastSeen[person.id] == person) return
        // One check-and-save at a time, so two first requests from someone can't both insert them.
        synchronized(this) {
            if (lastSeen[person.id] != person) {
                if (people.findById(person.id) != person) people.save(person)
                lastSeen[person.id] = person
            }
        }
    }
}
