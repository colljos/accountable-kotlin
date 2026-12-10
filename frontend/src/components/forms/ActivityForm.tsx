import { api } from '../../api/client';
import { useSaveMutation } from '../../api/queries';
import type { Activity, ActivityInput, ActivityType } from '../../api/types';
import { ACTIVITY_TYPES } from '../../lib/domain';
import { nowLocalInput } from '../../lib/format';
import { Field, FormModal, useFormState } from './FormKit';

interface ActivityFormProps {
  activity?: Activity;
  /** The contact or deal a new activity is logged against. */
  subject: { contactId: number } | { dealId: number };
  subjectName: string;
  onClose: () => void;
}

interface ActivityFormValues {
  type: ActivityType;
  description: string;
  occurredAt: string;
  followUpDate: string;
  completed: boolean;
}

export function ActivityForm({
  activity,
  subject,
  subjectName,
  onClose,
}: ActivityFormProps) {
  const form = useFormState<ActivityFormValues>({
    type: activity?.type ?? 'NOTE',
    description: activity?.description ?? '',
    occurredAt: activity?.occurredAt.slice(0, 16) ?? nowLocalInput(),
    followUpDate: activity?.followUpDate ?? '',
    completed: activity?.completed ?? false,
  });
  const save = useSaveMutation((input: ActivityInput) =>
    activity
      ? api.activities.update(activity.id, input)
      : api.activities.create(input),
  );

  const submit = () => {
    const errors: Record<string, string> = {};
    if (!form.values.description.trim())
      errors.description = 'Enter a description.';
    if (!form.values.occurredAt) errors.occurredAt = 'Enter when it happened.';
    if (Object.keys(errors).length > 0) {
      form.setErrors(errors);
      return;
    }
    const link = activity
      ? { contactId: activity.contactId, dealId: activity.dealId }
      : {
          contactId: 'contactId' in subject ? subject.contactId : null,
          dealId: 'dealId' in subject ? subject.dealId : null,
        };
    save.mutate(
      {
        type: form.values.type,
        description: form.values.description,
        occurredAt: form.values.occurredAt,
        followUpDate: form.values.followUpDate || null,
        completed: form.values.followUpDate ? form.values.completed : false,
        ...link,
      },
      { onSuccess: onClose, onError: form.showError },
    );
  };

  return (
    <FormModal
      title={activity ? 'Edit activity' : `Log activity for ${subjectName}`}
      onClose={onClose}
      onSubmit={submit}
      saving={save.isPending}
      formError={form.formError}
      submitLabel={activity ? 'Save' : 'Log activity'}
    >
      <Field label="Type" error={form.errors.type}>
        {(props) => (
          <select
            {...props}
            value={form.values.type}
            onChange={(event) =>
              form.setField('type', event.target.value as ActivityType)
            }
          >
            {ACTIVITY_TYPES.map((item) => (
              <option key={item.type} value={item.type}>
                {item.label}
              </option>
            ))}
          </select>
        )}
      </Field>
      <Field label="Description" error={form.errors.description}>
        {(props) => (
          <textarea
            {...props}
            rows={3}
            value={form.values.description}
            onChange={(event) =>
              form.setField('description', event.target.value)
            }
          />
        )}
      </Field>
      <div className="field-row">
        <Field label="When" error={form.errors.occurredAt}>
          {(props) => (
            <input
              {...props}
              type="datetime-local"
              value={form.values.occurredAt}
              onChange={(event) =>
                form.setField('occurredAt', event.target.value)
              }
            />
          )}
        </Field>
        <Field
          label="Follow-up date"
          error={form.errors.followUpDate}
          hint="Optional. Shows on the dashboard until done."
        >
          {(props) => (
            <input
              {...props}
              type="date"
              value={form.values.followUpDate}
              onChange={(event) =>
                form.setField('followUpDate', event.target.value)
              }
            />
          )}
        </Field>
      </div>
      {form.values.followUpDate && (
        <label className="checkbox">
          <input
            type="checkbox"
            checked={form.values.completed}
            onChange={(event) =>
              form.setField('completed', event.target.checked)
            }
          />
          Follow-up done
        </label>
      )}
    </FormModal>
  );
}
