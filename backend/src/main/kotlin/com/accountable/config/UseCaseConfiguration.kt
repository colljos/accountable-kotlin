package com.accountable.config

import com.accountable.application.port.outbound.ActivityRepository
import com.accountable.application.port.outbound.ContactRepository
import com.accountable.application.port.outbound.DealRepository
import com.accountable.application.port.outbound.OrganizationRepository
import com.accountable.application.port.outbound.SampleDataState
import com.accountable.application.port.outbound.StageChangeRepository
import com.accountable.application.port.outbound.Transactions
import com.accountable.application.usecase.ActivityService
import com.accountable.application.usecase.ContactService
import com.accountable.application.usecase.DashboardService
import com.accountable.application.usecase.DealService
import com.accountable.application.usecase.DealSummaries
import com.accountable.application.usecase.LocalCalendar
import com.accountable.application.usecase.OrganizationService
import com.accountable.application.usecase.PipelineService
import com.accountable.application.usecase.SampleDataService
import kotlinx.datetime.TimeZone
import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration
import kotlin.time.Clock

/** Wires the framework-free use cases to their adapters. */
@Configuration(proxyBeanMethods = false)
class UseCaseConfiguration {
    @Bean
    fun localCalendar(): LocalCalendar = LocalCalendar(Clock.System, TimeZone.currentSystemDefault())

    @Bean
    fun dealSummaries(organizations: OrganizationRepository, contacts: ContactRepository, calendar: LocalCalendar) =
        DealSummaries(organizations, contacts, calendar)

    @Bean
    fun organizationService(
        organizations: OrganizationRepository,
        contacts: ContactRepository,
        deals: DealRepository,
        dealSummaries: DealSummaries,
        transactions: Transactions,
    ) = OrganizationService(organizations, contacts, deals, dealSummaries, transactions)

    @Bean
    fun contactService(
        contacts: ContactRepository,
        organizations: OrganizationRepository,
        deals: DealRepository,
        activities: ActivityRepository,
        dealSummaries: DealSummaries,
        transactions: Transactions,
    ) = ContactService(contacts, organizations, deals, activities, dealSummaries, transactions)

    @Bean
    fun dealService(
        deals: DealRepository,
        organizations: OrganizationRepository,
        contacts: ContactRepository,
        activities: ActivityRepository,
        stageChanges: StageChangeRepository,
        dealSummaries: DealSummaries,
        transactions: Transactions,
        calendar: LocalCalendar,
    ) = DealService(deals, organizations, contacts, activities, stageChanges, dealSummaries, transactions, calendar)

    @Bean
    fun activityService(activities: ActivityRepository, contacts: ContactRepository, deals: DealRepository) =
        ActivityService(activities, contacts, deals)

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
        calendar: LocalCalendar,
    ) = DashboardService(deals, contacts, activities, stageChanges, calendar)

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
