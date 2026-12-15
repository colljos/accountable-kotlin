package com.accountable.application.usecase

import com.accountable.domain.model.Activity
import com.accountable.domain.model.ActivitySubject
import com.accountable.domain.model.ActivityType
import com.accountable.domain.model.ActivityType.CALL
import com.accountable.domain.model.ActivityType.EMAIL
import com.accountable.domain.model.ActivityType.NOTE
import com.accountable.domain.model.Authorship.Companion.SAMPLE_DATA
import com.accountable.domain.model.Contact
import com.accountable.domain.model.ContactStatus
import com.accountable.domain.model.ContactStatus.CUSTOMER
import com.accountable.domain.model.ContactStatus.LEAD
import com.accountable.domain.model.ContactStatus.QUALIFIED
import com.accountable.domain.model.Deal
import com.accountable.domain.model.DealStage
import com.accountable.domain.model.Organization
import com.accountable.domain.model.StageChange
import kotlinx.datetime.DateTimeUnit
import kotlinx.datetime.LocalDate
import kotlinx.datetime.LocalDateTime
import kotlinx.datetime.LocalTime
import kotlinx.datetime.TimeZone
import kotlinx.datetime.minus
import kotlinx.datetime.plus
import kotlinx.datetime.toInstant
import kotlinx.datetime.toLocalDateTime
import kotlin.time.Duration.Companion.hours

private val PLACEHOLDER_SUBJECT = ActivitySubject.OfContact(0)

private class SampleDates(val today: LocalDate, private val now: LocalDateTime) {
    val firstOfMonth = LocalDate(today.year, today.month, 1)

    fun inDays(days: Int): LocalDate = today.plus(days, DateTimeUnit.DAY)

    fun monthsAgo(months: Int, day: Int): LocalDate =
        firstOfMonth.minus(months, DateTimeUnit.MONTH).plus(day - 1, DateTimeUnit.DAY)

    fun at(date: LocalDate, hour: Int, minute: Int = 0): LocalDateTime =
        minOf(LocalDateTime(date, LocalTime(hour, minute)), now)

    fun hoursAgo(hours: Int): LocalDateTime =
        now.toInstant(TimeZone.UTC).minus(hours.hours).toLocalDateTime(TimeZone.UTC)
}

/**
 * Realistic sample records, dated relative to today so that every screen looks current: deals won this month
 * and in past months, open deals closing soon and a few running late, and follow-ups due soon and overdue.
 * No one added them, so they show Sample data as who added them.
 */
object SampleData {
    data class SampleContact(val contact: Contact, val organization: String?)

    data class SampleDeal(val deal: Deal, val organization: String?, val mainContact: String?)

    data class SampleActivity(val activity: Activity, val contactName: String? = null, val dealName: String? = null)

    data class SampleStageChange(val stageChange: StageChange, val dealName: String)

    data class Records(
        val organizations: List<Organization>,
        val contacts: List<SampleContact>,
        val deals: List<SampleDeal>,
        val activities: List<SampleActivity>,
        val stageChanges: List<SampleStageChange>,
    )

    fun build(today: LocalDate, now: LocalDateTime): Records {
        val dates = SampleDates(today, now)
        val deals = SampleDealRecords.build(dates)
        return Records(
            organizations = SampleOrganizationRecords.build(),
            contacts = SampleContactRecords.build(),
            deals = deals,
            activities = SampleActivityRecords.build(dates),
            stageChanges = SampleStageChangeRecords.build(deals, dates),
        )
    }
}

private object SampleOrganizationRecords {
    fun build() = listOf(
        Organization(
            name = "Northstar Labs", website = "northstarlabs.com", industry = "Technology",
            notes = "Product analytics team of 60. Prefers short weekly check-ins.",
            authorship = SAMPLE_DATA,
        ),
        Organization(
            name = "Atlas Freight", website = "atlasfreight.com", industry = "Logistics",
            notes = "Regional carrier with 140 trucks. Renewal decisions are made in the first quarter.",
            authorship = SAMPLE_DATA,
        ),
        Organization(
            name = "Dovetail Health", website = "dovetailhealth.org", industry = "Healthcare",
            notes = "Group of six outpatient clinics. Procurement needs two quotes.",
            authorship = SAMPLE_DATA,
        ),
        Organization(
            name = "Cedar & Stone", website = "cedarandstone.com", industry = "Retail",
            notes = "Home goods retailer with 12 stores.",
            authorship = SAMPLE_DATA,
        ),
        Organization(
            name = "Copperline Co.", website = "copperline.co", industry = "Manufacturing",
            notes = "Long-standing customer. Two plants in Ohio.",
            authorship = SAMPLE_DATA,
        ),
        Organization(
            name = "Pioneer Analytics", website = "pioneeranalytics.com", industry = "Finance",
            notes = "Investment research firm. Budget cycle runs April to March.",
            authorship = SAMPLE_DATA,
        ),
        Organization(
            name = "Calyx Studio", website = "calyx.studio", industry = "Design",
            notes = "Brand and product design agency.",
            authorship = SAMPLE_DATA,
        ),
        Organization(
            name = "Granite Works", website = "graniteworks.com", industry = "Construction",
            notes = "Commercial builder. Safety compliance is a priority.",
            authorship = SAMPLE_DATA,
        ),
        Organization(
            name = "Harbor & Pine", website = "harborandpine.com", industry = "Hospitality",
            notes = "Boutique hotel group with four properties.",
            authorship = SAMPLE_DATA,
        ),
        Organization(
            name = "Brightpath Software", website = "brightpath.io", industry = "Technology",
            notes = "Growing software company, 35 staff.",
            authorship = SAMPLE_DATA,
        ),
    )

}

private object SampleContactRecords {
    fun build() = listOf(
        contact("Jamie Park", "Head of Operations", "Northstar Labs", CUSTOMER,
            "jamie.park@northstarlabs.com", "+1 415 555 0142"),
        contact("Priya Nair", "Chief Technology Officer", "Northstar Labs", QUALIFIED,
            "priya.nair@northstarlabs.com", "+1 415 555 0178"),
        contact("Maya Chen", "VP Logistics", "Atlas Freight", QUALIFIED,
            "maya.chen@atlasfreight.com", "+1 312 555 0119"),
        contact("Luis Ortega", "Fleet Manager", "Atlas Freight", LEAD,
            "luis.ortega@atlasfreight.com", "+1 312 555 0164"),
        contact("Erin Fox", "Practice Director", "Dovetail Health", QUALIFIED,
            "erin.fox@dovetailhealth.org", "+1 617 555 0131"),
        contact("Morgan Lee", "Store Operations Lead", "Cedar & Stone", LEAD,
            "morgan.lee@cedarandstone.com", "+1 503 555 0187"),
        contact("Eli Ward", "Plant Manager", "Copperline Co.", CUSTOMER,
            "eli.ward@copperline.co", "+1 614 555 0125"),
        contact("Ava Brooks", "Procurement Manager", "Copperline Co.", QUALIFIED,
            "ava.brooks@copperline.co", "+1 614 555 0153"),
        contact("Theo Grant", "Finance Director", "Pioneer Analytics", QUALIFIED,
            "theo.grant@pioneeranalytics.com", "+1 212 555 0108"),
        contact("Robin Mills", "Studio Director", "Calyx Studio", CUSTOMER,
            "robin@calyx.studio", "+1 718 555 0190"),
        contact("Imani Reed", "Project Executive", "Granite Works", CUSTOMER,
            "imani.reed@graniteworks.com", "+1 404 555 0146"),
        contact("Noah Kim", "General Manager", "Harbor & Pine", LEAD,
            "noah.kim@harborandpine.com", "+1 206 555 0172"),
        contact("Drew Cole", "Operations Manager", "Harbor & Pine", QUALIFIED,
            "drew.cole@harborandpine.com", "+1 206 555 0115"),
        contact("Jules Hart", "Founder", "Brightpath Software", LEAD,
            "jules@brightpath.io", "+1 512 555 0137"),
        contact("Lee Tran", "Marketing Lead", "Brightpath Software", CUSTOMER,
            "lee.tran@brightpath.io", "+1 512 555 0168"),
        contact("Sam Wong", "Independent Consultant", null, LEAD,
            "sam.wong@example.com", "+1 646 555 0123"),
    )

    private fun contact(
        name: String,
        title: String,
        organization: String?,
        status: ContactStatus,
        email: String,
        phone: String,
    ) = SampleData.SampleContact(
        Contact(name = name, email = email, phone = phone, jobTitle = title, status = status, authorship = SAMPLE_DATA),
        organization,
    )
}

private object SampleDealRecords {
    fun build(dates: SampleDates): List<SampleData.SampleDeal> =
        newDeals(dates) +
            qualifiedDeals(dates) +
            proposalDeals(dates) +
            negotiationDeals(dates) +
            currentWins(dates) +
            pastWins(dates) +
            lostDeals(dates)

    private fun newDeals(dates: SampleDates) = listOf(
        deal(
            "Store analytics pilot", DealStage.NEW, 18_000, dates.inDays(12),
            "Cedar & Stone", "Morgan Lee",
        ),
        deal(
            "Developer workspace licenses", DealStage.NEW, 22_000, dates.inDays(34),
            "Brightpath Software", "Jules Hart",
        ),
        deal("Advisory retainer", DealStage.NEW, 13_500, dates.inDays(40), null, "Sam Wong"),
        deal(
            "Guest feedback platform", DealStage.NEW, 16_500, dates.inDays(55),
            "Harbor & Pine", "Noah Kim",
        ),
    )

    private fun qualifiedDeals(dates: SampleDates) = listOf(
        deal("Clinic scheduling upgrade", DealStage.QUALIFIED, 24_000, dates.inDays(-6), "Dovetail Health", "Erin Fox"),
        deal("Event booking system", DealStage.QUALIFIED, 19_500, dates.inDays(30), "Harbor & Pine", "Drew Cole"),
        deal("Supplier portal", DealStage.QUALIFIED, 16_000, dates.inDays(42), "Copperline Co.", "Ava Brooks"),
        deal("Reporting automation", DealStage.QUALIFIED, 32_500, dates.inDays(60), "Pioneer Analytics", "Theo Grant"),
    )

    private fun proposalDeals(dates: SampleDates) = listOf(
        deal(
            "Analytics platform expansion", DealStage.PROPOSAL, 28_000, dates.inDays(7),
            "Northstar Labs", "Jamie Park",
        ),
        deal(
            "Forecasting toolkit", DealStage.PROPOSAL, 21_000, dates.inDays(27),
            "Pioneer Analytics", "Theo Grant",
        ),
        deal(
            "Data platform migration", DealStage.PROPOSAL, 17_000, dates.inDays(48),
            "Northstar Labs", "Priya Nair",
        ),
    )

    private fun negotiationDeals(dates: SampleDates) = listOf(
        deal("Route planning rollout", DealStage.NEGOTIATION, 32_000, dates.inDays(-7), "Atlas Freight", "Maya Chen"),
        deal("Production line sensors", DealStage.NEGOTIATION, 18_000, dates.inDays(10), "Copperline Co.", "Eli Ward"),
        deal("Brand refresh retainer", DealStage.NEGOTIATION, 8_000, dates.inDays(20), "Calyx Studio", "Robin Mills"),
    )

    private fun currentWins(dates: SampleDates) = listOf(
        deal("Design system build", DealStage.WON, 16_400, dates.today, "Calyx Studio", "Robin Mills"),
        deal("Site safety app", DealStage.WON, 22_000, dates.firstOfMonth, "Granite Works", "Imani Reed"),
        deal("Analytics onboarding", DealStage.WON, 18_500, dates.monthsAgo(1, 18), "Northstar Labs", "Jamie Park"),
        deal("Maintenance contract", DealStage.WON, 26_000, dates.monthsAgo(2, 9), "Copperline Co.", "Eli Ward"),
        deal("Project portal", DealStage.WON, 14_000, dates.monthsAgo(3, 22), "Granite Works", "Imani Reed"),
    )

    private fun pastWins(dates: SampleDates) = listOf(
        deal("Dispatch dashboard", DealStage.WON, 11_500, dates.monthsAgo(5, 14), "Atlas Freight", "Maya Chen"),
        deal("Website redesign", DealStage.WON, 9_800, dates.monthsAgo(6, 3), "Calyx Studio", "Robin Mills"),
        deal("Insights subscription", DealStage.WON, 12_000, dates.monthsAgo(8, 25), "Brightpath Software", "Lee Tran"),
        deal("Quality tracking", DealStage.WON, 15_500, dates.monthsAgo(10, 11), "Copperline Co.", "Eli Ward"),
        deal("Team workshops", DealStage.WON, 7_500, dates.monthsAgo(11, 6), "Northstar Labs", "Jamie Park"),
    )

    private fun lostDeals(dates: SampleDates) = listOf(
        deal("Spa booking integration", DealStage.LOST, 20_000, dates.inDays(-3), "Harbor & Pine", "Drew Cole"),
        deal("Ad analytics bundle", DealStage.LOST, 14_000, dates.inDays(-12), "Brightpath Software", "Lee Tran"),
        deal("Patient portal", DealStage.LOST, 25_000, dates.monthsAgo(2, 15), "Dovetail Health", "Erin Fox"),
        deal("Warehouse sensors", DealStage.LOST, 9_000, dates.monthsAgo(4, 20), "Atlas Freight", "Luis Ortega"),
    )

    private fun deal(
        name: String,
        stage: DealStage,
        valueUsd: Long,
        closeDate: LocalDate,
        organization: String?,
        mainContact: String?,
    ) = SampleData.SampleDeal(
        Deal(name = name, stage = stage, valueUsd = valueUsd, closeDate = closeDate, authorship = SAMPLE_DATA),
        organization,
        mainContact,
    )
}

private object SampleActivityRecords {
    fun build(dates: SampleDates) = currentActivities(dates) + pastActivities(dates)

    private fun currentActivities(dates: SampleDates) = openActivities(dates) + completedActivities(dates)

    private fun openActivities(dates: SampleDates) = listOf(
        activity(
            EMAIL,
            "Sent the revised proposal with phased rollout pricing.",
            dates.at(dates.inDays(-1), 15, 10),
            followUpDate = dates.today,
            deal = "Analytics platform expansion",
        ),
        activity(
            CALL,
            "Discussed contract terms. Legal is reviewing the liability cap.",
            dates.hoursAgo(3),
            followUpDate = dates.today,
            contact = "Maya Chen",
        ),
        activity(
            EMAIL,
            "Asked for feedback on pricing tiers after the demo.",
            dates.at(dates.inDays(-9), 11, 30),
            followUpDate = dates.inDays(-2),
            deal = "Clinic scheduling upgrade",
        ),
        activity(
            CALL,
            "Agreed to confirm sensor installation dates with the plant team.",
            dates.at(dates.inDays(-6), 14),
            followUpDate = dates.inDays(-1),
            contact = "Eli Ward",
        ),
        activity(
            NOTE,
            "Morgan wants a project outline before the store managers meeting.",
            dates.at(dates.inDays(-2), 10, 15),
            followUpDate = dates.inDays(1),
            deal = "Store analytics pilot",
        ),
        activity(
            EMAIL,
            "Shared a customer case study from a similar software company.",
            dates.at(dates.inDays(-3), 16, 45),
            followUpDate = dates.inDays(3),
            contact = "Jules Hart",
        ),
        activity(
            CALL,
            "Theo expects budget approval at the next finance review.",
            dates.at(dates.inDays(-4), 9, 30),
            followUpDate = dates.inDays(5),
            deal = "Forecasting toolkit",
        ),
        activity(
            NOTE,
            "Drew asked for a site walk-through at the harbor property.",
            dates.at(dates.inDays(-5), 13),
            followUpDate = dates.inDays(8),
            contact = "Drew Cole",
        ),
    )

    private fun completedActivities(dates: SampleDates) = listOf(
        activity(
            CALL,
            "Introductory call. Priya is evaluating three vendors.",
            dates.at(dates.inDays(-12), 10),
            followUpDate = dates.inDays(-8),
            completed = true,
            contact = "Priya Nair",
        ),
    )

    private fun pastActivities(dates: SampleDates) = listOf(
        activity(
            EMAIL,
            "Sent the security questionnaire responses.",
            dates.at(dates.inDays(-15), 12, 20),
            followUpDate = dates.inDays(-10),
            completed = true,
            deal = "Data platform migration",
        ),
        activity(
            CALL,
            "Kick-off call for the design system build. Scope confirmed.",
            dates.at(dates.today, 9),
            deal = "Design system build",
        ),
        activity(
            NOTE,
            "Robin prefers a monthly retainer over project fees.",
            dates.at(dates.inDays(-8), 17),
            contact = "Robin Mills",
        ),
        activity(
            CALL,
            "Weekly check-in. Adoption is ahead of plan.",
            dates.at(dates.inDays(-1), 11),
            contact = "Jamie Park",
        ),
        activity(
            EMAIL,
            "Sent route optimisation results from the pilot depot.",
            dates.at(dates.inDays(-11), 8, 45),
            deal = "Route planning rollout",
        ),
        activity(
            NOTE,
            "Lost to an in-house build. Revisit in six months.",
            dates.at(dates.inDays(-3), 16, 30),
            deal = "Spa booking integration",
        ),
        activity(
            EMAIL,
            "Requested references from two healthcare customers.",
            dates.at(dates.inDays(-20), 14, 10),
            contact = "Erin Fox",
        ),
        activity(
            CALL,
            "Luis is interested in fleet tracking for next year.",
            dates.at(dates.inDays(-25), 15, 40),
            contact = "Luis Ortega",
        ),
        activity(
            NOTE,
            "Noah met us at the hospitality trade show.",
            dates.at(dates.inDays(-30), 12),
            contact = "Noah Kim",
        ),
    )

    private fun activity(
        type: ActivityType,
        description: String,
        occurredAt: LocalDateTime,
        followUpDate: LocalDate? = null,
        completed: Boolean = false,
        contact: String? = null,
        deal: String? = null,
    ) = SampleData.SampleActivity(
        Activity(
            type = type,
            description = description,
            occurredAt = occurredAt,
            followUpDate = followUpDate,
            completed = completed,
            subject = PLACEHOLDER_SUBJECT,
            authorship = SAMPLE_DATA,
        ),
        contact,
        deal,
    )

}

private object SampleStageChangeRecords {
    fun build(deals: List<SampleData.SampleDeal>, dates: SampleDates): List<SampleData.SampleStageChange> {
        val closedChanges = deals.filter { !it.deal.isOpen }.map { sample ->
            val from = if (sample.deal.stage == DealStage.WON) DealStage.NEGOTIATION else DealStage.PROPOSAL
            stageChange(sample.deal.name, from, sample.deal.stage, dates.at(sample.deal.closeDate, 16))
        }
        return closedChanges + listOf(
            stageChange("Route planning rollout", DealStage.PROPOSAL, DealStage.NEGOTIATION, dates.hoursAgo(1)),
            stageChange(
                "Analytics platform expansion", DealStage.QUALIFIED, DealStage.PROPOSAL,
                dates.at(dates.inDays(-5), 10, 30),
            ),
            stageChange(
                "Reporting automation", DealStage.NEW, DealStage.QUALIFIED,
                dates.at(dates.inDays(-3), 15),
            ),
            stageChange(
                "Production line sensors", DealStage.PROPOSAL, DealStage.NEGOTIATION,
                dates.at(dates.inDays(-9), 11),
            ),
            stageChange(
                "Forecasting toolkit", DealStage.QUALIFIED, DealStage.PROPOSAL,
                dates.at(dates.inDays(-14), 9, 15),
            ),
        )
    }

    private fun stageChange(dealName: String, from: DealStage, to: DealStage, occurredAt: LocalDateTime) =
        SampleData.SampleStageChange(
            StageChange(dealId = 0, fromStage = from, toStage = to, occurredAt = occurredAt),
            dealName,
        )

}
