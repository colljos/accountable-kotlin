package com.accountable.domain.model

import kotlinx.datetime.LocalDate
import kotlinx.datetime.LocalDateTime
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull

class ActivityAndTimelineTest {
    private val today = LocalDate(2026, 12, 9)

    private fun activity(id: Long, occurredAt: LocalDateTime, followUpDate: LocalDate? = null, completed: Boolean = false) =
        Activity(
            id = id,
            type = ActivityType.CALL,
            description = "Call $id",
            occurredAt = occurredAt,
            followUpDate = followUpDate,
            completed = completed,
            subject = ActivitySubject.OfDeal(1),
            authorship = Authorship.SAMPLE_DATA,
        )

    private fun entry(activity: Activity) = TimelineEntry.ActivityEntry(activity, "Sam Lee")

    @Test
    fun `should mark follow-ups before today overdue, today due today and later upcoming`() {
        val at = LocalDateTime(2026, 12, 1, 9, 0)
        assertEquals(FollowUpStatus.OVERDUE, activity(1, at, LocalDate(2026, 12, 8)).followUpStatus(today))
        assertEquals(FollowUpStatus.DUE_TODAY, activity(2, at, today).followUpStatus(today))
        assertEquals(FollowUpStatus.UPCOMING, activity(3, at, LocalDate(2026, 12, 10)).followUpStatus(today))
    }

    @Test
    fun `should not report a follow-up status once completed or without a follow-up date`() {
        val at = LocalDateTime(2026, 12, 1, 9, 0)
        assertNull(activity(1, at, LocalDate(2026, 12, 8), completed = true).followUpStatus(today))
        assertNull(activity(2, at).followUpStatus(today))
    }

    @Test
    fun `should list activities and stage changes newest first`() {
        val older = activity(1, LocalDateTime(2026, 12, 1, 9, 0))
        val newer = activity(2, LocalDateTime(2026, 12, 5, 9, 0))
        val change = StageChange(id = 7, dealId = 1, fromStage = DealStage.PROPOSAL, toStage = DealStage.NEGOTIATION, occurredAt = LocalDateTime(2026, 12, 3, 12, 0))

        val timeline = TimelineEntry.newestFirst(listOf(older, newer).map(::entry), listOf(change))

        assertEquals(
            listOf(LocalDateTime(2026, 12, 5, 9, 0), LocalDateTime(2026, 12, 3, 12, 0), LocalDateTime(2026, 12, 1, 9, 0)),
            timeline.map { it.occurredAt },
        )
        assertEquals("Moved from Proposal to Negotiation", (timeline[1] as TimelineEntry.StageChangeEntry).stageChange.description)
    }

    @Test
    fun `should put the most recently saved entry first when times are equal`() {
        val at = LocalDateTime(2026, 12, 5, 9, 0)
        val timeline = TimelineEntry.newestFirst(listOf(activity(1, at), activity(2, at)).map(::entry))
        assertEquals(listOf(2L, 1L), timeline.map { it.sequence })
    }
}
