package com.accountable.adapter.outbound.persistence

import com.accountable.domain.model.ActivityType
import com.accountable.domain.model.ContactStatus
import com.accountable.domain.model.DealStage
import jakarta.persistence.Column
import jakarta.persistence.Entity
import jakarta.persistence.EnumType
import jakarta.persistence.Enumerated
import jakarta.persistence.FetchType
import jakarta.persistence.GeneratedValue
import jakarta.persistence.GenerationType
import jakarta.persistence.Id
import jakarta.persistence.Index
import jakarta.persistence.JoinColumn
import jakarta.persistence.ManyToOne
import jakarta.persistence.Table
import java.time.LocalDate
import java.time.LocalDateTime

// Each link is mapped twice: as a relationship, which gives the database its foreign keys, and as a
// read-only id column, which lets the adapters read the link without loading the related record.

@Entity
@Table(name = "organizations")
class OrganizationEntity(
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    var id: Long? = null,
    @Column(nullable = false)
    var name: String = "",
    @Column(nullable = false)
    var website: String = "",
    @Column(nullable = false)
    var industry: String = "",
    @Column(nullable = false, length = 4000)
    var notes: String = "",
)

@Entity
@Table(name = "contacts", indexes = [Index(columnList = "organization_id")])
class ContactEntity(
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    var id: Long? = null,
    @Column(nullable = false)
    var name: String = "",
    @Column(nullable = false)
    var email: String = "",
    @Column(nullable = false)
    var phone: String = "",
    @Column(name = "job_title", nullable = false)
    var jobTitle: String = "",
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "organization_id")
    var organization: OrganizationEntity? = null,
    @Column(name = "organization_id", insertable = false, updatable = false)
    var organizationId: Long? = null,
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    var status: ContactStatus = ContactStatus.LEAD,
)

@Entity
@Table(name = "deals", indexes = [Index(columnList = "organization_id"), Index(columnList = "main_contact_id")])
class DealEntity(
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    var id: Long? = null,
    @Column(nullable = false)
    var name: String = "",
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "organization_id")
    var organization: OrganizationEntity? = null,
    @Column(name = "organization_id", insertable = false, updatable = false)
    var organizationId: Long? = null,
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "main_contact_id")
    var mainContact: ContactEntity? = null,
    @Column(name = "main_contact_id", insertable = false, updatable = false)
    var mainContactId: Long? = null,
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    var stage: DealStage = DealStage.NEW,
    @Column(name = "value_usd", nullable = false)
    var valueUsd: Long = 0,
    @Column(nullable = false)
    var probability: Int = 0,
    @Column(name = "close_date", nullable = false)
    var closeDate: LocalDate = LocalDate.EPOCH,
    @Column(name = "board_position", nullable = false)
    var position: Int = 0,
)

@Entity
@Table(name = "activities", indexes = [Index(columnList = "contact_id"), Index(columnList = "deal_id")])
class ActivityEntity(
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    var id: Long? = null,
    @Enumerated(EnumType.STRING)
    @Column(name = "activity_type", nullable = false, length = 20)
    var type: ActivityType = ActivityType.NOTE,
    @Column(nullable = false, length = 4000)
    var description: String = "",
    @Column(name = "occurred_at", nullable = false)
    var occurredAt: LocalDateTime = LocalDateTime.MIN,
    @Column(name = "follow_up_date")
    var followUpDate: LocalDate? = null,
    @Column(nullable = false)
    var completed: Boolean = false,
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "contact_id")
    var contact: ContactEntity? = null,
    @Column(name = "contact_id", insertable = false, updatable = false)
    var contactId: Long? = null,
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "deal_id")
    var deal: DealEntity? = null,
    @Column(name = "deal_id", insertable = false, updatable = false)
    var dealId: Long? = null,
)

@Entity
@Table(name = "stage_changes", indexes = [Index(columnList = "deal_id")])
class StageChangeEntity(
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    var id: Long? = null,
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "deal_id", nullable = false)
    var deal: DealEntity? = null,
    @Column(name = "deal_id", insertable = false, updatable = false)
    var dealId: Long? = null,
    @Enumerated(EnumType.STRING)
    @Column(name = "from_stage", nullable = false, length = 20)
    var fromStage: DealStage = DealStage.NEW,
    @Enumerated(EnumType.STRING)
    @Column(name = "to_stage", nullable = false, length = 20)
    var toStage: DealStage = DealStage.NEW,
    @Column(name = "occurred_at", nullable = false)
    var occurredAt: LocalDateTime = LocalDateTime.MIN,
)

@Entity
@Table(name = "app_state")
class AppStateEntity(
    @Id
    @Column(name = "state_key", length = 100)
    var key: String = "",
    @Column(name = "state_value", nullable = false)
    var value: String = "",
)
