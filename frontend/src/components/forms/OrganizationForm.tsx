import { api } from '../../api/client';
import { useSaveMutation } from '../../api/queries';
import type { Organization, OrganizationInput } from '../../api/types';
import { Field, FormModal, useFormState } from './FormKit';

interface OrganizationFormProps {
  organization?: Organization;
  onClose: () => void;
  onSaved?: (organization: Organization) => void;
}

export function OrganizationForm({
  organization,
  onClose,
  onSaved,
}: OrganizationFormProps) {
  const form = useFormState<OrganizationInput>({
    name: organization?.name ?? '',
    website: organization?.website ?? '',
    industry: organization?.industry ?? '',
    notes: organization?.notes ?? '',
  });
  const save = useSaveMutation((input: OrganizationInput) =>
    organization
      ? api.organizations.update(organization.id, input)
      : api.organizations.create(input),
  );

  const submit = () => {
    if (!form.values.name.trim()) {
      form.setErrors({ name: 'Enter a name.' });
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

  return (
    <FormModal
      title={organization ? 'Edit organization' : 'New organization'}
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
      <Field label="Industry" error={form.errors.industry}>
        {(props) => (
          <input
            {...props}
            value={form.values.industry}
            onChange={(event) => form.setField('industry', event.target.value)}
          />
        )}
      </Field>
      <Field label="Website" error={form.errors.website}>
        {(props) => (
          <input
            {...props}
            placeholder="example.com"
            value={form.values.website}
            onChange={(event) => form.setField('website', event.target.value)}
          />
        )}
      </Field>
      <Field label="Notes" error={form.errors.notes}>
        {(props) => (
          <textarea
            {...props}
            rows={4}
            value={form.values.notes}
            onChange={(event) => form.setField('notes', event.target.value)}
          />
        )}
      </Field>
    </FormModal>
  );
}
