package com.accountable.application.usecase

import com.accountable.application.port.outbound.ActivityRepository
import com.accountable.application.port.outbound.ContactRepository
import com.accountable.application.port.outbound.DealRepository
import com.accountable.application.port.outbound.OrganizationRepository
import com.accountable.application.port.outbound.SampleDataState
import com.accountable.application.port.outbound.StageChangeRepository
import com.accountable.application.port.outbound.Transactions
import com.accountable.domain.model.Activity
import com.accountable.domain.model.ActivitySubject
import com.accountable.domain.model.Contact
import com.accountable.domain.model.Deal
import com.accountable.domain.model.Organization
import com.accountable.domain.model.StageChange
import kotlinx.datetime.TimeZone
import kotlin.time.Clock
import kotlin.time.Instant

/** In-memory stand-ins for the outbound ports, so use cases can be tested without Spring or a database. */
open class FakeStore<T : Any>(private val idOf: (T) -> Long?, private val withId: (T, Long) -> T) {
    val items = linkedMapOf<Long, T>()
    private var nextId = 1L

    fun findAll(): List<T> = items.values.toList()

    fun findById(id: Long): T? = items[id]

    fun save(item: T): T {
        val id = idOf(item) ?: nextId++
        return withId(item, id).also { items[id] = it }
    }

    fun deleteById(id: Long) {
        items.remove(id)
    }

    fun deleteAll() = items.clear()

    protected fun replaceWhere(matches: (T) -> Boolean, change: (T) -> T): Int {
        val matching = items.filterValues(matches)
        matching.forEach { (id, item) -> items[id] = change(item) }
        return matching.size
    }

    protected fun removeWhere(matches: (T) -> Boolean): Int {
        val ids = items.filterValues(matches).keys.toList()
        ids.forEach(items::remove)
        return ids.size
    }
}

class FakeOrganizationRepository :
    FakeStore<Organization>({ it.id }, { item, id -> item.copy(id = id) }),
    OrganizationRepository

class FakeContactRepository :
    FakeStore<Contact>({ it.id }, { item, id -> item.copy(id = id) }),
    ContactRepository {
    override fun findByOrganizationId(organizationId: Long) = findAll().filter { it.organizationId == organizationId }

    override fun clearOrganization(organizationId: Long) =
        replaceWhere({ it.organizationId == organizationId }) { it.copy(organizationId = null) }
}

class FakeDealRepository :
    FakeStore<Deal>({ it.id }, { item, id -> item.copy(id = id) }),
    DealRepository {
    override fun findByOrganizationId(organizationId: Long) = findAll().filter { it.organizationId == organizationId }

    override fun findByMainContactId(contactId: Long) = findAll().filter { it.mainContactId == contactId }

    override fun saveAll(deals: List<Deal>) = deals.map(::save)

    override fun clearOrganization(organizationId: Long) =
        replaceWhere({ it.organizationId == organizationId }) { it.copy(organizationId = null) }
}

class FakeActivityRepository :
    FakeStore<Activity>({ it.id }, { item, id -> item.copy(id = id) }),
    ActivityRepository {
    override fun findByContactId(contactId: Long) = findAll().filter { it.subject == ActivitySubject.OfContact(contactId) }

    override fun findByDealId(dealId: Long) = findAll().filter { it.subject == ActivitySubject.OfDeal(dealId) }

    override fun findOpenFollowUps() = findAll().filter { it.isOpenFollowUp }

    override fun findRecent(limit: Int) =
        findAll().sortedWith(compareByDescending<Activity> { it.occurredAt }.thenByDescending { it.id }).take(limit)

    override fun deleteByContactId(contactId: Long) = removeWhere { it.subject == ActivitySubject.OfContact(contactId) }

    override fun deleteByDealId(dealId: Long) = removeWhere { it.subject == ActivitySubject.OfDeal(dealId) }
}

class FakeStageChangeRepository :
    FakeStore<StageChange>({ it.id }, { item, id -> item.copy(id = id) }),
    StageChangeRepository {
    override fun findByDealId(dealId: Long) = findAll().filter { it.dealId == dealId }

    override fun findRecent(limit: Int) =
        findAll().sortedWith(compareByDescending<StageChange> { it.occurredAt }.thenByDescending { it.id }).take(limit)

    override fun deleteByDealId(dealId: Long) = removeWhere { it.dealId == dealId }
}

class FakeSampleDataState : SampleDataState {
    var seeded = false

    override fun isSeeded() = seeded

    override fun markSeeded() {
        seeded = true
    }
}

object DirectTransactions : Transactions {
    override fun <T> inTransaction(block: () -> T): T = block()
}

class FixedClock(private val instant: Instant) : Clock {
    override fun now(): Instant = instant
}

/** All fakes wired together, with the clock fixed at 3 pm UTC on 9 December 2026. */
class TestWorld(now: Instant = Instant.parse("2026-12-09T15:00:00Z")) {
    val organizations = FakeOrganizationRepository()
    val contacts = FakeContactRepository()
    val deals = FakeDealRepository()
    val activities = FakeActivityRepository()
    val stageChanges = FakeStageChangeRepository()
    val sampleDataState = FakeSampleDataState()
    val calendar = LocalCalendar(FixedClock(now), TimeZone.UTC)
    private val dealSummaries = DealSummaries(organizations, contacts, calendar)

    val organizationService = OrganizationService(organizations, contacts, deals, dealSummaries, DirectTransactions)
    val contactService = ContactService(contacts, organizations, deals, activities, dealSummaries, DirectTransactions)
    val dealService = DealService(deals, organizations, contacts, activities, stageChanges, dealSummaries, DirectTransactions, calendar)
    val activityService = ActivityService(activities, contacts, deals)
    val pipelineService = PipelineService(deals, stageChanges, dealSummaries, DirectTransactions, calendar)
    val dashboardService = DashboardService(deals, contacts, activities, stageChanges, calendar)
    val sampleDataService = SampleDataService(
        organizations, contacts, deals, activities, stageChanges, sampleDataState, DirectTransactions, calendar,
    )
}
