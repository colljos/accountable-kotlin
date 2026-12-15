package com.accountable.domain.model

import java.util.UUID
import kotlin.test.Test
import kotlin.test.assertEquals

class PersonTest {
    private val samId = PersonId(UUID.fromString("5d6f4c2e-8a1b-4c3d-9e0f-123456789abc"))

    @Test
    fun `should show a person by their display name, or by their email when the name is blank`() {
        assertEquals("Sam Lee", Person(samId, " Sam Lee ", "sam@example.com").name)
        assertEquals("sam@example.com", Person(samId, "", "sam@example.com").name)
        assertEquals("sam@example.com", Person(samId, "   ", "sam@example.com").name)
    }

    @Test
    fun `should show Sample data as who added a record that no one added`() {
        assertEquals("Sample data", Authorship.SAMPLE_DATA.addedByName(emptyMap()))
        assertEquals("Sam Lee", Authorship.addedBy(samId).addedByName(mapOf(samId to "Sam Lee")))
    }

    @Test
    fun `should keep who added a record when someone else changes it`() {
        val anaId = PersonId(UUID.randomUUID())

        val changed = Authorship.addedBy(samId).changed(by = anaId)

        assertEquals(Authorship(addedBy = samId, changedBy = anaId), changed)
    }
}
