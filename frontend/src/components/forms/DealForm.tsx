import { api } from '../../api/client';
import {
  useContacts,
  useOrganizations,
  useSaveMutation,
} from '../../api/queries';
import type {
  Contact,
  Deal,
  DealInput,
  Organization,
  Stage,
} from '../../api/types';
import { STAGE_BY_KEY, STAGES } from '../../lib/domain';
import { parseLocalDate, toIsoDate, todayIso } from '../../lib/format';
import { Field, FormModal, optionalId, useFormState } from './FormKit';

interface DealFormProps {
  deal?: Deal;
  defaultStage?: Stage;
  defaultOrganizationId?: number | null;
  defaultMainContactId?: number | null;
  onClose: () => void;
  onSaved?: (deal: Deal) => void;
}

interface DealFormValues {
  name: string;
  organizationId: number | null;
  mainContactId: number | null;
  stage: Stage;
  valueUsd: string;
  probability: string;
  closeDate: string;
}

const inThirtyDays = () => {
  const date = parseLocalDate(todayIso());
  date.setDate(date.getDate() + 30);
  return toIsoDate(date);
};

type DealFormState = ReturnType<typeof useFormState<DealFormValues>>;

function initialDealFormValues(
  deal: Deal | undefined,
  defaultStage: Stage,
  defaultOrganizationId: number | null,
  defaultMainContactId: number | null,
): DealFormValues {
  return {
    name: deal?.name ?? '',
    organizationId: deal ? deal.organizationId : defaultOrganizationId,
    mainContactId: deal ? deal.mainContactId : defaultMainContactId,
    stage: deal?.stage ?? defaultStage,
    valueUsd: deal ? String(deal.valueUsd) : '',
    probability: String(
      deal?.probability ?? STAGE_BY_KEY[defaultStage].defaultProbability,
    ),
    closeDate: deal?.closeDate ?? inThirtyDays(),
  };
}

function changeDealStage(
  form: DealFormState,
  deal: Deal | undefined,
  stage: Stage,
) {
  form.setField('stage', stage);
  form.setField('probability', String(STAGE_BY_KEY[stage].defaultProbability));
  if (!STAGE_BY_KEY[stage].open && stage !== deal?.stage)
    form.setField('closeDate', todayIso());
}

function DealFormFields({
  deal,
  form,
  organizations,
  contacts,
  onStageChange,
}: {
  deal?: Deal;
  form: DealFormState;
  organizations: Organization[];
  contacts: Contact[];
  onStageChange: (stage: Stage) => void;
}) {
  const sortedOrganizations = [...organizations].sort((a, b) =>
    a.name.localeCompare(b.name),
  );
  const sortedContacts = [...contacts].sort((a, b) =>
    a.name.localeCompare(b.name),
  );

  return (
    <>
      <Field label="Name" error={form.errors.name}>
        {(props) => (
          <input
            {...props}
            value={form.values.name}
            onChange={(event) => form.setField('name', event.target.value)}
          />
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
      <Field label="Main contact" error={form.errors.mainContactId}>
        {(props) => (
          <select
            {...props}
            value={form.values.mainContactId ?? ''}
            onChange={(event) =>
              form.setField('mainContactId', optionalId(event.target.value))
            }
          >
            <option value="">No main contact</option>
            {sortedContacts.map((contact) => (
              <option key={contact.id} value={contact.id}>
                {contact.organizationName
                  ? `${contact.name} · ${contact.organizationName}`
                  : contact.name}
              </option>
            ))}
          </select>
        )}
      </Field>
      <Field
        label="Stage"
        error={form.errors.stage}
        hint={
          deal
            ? 'Changing the stage sets the probability to the stage default.'
            : undefined
        }
      >
        {(props) => (
          <select
            {...props}
            value={form.values.stage}
            onChange={(event) => onStageChange(event.target.value as Stage)}
          >
            {STAGES.map((info) => (
              <option key={info.stage} value={info.stage}>
                {info.label}
              </option>
            ))}
          </select>
        )}
      </Field>
      <div className="field-row">
        <Field label="Value (USD)" error={form.errors.valueUsd}>
          {(props) => (
            <input
              {...props}
              type="number"
              min={0}
              step={1}
              inputMode="numeric"
              value={form.values.valueUsd}
              onChange={(event) =>
                form.setField('valueUsd', event.target.value)
              }
            />
          )}
        </Field>
        <Field label="Probability (%)" error={form.errors.probability}>
          {(props) => (
            <input
              {...props}
              type="number"
              min={0}
              max={100}
              step={1}
              value={form.values.probability}
              onChange={(event) =>
                form.setField('probability', event.target.value)
              }
            />
          )}
        </Field>
      </div>
      <Field
        label={
          STAGE_BY_KEY[form.values.stage].open
            ? 'Expected close date'
            : 'Close date'
        }
        error={form.errors.closeDate}
      >
        {(props) => (
          <input
            {...props}
            type="date"
            value={form.values.closeDate}
            onChange={(event) => form.setField('closeDate', event.target.value)}
          />
        )}
      </Field>
    </>
  );
}

export function DealForm({
  deal,
  defaultStage = 'NEW',
  defaultOrganizationId = null,
  defaultMainContactId = null,
  onClose,
  onSaved,
}: DealFormProps) {
  const organizations = useOrganizations();
  const contacts = useContacts();
  const form = useFormState<DealFormValues>(
    initialDealFormValues(
      deal,
      defaultStage,
      defaultOrganizationId,
      defaultMainContactId,
    ),
  );
  const save = useSaveMutation((input: DealInput) =>
    deal ? api.deals.update(deal.id, input) : api.deals.create(input),
  );

  const changeStage = (stage: Stage) => {
    changeDealStage(form, deal, stage);
  };

  const submit = () => {
    const errors: Record<string, string> = {};
    const value = Number(form.values.valueUsd);
    const probability = Number(form.values.probability);
    if (!form.values.name.trim()) errors.name = 'Enter a name.';
    if (form.values.valueUsd.trim() === '' || !Number.isFinite(value))
      errors.valueUsd = 'Enter a value.';
    else if (value < 0 || !Number.isInteger(value))
      errors.valueUsd = 'Enter a whole number of dollars, zero or more.';
    if (
      form.values.probability.trim() === '' ||
      !Number.isInteger(probability) ||
      probability < 0 ||
      probability > 100
    ) {
      errors.probability = 'Enter a probability from 0 to 100.';
    }
    if (!form.values.closeDate) errors.closeDate = 'Enter a close date.';
    if (Object.keys(errors).length > 0) {
      form.setErrors(errors);
      return;
    }
    save.mutate(
      {
        name: form.values.name,
        organizationId: form.values.organizationId,
        mainContactId: form.values.mainContactId,
        stage: form.values.stage,
        valueUsd: value,
        probability,
        closeDate: form.values.closeDate,
      },
      {
        onSuccess: (saved) => {
          onSaved?.(saved);
          onClose();
        },
        onError: form.showError,
      },
    );
  };

  return (
    <FormModal
      title={deal ? 'Edit deal' : 'New deal'}
      onClose={onClose}
      onSubmit={submit}
      saving={save.isPending}
      formError={form.formError}
    >
      <DealFormFields
        deal={deal}
        form={form}
        organizations={organizations.data ?? []}
        contacts={contacts.data ?? []}
        onStageChange={changeStage}
      />
    </FormModal>
  );
}
