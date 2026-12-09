package com.accountable.application.port.inbound

import com.accountable.domain.model.Activity
import com.accountable.domain.model.Contact
import com.accountable.domain.model.Deal
import com.accountable.domain.model.DealStage
import com.accountable.domain.model.Organization

interface OrganizationUseCases {
    fun list(): List<OrganizationSummary>

    fun get(id: Long): Outcome<OrganizationDetail>

    fun create(organization: Organization): Outcome<Organization>

    fun update(id: Long, organization: Organization): Outcome<Organization>

    /** Deletes the organization and keeps its contacts and deals, clearing their organization link. */
    fun delete(id: Long): Outcome<OrganizationDeletion>
}

interface ContactUseCases {
    fun list(): List<ContactSummary>

    fun get(id: Long): Outcome<ContactDetail>

    fun create(contact: Contact): Outcome<ContactSummary>

    fun update(id: Long, contact: Contact): Outcome<ContactSummary>

    /** Blocked while a deal names the contact as its main contact; otherwise also deletes its activities. */
    fun delete(id: Long): Outcome<ContactDeletion>
}

interface DealUseCases {
    fun list(): List<DealSummary>

    fun get(id: Long): Outcome<DealDetail>

    /** A null probability uses the stage's default. */
    fun create(deal: Deal, probability: Int?): Outcome<DealSummary>

    /** A stage change applies the new stage's default probability and records the change in the deal's history. */
    fun update(id: Long, deal: Deal): Outcome<DealSummary>

    /** Also deletes the deal's activities and stage-change history. */
    fun delete(id: Long): Outcome<DealDeletion>
}

interface ActivityUseCases {
    fun create(activity: Activity): Outcome<Activity>

    fun update(id: Long, activity: Activity): Outcome<Activity>

    fun setCompleted(id: Long, completed: Boolean): Outcome<Activity>

    fun delete(id: Long): Outcome<Unit>
}

interface PipelineUseCases {
    fun board(): PipelineBoard

    /** Moves a card to a position in a stage column; the move is saved immediately. */
    fun move(dealId: Long, stage: DealStage, index: Int): Outcome<PipelineBoard>
}

interface DashboardUseCases {
    fun dashboard(): Dashboard
}

interface SampleDataUseCases {
    /** Loads the sample data into a new database. Returns false when the database was already set up. */
    fun seedIfNew(): Boolean

    /** Replaces all data with the sample data. */
    fun reset()
}
