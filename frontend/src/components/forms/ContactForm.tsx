import { api } from '../../api/client';
import { useOrganizations, useSaveMutation } from '../../api/queries';
import type { Contact, ContactInput, ContactStatus } from '../../api/types';
import { CONTACT_STATUSES } from '../../lib/domain';
import { Field, FormModal, optionalId, useFormState } from './FormKit';

interface ContactFormProps {
  contact?: Contact;
  defaultOrganizationId?: number | null;
  onClose: () => void;
  onSaved?: (contact: Contact) => void;
}

const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export function ContactForm({
  contact,
  defaultOrganizationId = null,
  onClose,
  onSaved,
}: ContactFormProps) {
  const organizations = useOrganizations();
  const form = useFormState<ContactInput>({
    name: contact?.name ?? '',
    email: contact?.email ?? '',
    phone: contact?.phone ?? '',
    jobTitle: contact?.jobTitle ?? '',
    organizationId: contact ? contact.organizationId : defaultOrganizationId,
    status: contact?.status ?? 'LEAD',
  });
  const save = useSaveMutation((input: ContactInput) =>
    contact
      ? api.contacts.update(contact.id, input)
      : api.contacts.create(input),
  );

  const submit = () => {
    const errors: Record<string, string> = {};
    if (!form.values.name.trim()) errors.name = 'Enter a name.';
    if (
      form.values.email.trim() &&
      !EMAIL_PATTERN.test(form.values.email.trim())
    )
      errors.email = 'Enter a valid email address.';
    if (Object.keys(errors).length > 0) {
      form.setErrors(errors);
      return;
    }
    save.mutate(form.values, {
      onSuccess: (saved) => {
        onSaved?.(saved);
        onClose();
      },
      onError: form.showError,
    });
  };

  const sortedOrganizations = [...(organizations.data ?? [])].sort((a, b) =>
    a.name.localeCompare(b.name),
  );

  return (
    <FormModal
      title={contact ? 'Edit contact' : 'New contact'}
      onClose={onClose}
      onSubmit={submit}
      saving={save.isPending}
      formError={form.formError}
    >
      <Field label="Name" error={form.errors.name}>
        {(props) => (
          <input
            {...props}
            value={form.values.name}
            onChange={(event) => form.setField('name', event.target.value)}
          />
        )}
      </Field>
      <Field label="Status" error={form.errors.status}>
        {(props) => (
          <select
            {...props}
            value={form.values.status}
            onChange={(event) =>
              form.setField('status', event.target.value as ContactStatus)
            }
          >
            {CONTACT_STATUSES.map((item) => (
              <option key={item.status} value={item.status}>
                {item.label}
              </option>
            ))}
          </select>
        )}
      </Field>
      <Field label="Organization" error={form.errors.organizationId}>
        {(props) => (
          <select
            {...props}
            value={form.values.organizationId ?? ''}
            onChange={(event) =>
              form.setField('organizationId', optionalId(event.target.value))
            }
          >
            <option value="">No organization</option>
            {sortedOrganizations.map((organization) => (
              <option key={organization.id} value={organization.id}>
                {organization.name}
              </option>
            ))}
          </select>
        )}
      </Field>
      <Field label="Job title" error={form.errors.jobTitle}>
        {(props) => (
          <input
            {...props}
            value={form.values.jobTitle}
            onChange={(event) => form.setField('jobTitle', event.target.value)}
          />
        )}
      </Field>
      <Field label="Email" error={form.errors.email}>
        {(props) => (
          <input
            {...props}
            type="email"
            value={form.values.email}
            onChange={(event) => form.setField('email', event.target.value)}
          />
        )}
      </Field>
      <Field label="Phone" error={form.errors.phone}>
        {(props) => (
          <input
            {...props}
            type="tel"
            value={form.values.phone}
            onChange={(event) => form.setField('phone', event.target.value)}
          />
        )}
      </Field>
    </FormModal>
  );
}
