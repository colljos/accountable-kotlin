package com.accountable.adapter.inbound.http

import com.accountable.application.port.inbound.ContactUseCases
import com.accountable.application.port.inbound.DealUseCases
import com.accountable.application.port.inbound.OrganizationUseCases
import com.accountable.domain.model.Contact
import com.accountable.domain.model.Deal
import com.accountable.domain.model.Organization
import kotlinx.datetime.LocalDate
import org.springframework.http.HttpStatus
import org.springframework.http.ResponseEntity
import org.springframework.web.bind.annotation.DeleteMapping
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.PutMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RestController

@RestController
@RequestMapping("/api/organizations")
class OrganizationController(private val organizations: OrganizationUseCases) {
    @GetMapping
    fun list(): List<OrganizationDto> =
        organizations.list().map { it.organization.toDto(it.contactCount, it.dealCount) }

    @GetMapping("/{id}")
    fun get(@PathVariable id: Long): OrganizationDetailDto {
        val detail = organizations.get(id).orThrow()
        return OrganizationDetailDto(
            organization = detail.organization.toDto(detail.contacts.size, detail.deals.size),
            contacts = detail.contacts.map { it.toDto() },
            deals = detail.deals.map { it.toDto() },
        )
    }

    @PostMapping
    fun create(@RequestBody request: OrganizationRequest): ResponseEntity<OrganizationDto> {
        val created = organizations.create(request.toDomain()).orThrow()
        return ResponseEntity.status(HttpStatus.CREATED).body(created.toDto(0, 0))
    }

    @PutMapping("/{id}")
    fun update(@PathVariable id: Long, @RequestBody request: OrganizationRequest): OrganizationDto {
        organizations.update(id, request.toDomain()).orThrow()
        return get(id).organization
    }

    @DeleteMapping("/{id}")
    fun delete(@PathVariable id: Long): OrganizationDeletionDto =
        organizations.delete(id).orThrow().let { OrganizationDeletionDto(it.unlinkedContacts, it.unlinkedDeals) }

    private fun OrganizationRequest.toDomain() =
        Organization(name = name.trim(), website = website.trim(), industry = industry.trim(), notes = notes.trim())
}

@RestController
@RequestMapping("/api/contacts")
class ContactController(private val contacts: ContactUseCases) {
    @GetMapping
    fun list(): List<ContactDto> = contacts.list().map { it.toDto() }

    @GetMapping("/{id}")
    fun get(@PathVariable id: Long): ContactDetailDto {
        val detail = contacts.get(id).orThrow()
        return ContactDetailDto(
            contact = detail.summary.toDto(),
            deals = detail.deals.map { it.toDto() },
            timeline = detail.timeline.map { it.toDto() },
        )
    }

    @PostMapping
    fun create(@RequestBody request: ContactRequest): ResponseEntity<ContactDto> =
        ResponseEntity.status(HttpStatus.CREATED).body(contacts.create(request.toDomain()).orThrow().toDto())

    @PutMapping("/{id}")
    fun update(@PathVariable id: Long, @RequestBody request: ContactRequest): ContactDto =
        contacts.update(id, request.toDomain()).orThrow().toDto()

    @DeleteMapping("/{id}")
    fun delete(@PathVariable id: Long): ContactDeletionDto =
        ContactDeletionDto(contacts.delete(id).orThrow().deletedActivities)

    private fun ContactRequest.toDomain() = Contact(
        name = name.trim(),
        email = email.trim(),
        phone = phone.trim(),
        jobTitle = jobTitle.trim(),
        organizationId = organizationId,
        status = status,
    )
}

@RestController
@RequestMapping("/api/deals")
class DealController(private val deals: DealUseCases) {
    @GetMapping
    fun list(): List<DealDto> = deals.list().map { it.toDto() }

    @GetMapping("/{id}")
    fun get(@PathVariable id: Long): DealDetailDto {
        val detail = deals.get(id).orThrow()
        return DealDetailDto(
            deal = detail.summary.toDto(),
            organization = detail.organization?.toDto(contactCount = 0, dealCount = 0),
            mainContact = detail.mainContact?.toDto(),
            timeline = detail.timeline.map { it.toDto() },
        )
    }

    @PostMapping
    fun create(@RequestBody request: DealRequest): ResponseEntity<DealDto> =
        ResponseEntity.status(HttpStatus.CREATED)
            .body(deals.create(request.toDomain(), request.probability).orThrow().toDto())

    @PutMapping("/{id}")
    fun update(@PathVariable id: Long, @RequestBody request: DealRequest): DealDto =
        deals.update(id, request.toDomain()).orThrow().toDto()

    @DeleteMapping("/{id}")
    fun delete(@PathVariable id: Long): DealDeletionDto =
        deals.delete(id).orThrow().let { DealDeletionDto(it.deletedActivities, it.deletedStageChanges) }

    private fun DealRequest.toDomain(): Deal {
        val missing = buildMap {
            if (valueUsd == null) put("valueUsd", "Enter a value.")
            if (closeDate == null) put("closeDate", "Enter a close date.")
        }
        val draft = Deal(
            name = name.trim(),
            organizationId = organizationId,
            mainContactId = mainContactId,
            stage = stage,
            valueUsd = valueUsd ?: 0,
            probability = probability ?: stage.defaultProbability,
            closeDate = closeDate ?: MISSING_DATE,
        )
        if (missing.isNotEmpty()) throw invalid(draft.validate() + missing)
        return draft
    }

    private companion object {
        /** Stands in for a missing close date only while the validation errors are collected. */
        val MISSING_DATE = LocalDate(1970, 1, 1)
    }
}
