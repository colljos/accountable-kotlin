package com.accountable.application.usecase

import com.accountable.domain.model.Person
import com.accountable.domain.model.PersonId
import java.util.UUID
import kotlin.test.Test
import kotlin.test.assertEquals

class PersonServiceTest {
    private val people = FakePersonRepository()
    private val service = PersonService(people)
    private val sam = Person(PersonId(UUID.randomUUID()), "Sam Lee", "sam@example.com")

    @Test
    fun `should write a person only when their name or email changes`() {
        repeat(3) { service.remember(sam) }
        assertEquals(1, people.saves)

        service.remember(sam.copy(displayName = "Samantha Lee"))
        service.remember(sam.copy(displayName = "Samantha Lee"))
        service.remember(sam.copy(displayName = "Samantha Lee", email = "samantha@example.com"))

        assertEquals(3, people.saves)
        assertEquals("Samantha Lee", people.findById(sam.id)?.name)
    }

    @Test
    fun `should not write a person it finds already saved as they are`() {
        people.save(sam)

        PersonService(people).remember(sam)

        assertEquals(1, people.saves)
    }
}
