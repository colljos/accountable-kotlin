package com.accountable.application.port.inbound

import com.accountable.domain.model.Activity
import com.accountable.domain.model.Contact
import com.accountable.domain.model.Deal
import com.accountable.domain.model.DealStage
import com.accountable.domain.model.Organization
import com.accountable.domain.model.Person
import com.accountable.domain.model.TimelineEntry.ActivityEntry

// Every method that changes records, or that depends on today's date, takes the Caller: who is asking, and the time
// zone of their calendar. Who added and who last changed a record always comes from the Caller, never from the
// record given.

interface OrganizationUseCases {
    fun list(): List<OrganizationSummary>

    fun get(id: Long, caller: Caller): Outcome<OrganizationDetail>

    fun create(organization: Organization, caller: Caller): Outcome<OrganizationSummary>

    fun update(id: Long, organization: Organization, caller: Caller): Outcome<Organization>

    /** Deletes the organization and keeps its contacts and deals, clearing their organization link. */
    fun delete(id: Long, caller: Caller): Outcome<OrganizationDeletion>
}

interface ContactUseCases {
    fun list(): List<ContactSummary>

    fun get(id: Long, caller: Caller): Outcome<ContactDetail>

    fun create(contact: Contact, caller: Caller): Outcome<ContactSummary>

    fun update(id: Long, contact: Contact, caller: Caller): Outcome<ContactSummary>

    /** Blocked while a deal names the contact as its main contact; otherwise also deletes its activities. */
    fun delete(id: Long, caller: Caller): Outcome<ContactDeletion>
}

interface DealUseCases {
    fun list(caller: Caller): List<DealSummary>

    fun get(id: Long, caller: Caller): Outcome<DealDetail>

    /** A null probability uses the stage's default. */
    fun create(deal: Deal, probability: Int?, caller: Caller): Outcome<DealSummary>

    /** A stage change applies the new stage's default probability and records the change in the deal's history. */
    fun update(id: Long, deal: Deal, caller: Caller): Outcome<DealSummary>

    /** Also deletes the deal's activities and stage-change history. */
    fun delete(id: Long, caller: Caller): Outcome<DealDeletion>
}

interface ActivityUseCases {
    fun create(activity: Activity, caller: Caller): Outcome<ActivityEntry>

    fun update(id: Long, activity: Activity, caller: Caller): Outcome<ActivityEntry>

    fun setCompleted(id: Long, completed: Boolean, caller: Caller): Outcome<ActivityEntry>

    fun delete(id: Long, caller: Caller): Outcome<Unit>
}

interface PipelineUseCases {
    fun board(caller: Caller): PipelineBoard

    /** Moves a card to a position in a stage column; the move is saved immediately. */
    fun move(dealId: Long, stage: DealStage, index: Int, caller: Caller): Outcome<PipelineBoard>
}

interface DashboardUseCases {
    fun dashboard(caller: Caller): Dashboard
}

interface PersonUseCases {
    /** Saves the person's name and email when they changed since Accountable last saw them. */
    fun remember(person: Person)
}

interface SampleDataUseCases {
    /** Loads the sample data into a new database. Returns false when the database was already set up. */
    fun seedIfNew(): Boolean

    /** Replaces all data with the sample data. Sample data is dated in UTC. */
    fun reset()
}
