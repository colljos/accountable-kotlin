package com.accountable.adapter.outbound.persistence

import com.accountable.application.port.outbound.ActivityRepository
import com.accountable.application.port.outbound.ContactRepository
import com.accountable.application.port.outbound.DealRepository
import com.accountable.application.port.outbound.OrganizationRepository
import com.accountable.application.port.outbound.PersonRepository
import com.accountable.application.port.outbound.SampleDataState
import com.accountable.application.port.outbound.StageChangeRepository
import com.accountable.application.port.outbound.Transactions
import com.accountable.domain.model.Activity
import com.accountable.domain.model.ActivitySubject
import com.accountable.domain.model.Authorship
import com.accountable.domain.model.Contact
import com.accountable.domain.model.Deal
import com.accountable.domain.model.Organization
import com.accountable.domain.model.Person
import com.accountable.domain.model.PersonId
import com.accountable.domain.model.StageChange
import kotlinx.datetime.toJavaLocalDate
import kotlinx.datetime.toJavaLocalDateTime
import kotlinx.datetime.toKotlinLocalDate
import kotlinx.datetime.toKotlinLocalDateTime
import org.springframework.data.domain.Limit
import org.springframework.stereotype.Component
import org.springframework.transaction.support.TransactionTemplate
import java.util.UUID
import kotlin.jvm.optionals.getOrNull

private fun authorship(addedBy: UUID?, changedBy: UUID?) =
    Authorship(addedBy = addedBy?.let(::PersonId), changedBy = changedBy?.let(::PersonId))

@Component
class JpaOrganizationRepository(private val organizations: OrganizationJpaRepository) : OrganizationRepository {
    override fun findAll(): List<Organization> = organizations.findAll().map { it.toDomain() }

    override fun findById(id: Long): Organization? = organizations.findById(id).getOrNull()?.toDomain()

    override fun save(organization: Organization): Organization {
        val saved = organizations.save(
            OrganizationEntity(
                id = organization.id,
                name = organization.name,
                website = organization.website,
                industry = organization.industry,
                notes = organization.notes,
                addedBy = organization.authorship.addedBy?.value,
                changedBy = organization.authorship.changedBy?.value,
            ),
        )
        return organization.copy(id = saved.id)
    }

    override fun deleteById(id: Long) = organizations.deleteById(id)

    override fun deleteAll() = organizations.deleteAllInBatch()

    private fun OrganizationEntity.toDomain() =
        Organization(
            id = id,
            name = name,
            website = website,
            industry = industry,
            notes = notes,
            authorship = authorship(addedBy, changedBy),
        )
}

@Component
class JpaContactRepository(
    private val contacts: ContactJpaRepository,
    private val organizations: OrganizationJpaRepository,
) : ContactRepository {
    override fun findAll(): List<Contact> = contacts.findAll().map { it.toDomain() }

    override fun findById(id: Long): Contact? = contacts.findById(id).getOrNull()?.toDomain()

    override fun findByOrganizationId(organizationId: Long): List<Contact> =
        contacts.findByOrganizationId(organizationId).map { it.toDomain() }

    override fun save(contact: Contact): Contact {
        val saved = contacts.save(
            ContactEntity(
                id = contact.id,
                name = contact.name,
                email = contact.email,
                phone = contact.phone,
                jobTitle = contact.jobTitle,
                organization = contact.organizationId?.let(organizations::getReferenceById),
                organizationId = contact.organizationId,
                status = contact.status,
                addedBy = contact.authorship.addedBy?.value,
                changedBy = contact.authorship.changedBy?.value,
            ),
        )
        return contact.copy(id = saved.id)
    }

    override fun deleteById(id: Long) = contacts.deleteById(id)

    override fun clearOrganization(organizationId: Long): Int = contacts.clearOrganization(organizationId)

    override fun deleteAll() = contacts.deleteAllInBatch()

    private fun ContactEntity.toDomain() = Contact(
        id = id,
        name = name,
        email = email,
        phone = phone,
        jobTitle = jobTitle,
        organizationId = organizationId,
        status = status,
        authorship = authorship(addedBy, changedBy),
    )
}

@Component
class JpaDealRepository(
    private val deals: DealJpaRepository,
    private val organizations: OrganizationJpaRepository,
    private val contacts: ContactJpaRepository,
) : DealRepository {
    override fun findAll(): List<Deal> = deals.findAll().map { it.toDomain() }

    override fun findById(id: Long): Deal? = deals.findById(id).getOrNull()?.toDomain()

    override fun findByOrganizationId(organizationId: Long): List<Deal> =
        deals.findByOrganizationId(organizationId).map { it.toDomain() }

    override fun findByMainContactId(contactId: Long): List<Deal> =
        deals.findByMainContactId(contactId).map { it.toDomain() }

    override fun save(deal: Deal): Deal = deal.copy(id = deals.save(deal.toEntity()).id)

    override fun saveAll(deals: List<Deal>): List<Deal> =
        this.deals.saveAll(deals.map { it.toEntity() }).zip(deals) { saved, deal -> deal.copy(id = saved.id) }

    override fun deleteById(id: Long) = deals.deleteById(id)

    override fun clearOrganization(organizationId: Long): Int = deals.clearOrganization(organizationId)

    override fun deleteAll() = deals.deleteAllInBatch()

    private fun Deal.toEntity() = DealEntity(
        id = id,
        name = name,
        organization = organizationId?.let(organizations::getReferenceById),
        organizationId = organizationId,
        mainContact = mainContactId?.let(contacts::getReferenceById),
        mainContactId = mainContactId,
        stage = stage,
        valueUsd = valueUsd,
        probability = probability,
        closeDate = closeDate.toJavaLocalDate(),
        position = position,
        addedBy = authorship.addedBy?.value,
        changedBy = authorship.changedBy?.value,
    )

    private fun DealEntity.toDomain() = Deal(
        id = id,
        name = name,
        organizationId = organizationId,
        mainContactId = mainContactId,
        stage = stage,
        valueUsd = valueUsd,
        probability = probability,
        closeDate = closeDate.toKotlinLocalDate(),
        position = position,
        authorship = authorship(addedBy, changedBy),
    )
}

@Component
class JpaActivityRepository(
    private val activities: ActivityJpaRepository,
    private val contacts: ContactJpaRepository,
    private val deals: DealJpaRepository,
) : ActivityRepository {
    override fun findById(id: Long): Activity? = activities.findById(id).getOrNull()?.toDomain()

    override fun findByContactId(contactId: Long): List<Activity> =
        activities.findByContactId(contactId).map { it.toDomain() }

    override fun findByDealId(dealId: Long): List<Activity> =
        activities.findByDealId(dealId).map { it.toDomain() }

    override fun findOpenFollowUps(): List<Activity> =
        activities.findByFollowUpDateIsNotNullAndCompletedFalse().map { it.toDomain() }

    override fun findRecent(limit: Int): List<Activity> =
        activities.findByOrderByOccurredAtDescIdDesc(Limit.of(limit)).map { it.toDomain() }

    override fun save(activity: Activity): Activity {
        val contactId = (activity.subject as? ActivitySubject.OfContact)?.contactId
        val dealId = (activity.subject as? ActivitySubject.OfDeal)?.dealId
        val saved = activities.save(
            ActivityEntity(
                id = activity.id,
                type = activity.type,
                description = activity.description,
                occurredAt = activity.occurredAt.toJavaLocalDateTime(),
                followUpDate = activity.followUpDate?.toJavaLocalDate(),
                completed = activity.completed,
                contact = contactId?.let(contacts::getReferenceById),
                contactId = contactId,
                deal = dealId?.let(deals::getReferenceById),
                dealId = dealId,
                addedBy = activity.authorship.addedBy?.value,
                changedBy = activity.authorship.changedBy?.value,
            ),
        )
        return activity.copy(id = saved.id)
    }

    override fun deleteById(id: Long) = activities.deleteById(id)

    override fun deleteByContactId(contactId: Long): Int = activities.deleteByContactId(contactId)

    override fun deleteByDealId(dealId: Long): Int = activities.deleteByDealId(dealId)

    override fun deleteAll() = activities.deleteAllInBatch()

    private fun ActivityEntity.toDomain(): Activity {
        val contact = contactId
        val deal = dealId
        val subject = when {
            deal != null -> ActivitySubject.OfDeal(deal)
            contact != null -> ActivitySubject.OfContact(contact)
            else -> error("Activity $id has no contact or deal")
        }
        return Activity(
            id = id,
            type = type,
            description = description,
            occurredAt = occurredAt.toKotlinLocalDateTime(),
            followUpDate = followUpDate?.toKotlinLocalDate(),
            completed = completed,
            subject = subject,
            authorship = authorship(addedBy, changedBy),
        )
    }
}

@Component
class JpaStageChangeRepository(
    private val stageChanges: StageChangeJpaRepository,
    private val deals: DealJpaRepository,
) : StageChangeRepository {
    override fun findByDealId(dealId: Long): List<StageChange> = stageChanges.findByDealId(dealId).map { it.toDomain() }

    override fun findRecent(limit: Int): List<StageChange> =
        stageChanges.findByOrderByOccurredAtDescIdDesc(Limit.of(limit)).map { it.toDomain() }

    override fun save(stageChange: StageChange): StageChange {
        val saved = stageChanges.save(
            StageChangeEntity(
                id = stageChange.id,
                deal = deals.getReferenceById(stageChange.dealId),
                dealId = stageChange.dealId,
                fromStage = stageChange.fromStage,
                toStage = stageChange.toStage,
                occurredAt = stageChange.occurredAt.toJavaLocalDateTime(),
            ),
        )
        return stageChange.copy(id = saved.id)
    }

    override fun deleteByDealId(dealId: Long): Int = stageChanges.deleteByDealId(dealId)

    override fun deleteAll() = stageChanges.deleteAllInBatch()

    private fun StageChangeEntity.toDomain() = StageChange(
        id = id,
        dealId = requireNotNull(dealId),
        fromStage = fromStage,
        toStage = toStage,
        occurredAt = occurredAt.toKotlinLocalDateTime(),
    )
}

@Component
class JpaPersonRepository(private val people: PersonJpaRepository) : PersonRepository {
    override fun findById(id: PersonId): Person? = people.findById(id.value).getOrNull()?.toDomain()

    override fun save(person: Person) {
        people.save(PersonEntity(person.id.value, person.displayName, person.email))
    }

    override fun findNames(ids: Set<PersonId>): Map<PersonId, String> {
        if (ids.isEmpty()) return emptyMap()
        return people.findAllById(ids.map { it.value }).map { it.toDomain() }.associate { it.id to it.name }
    }

    private fun PersonEntity.toDomain() = Person(PersonId(requireNotNull(id)), displayName, email)
}

@Component
class JpaSampleDataState(private val appState: AppStateJpaRepository) : SampleDataState {
    override fun isSeeded(): Boolean = appState.existsById(SEEDED_KEY)

    override fun markSeeded() {
        appState.save(AppStateEntity(SEEDED_KEY, "true"))
    }

    private companion object {
        const val SEEDED_KEY = "sample-data-loaded"
    }
}

@Component
class SpringTransactions(private val transactionTemplate: TransactionTemplate) : Transactions {
    override fun <T> inTransaction(block: () -> T): T = transactionTemplate.execute { block() } as T
}
