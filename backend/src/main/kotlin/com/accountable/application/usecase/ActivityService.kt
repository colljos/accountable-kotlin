package com.accountable.application.usecase

import com.accountable.application.port.inbound.ActivityUseCases
import com.accountable.application.port.inbound.Caller
import com.accountable.application.port.inbound.Outcome
import com.accountable.application.port.outbound.ActivityRepository
import com.accountable.application.port.outbound.ContactRepository
import com.accountable.application.port.outbound.DealRepository
import com.accountable.domain.model.Activity
import com.accountable.domain.model.ActivitySubject
import com.accountable.domain.model.Authorship
import com.accountable.domain.model.TimelineEntry.ActivityEntry

class ActivityService(
    private val activities: ActivityRepository,
    private val contacts: ContactRepository,
    private val deals: DealRepository,
    private val addedByNames: AddedByNames,
) : ActivityUseCases {
    override fun create(activity: Activity, caller: Caller): Outcome<ActivityEntry> {
        val errors = validate(activity)
        if (errors.isNotEmpty()) return Outcome.Invalid(errors)
        return save(activity.copy(id = null, authorship = Authorship.addedBy(caller.person.id)))
    }

    override fun update(id: Long, activity: Activity, caller: Caller): Outcome<ActivityEntry> {
        val existing = activities.findById(id) ?: return notFound(id)
        val errors = validate(activity)
        if (errors.isNotEmpty()) return Outcome.Invalid(errors)
        return save(activity.copy(id = id, authorship = existing.authorship.changed(by = caller.person.id)))
    }

    override fun setCompleted(id: Long, completed: Boolean, caller: Caller): Outcome<ActivityEntry> {
        val activity = activities.findById(id) ?: return notFound(id)
        val authorship = activity.authorship.changed(by = caller.person.id)
        return save(activity.copy(completed = completed, authorship = authorship))
    }

    override fun delete(id: Long, caller: Caller): Outcome<Unit> {
        activities.findById(id) ?: return notFound(id)
        activities.deleteById(id)
        return Outcome.Success(Unit)
    }

    private fun validate(activity: Activity): Map<String, String> = activity.validate() + buildMap {
        when (val subject = activity.subject) {
            is ActivitySubject.OfContact ->
                if (contacts.findById(subject.contactId) == null) put("contactId", "Choose an existing contact.")
            is ActivitySubject.OfDeal ->
                if (deals.findById(subject.dealId) == null) put("dealId", "Choose an existing deal.")
        }
    }

    private fun save(activity: Activity): Outcome<ActivityEntry> =
        Outcome.Success(addedByNames.entries(listOf(activities.save(activity))).single())

    private fun notFound(id: Long) = Outcome.NotFound("Activity $id was not found.")
}
