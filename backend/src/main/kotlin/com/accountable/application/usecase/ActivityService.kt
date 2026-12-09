package com.accountable.application.usecase

import com.accountable.application.port.inbound.ActivityUseCases
import com.accountable.application.port.inbound.Outcome
import com.accountable.application.port.outbound.ActivityRepository
import com.accountable.application.port.outbound.ContactRepository
import com.accountable.application.port.outbound.DealRepository
import com.accountable.domain.model.Activity
import com.accountable.domain.model.ActivitySubject

class ActivityService(
    private val activities: ActivityRepository,
    private val contacts: ContactRepository,
    private val deals: DealRepository,
) : ActivityUseCases {
    override fun create(activity: Activity): Outcome<Activity> {
        val errors = validate(activity)
        if (errors.isNotEmpty()) return Outcome.Invalid(errors)
        return Outcome.Success(activities.save(activity.copy(id = null)))
    }

    override fun update(id: Long, activity: Activity): Outcome<Activity> {
        activities.findById(id) ?: return notFound(id)
        val errors = validate(activity)
        if (errors.isNotEmpty()) return Outcome.Invalid(errors)
        return Outcome.Success(activities.save(activity.copy(id = id)))
    }

    override fun setCompleted(id: Long, completed: Boolean): Outcome<Activity> {
        val activity = activities.findById(id) ?: return notFound(id)
        return Outcome.Success(activities.save(activity.copy(completed = completed)))
    }

    override fun delete(id: Long): Outcome<Unit> {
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

    private fun notFound(id: Long) = Outcome.NotFound("Activity $id was not found.")
}
