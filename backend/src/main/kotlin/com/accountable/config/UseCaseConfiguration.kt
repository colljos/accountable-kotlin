package com.accountable.config

import com.accountable.application.port.outbound.ActivityRepository
import com.accountable.application.port.outbound.ContactRepository
import com.accountable.application.port.outbound.DealRepository
import com.accountable.application.port.outbound.OrganizationRepository
import com.accountable.application.port.outbound.PersonRepository
import com.accountable.application.port.outbound.SampleDataState
import com.accountable.application.port.outbound.StageChangeRepository
import com.accountable.application.port.outbound.Transactions
import com.accountable.application.usecase.ActivityService
import com.accountable.application.usecase.AddedByNames
import com.accountable.application.usecase.ContactService
import com.accountable.application.usecase.DashboardService
import com.accountable.application.usecase.DealService
import com.accountable.application.usecase.DealSummaries
import com.accountable.application.usecase.LocalCalendar
import com.accountable.application.usecase.OrganizationService
import com.accountable.application.usecase.PersonService
import com.accountable.application.usecase.PipelineService
import com.accountable.application.usecase.SampleDataService
import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration
import kotlin.time.Clock

/** Wires the framework-free use cases to their adapters. */
@Configuration(proxyBeanMethods = false)
class UseCaseConfiguration {
    @Bean
    fun localCalendar(): LocalCalendar = LocalCalendar(Clock.System)

    @Bean
    fun addedByNames(people: PersonRepository) = AddedByNames(people)

    @Bean
    fun personService(people: PersonRepository) = PersonService(people)

    @Bean
    fun dealSummaries(organizations: OrganizationRepository, contacts: ContactRepository, addedByNames: AddedByNames) =
        DealSummaries(organizations, contacts, addedByNames)

    @Bean
    fun organizationService(
        organizations: OrganizationRepository,
        contacts: ContactRepository,
        deals: DealRepository,
        dealSummaries: DealSummaries,
        addedByNames: AddedByNames,
        transactions: Transactions,
        calendar: LocalCalendar,
    ) = OrganizationService(organizations, contacts, deals, dealSummaries, addedByNames, transactions, calendar)

    @Bean
    fun contactService(
        contacts: ContactRepository,
        organizations: OrganizationRepository,
        deals: DealRepository,
        activities: ActivityRepository,
        dealSummaries: DealSummaries,
        addedByNames: AddedByNames,
        transactions: Transactions,
        calendar: LocalCalendar,
    ) = ContactService(contacts, organizations, deals, activities, dealSummaries, addedByNames, transactions, calendar)

    @Bean
    fun dealService(
        deals: DealRepository,
        organizations: OrganizationRepository,
        contacts: ContactRepository,
        activities: ActivityRepository,
        stageChanges: StageChangeRepository,
        dealSummaries: DealSummaries,
        addedByNames: AddedByNames,
        transactions: Transactions,
        calendar: LocalCalendar,
    ) = DealService(
        deals, organizations, contacts, activities, stageChanges, dealSummaries, addedByNames, transactions, calendar,
    )

    @Bean
    fun activityService(
        activities: ActivityRepository,
        contacts: ContactRepository,
        deals: DealRepository,
        addedByNames: AddedByNames,
    ) = ActivityService(activities, contacts, deals, addedByNames)

    @Bean
    fun pipelineService(
        deals: DealRepository,
        stageChanges: StageChangeRepository,
        dealSummaries: DealSummaries,
        transactions: Transactions,
        calendar: LocalCalendar,
    ) = PipelineService(deals, stageChanges, dealSummaries, transactions, calendar)

    @Bean
    fun dashboardService(
        deals: DealRepository,
        contacts: ContactRepository,
        activities: ActivityRepository,
        stageChanges: StageChangeRepository,
        addedByNames: AddedByNames,
        calendar: LocalCalendar,
    ) = DashboardService(deals, contacts, activities, stageChanges, addedByNames, calendar)

    @Bean
    fun sampleDataService(
        organizations: OrganizationRepository,
        contacts: ContactRepository,
        deals: DealRepository,
        activities: ActivityRepository,
        stageChanges: StageChangeRepository,
        state: SampleDataState,
        transactions: Transactions,
        calendar: LocalCalendar,
    ) = SampleDataService(organizations, contacts, deals, activities, stageChanges, state, transactions, calendar)
}
