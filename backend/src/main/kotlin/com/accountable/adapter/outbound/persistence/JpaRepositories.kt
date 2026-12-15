package com.accountable.adapter.outbound.persistence

import org.springframework.data.domain.Limit
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Modifying
import org.springframework.data.jpa.repository.Query
import org.springframework.data.repository.query.Param
import org.springframework.transaction.annotation.Transactional
import java.util.UUID

interface OrganizationJpaRepository : JpaRepository<OrganizationEntity, Long>

interface ContactJpaRepository : JpaRepository<ContactEntity, Long> {
    fun findByOrganizationId(organizationId: Long): List<ContactEntity>

    @Transactional
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("update ContactEntity c set c.organization = null where c.organizationId = :organizationId")
    fun clearOrganization(@Param("organizationId") organizationId: Long): Int
}

interface DealJpaRepository : JpaRepository<DealEntity, Long> {
    fun findByOrganizationId(organizationId: Long): List<DealEntity>

    fun findByMainContactId(mainContactId: Long): List<DealEntity>

    @Transactional
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("update DealEntity d set d.organization = null where d.organizationId = :organizationId")
    fun clearOrganization(@Param("organizationId") organizationId: Long): Int
}

interface ActivityJpaRepository : JpaRepository<ActivityEntity, Long> {
    fun findByContactId(contactId: Long): List<ActivityEntity>

    fun findByDealId(dealId: Long): List<ActivityEntity>

    fun findByFollowUpDateIsNotNullAndCompletedFalse(): List<ActivityEntity>

    fun findByOrderByOccurredAtDescIdDesc(limit: Limit): List<ActivityEntity>

    @Transactional
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("delete from ActivityEntity a where a.contactId = :contactId")
    fun deleteByContactId(@Param("contactId") contactId: Long): Int

    @Transactional
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("delete from ActivityEntity a where a.dealId = :dealId")
    fun deleteByDealId(@Param("dealId") dealId: Long): Int
}

interface StageChangeJpaRepository : JpaRepository<StageChangeEntity, Long> {
    fun findByDealId(dealId: Long): List<StageChangeEntity>

    fun findByOrderByOccurredAtDescIdDesc(limit: Limit): List<StageChangeEntity>

    @Transactional
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("delete from StageChangeEntity s where s.dealId = :dealId")
    fun deleteByDealId(@Param("dealId") dealId: Long): Int
}

interface PersonJpaRepository : JpaRepository<PersonEntity, UUID>

interface AppStateJpaRepository : JpaRepository<AppStateEntity, String>
