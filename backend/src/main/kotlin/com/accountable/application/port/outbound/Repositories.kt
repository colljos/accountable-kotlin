package com.accountable.application.port.outbound

import com.accountable.domain.model.Activity
import com.accountable.domain.model.Contact
import com.accountable.domain.model.Deal
import com.accountable.domain.model.Organization
import com.accountable.domain.model.Person
import com.accountable.domain.model.PersonId
import com.accountable.domain.model.StageChange

interface OrganizationRepository {
    fun findAll(): List<Organization>

    fun findById(id: Long): Organization?

    fun save(organization: Organization): Organization

    fun deleteById(id: Long)

    fun deleteAll()
}

interface ContactRepository {
    fun findAll(): List<Contact>

    fun findById(id: Long): Contact?

    fun findByOrganizationId(organizationId: Long): List<Contact>

    fun save(contact: Contact): Contact

    fun deleteById(id: Long)

    /** Clears the organization link of every contact at the organization. Returns how many changed. */
    fun clearOrganization(organizationId: Long): Int

    fun deleteAll()
}

interface DealRepository {
    fun findAll(): List<Deal>

    fun findById(id: Long): Deal?

    fun findByOrganizationId(organizationId: Long): List<Deal>

    fun findByMainContactId(contactId: Long): List<Deal>

    fun save(deal: Deal): Deal

    fun saveAll(deals: List<Deal>): List<Deal>

    fun deleteById(id: Long)

    /** Clears the organization link of every deal with the organization. Returns how many changed. */
    fun clearOrganization(organizationId: Long): Int

    fun deleteAll()
}

interface ActivityRepository {
    fun findById(id: Long): Activity?

    fun findByContactId(contactId: Long): List<Activity>

    fun findByDealId(dealId: Long): List<Activity>

    /** Activities with a follow-up date that are not yet completed. */
    fun findOpenFollowUps(): List<Activity>

    /** The most recent activities by occurrence, newest first. */
    fun findRecent(limit: Int): List<Activity>

    fun save(activity: Activity): Activity

    fun deleteById(id: Long)

    fun deleteByContactId(contactId: Long): Int

    fun deleteByDealId(dealId: Long): Int

    fun deleteAll()
}

interface StageChangeRepository {
    fun findByDealId(dealId: Long): List<StageChange>

    /** The most recent stage changes, newest first. */
    fun findRecent(limit: Int): List<StageChange>

    fun save(stageChange: StageChange): StageChange

    fun deleteByDealId(dealId: Long): Int

    fun deleteAll()
}

/** The people who sign in, as Accountable last saw them. Records store a person's id, never a copy of their name. */
interface PersonRepository {
    fun findById(id: PersonId): Person?

    fun save(person: Person)

    /** The name each of these people is shown by. */
    fun findNames(ids: Set<PersonId>): Map<PersonId, String>
}

/** Remembers whether the sample data has been loaded, so a new database is filled only once. */
interface SampleDataState {
    fun isSeeded(): Boolean

    fun markSeeded()
}

interface Transactions {
    fun <T> inTransaction(block: () -> T): T
}
