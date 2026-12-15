package com.accountable.adapter.inbound.http

import com.accountable.application.port.inbound.Caller
import com.accountable.application.port.inbound.ContactUseCases
import com.accountable.application.port.inbound.DealUseCases
import com.accountable.application.port.inbound.OrganizationUseCases
import com.accountable.domain.model.Authorship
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
    fun list(): List<OrganizationDto> = organizations.list().map { it.toDto() }

    @GetMapping("/{id}")
    fun get(@PathVariable id: Long, caller: Caller): OrganizationDetailDto {
        val detail = organizations.get(id, caller).orThrow()
        return OrganizationDetailDto(
            organization = detail.summary.toDto(),
            contacts = detail.contacts.map { it.toDto() },
            deals = detail.deals.map { it.toDto() },
        )
    }

    @PostMapping
    fun create(@RequestBody request: OrganizationRequest, caller: Caller): ResponseEntity<OrganizationDto> {
        val created = organizations.create(request.toDomain(caller), caller).orThrow()
        return ResponseEntity.status(HttpStatus.CREATED).body(created.toDto())
    }

    @PutMapping("/{id}")
    fun update(@PathVariable id: Long, @RequestBody request: OrganizationRequest, caller: Caller): OrganizationDto {
        organizations.update(id, request.toDomain(caller), caller).orThrow()
        return get(id, caller).organization
    }

    @DeleteMapping("/{id}")
    fun delete(@PathVariable id: Long, caller: Caller): OrganizationDeletionDto =
        organizations.delete(id, caller).orThrow()
            .let { OrganizationDeletionDto(it.unlinkedContacts, it.unlinkedDeals) }

    private fun OrganizationRequest.toDomain(caller: Caller) = Organization(
        name = name.trim(),
        website = website.trim(),
        industry = industry.trim(),
        notes = notes.trim(),
        authorship = Authorship.addedBy(caller.person.id),
    )
}

@RestController
@RequestMapping("/api/contacts")
class ContactController(private val contacts: ContactUseCases) {
    @GetMapping
    fun list(): List<ContactDto> = contacts.list().map { it.toDto() }

    @GetMapping("/{id}")
    fun get(@PathVariable id: Long, caller: Caller): ContactDetailDto {
        val detail = contacts.get(id, caller).orThrow()
        return ContactDetailDto(
            contact = detail.summary.toDto(),
            deals = detail.deals.map { it.toDto() },
            timeline = detail.timeline.map { it.toDto() },
        )
    }

    @PostMapping
    fun create(@RequestBody request: ContactRequest, caller: Caller): ResponseEntity<ContactDto> =
        ResponseEntity.status(HttpStatus.CREATED)
            .body(contacts.create(request.toDomain(caller), caller).orThrow().toDto())

    @PutMapping("/{id}")
    fun update(@PathVariable id: Long, @RequestBody request: ContactRequest, caller: Caller): ContactDto =
        contacts.update(id, request.toDomain(caller), caller).orThrow().toDto()

    @DeleteMapping("/{id}")
    fun delete(@PathVariable id: Long, caller: Caller): ContactDeletionDto =
        ContactDeletionDto(contacts.delete(id, caller).orThrow().deletedActivities)

    private fun ContactRequest.toDomain(caller: Caller) = Contact(
        name = name.trim(),
        email = email.trim(),
        phone = phone.trim(),
        jobTitle = jobTitle.trim(),
        organizationId = organizationId,
        status = status,
        authorship = Authorship.addedBy(caller.person.id),
    )
}

@RestController
@RequestMapping("/api/deals")
class DealController(private val deals: DealUseCases) {
    @GetMapping
    fun list(caller: Caller): List<DealDto> = deals.list(caller).map { it.toDto() }

    @GetMapping("/{id}")
    fun get(@PathVariable id: Long, caller: Caller): DealDetailDto {
        val detail = deals.get(id, caller).orThrow()
        return DealDetailDto(
            deal = detail.summary.toDto(),
            organization = detail.organization?.toDto(),
            mainContact = detail.mainContact?.toDto(),
            timeline = detail.timeline.map { it.toDto() },
        )
    }

    @PostMapping
    fun create(@RequestBody request: DealRequest, caller: Caller): ResponseEntity<DealDto> =
        ResponseEntity.status(HttpStatus.CREATED)
            .body(deals.create(request.toDomain(caller), request.probability, caller).orThrow().toDto())

    @PutMapping("/{id}")
    fun update(@PathVariable id: Long, @RequestBody request: DealRequest, caller: Caller): DealDto =
        deals.update(id, request.toDomain(caller), caller).orThrow().toDto()

    @DeleteMapping("/{id}")
    fun delete(@PathVariable id: Long, caller: Caller): DealDeletionDto =
        deals.delete(id, caller).orThrow().let { DealDeletionDto(it.deletedActivities, it.deletedStageChanges) }

    private fun DealRequest.toDomain(caller: Caller): Deal {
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
            authorship = Authorship.addedBy(caller.person.id),
        )
        if (missing.isNotEmpty()) throw invalid(draft.validate() + missing)
        return draft
    }

    private companion object {
        /** Stands in for a missing close date only while the validation errors are collected. */
        val MISSING_DATE = LocalDate(1970, 1, 1)
    }
}
