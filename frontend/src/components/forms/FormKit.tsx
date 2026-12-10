import {
  useId,
  useState,
  type FormEvent,
  type ReactElement,
  type ReactNode,
} from 'react';
import { ApiError, errorMessage } from '../../api/client';
import { Modal } from '../Modal';

export type FieldErrors = Record<string, string>;

/** Form values plus field errors, with server validation errors mapped onto the same fields. */
export function useFormState<T extends object>(initial: T) {
  const [values, setValues] = useState<T>(initial);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);

  const setField = <K extends keyof T>(key: K, value: T[K]) => {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => {
      if (!((key as string) in current)) return current;
      const next = { ...current };
      delete next[key as string];
      return next;
    });
  };

  const showError = (error: unknown) => {
    if (
      error instanceof ApiError &&
      Object.keys(error.fieldErrors).length > 0
    ) {
      setErrors(error.fieldErrors);
      setFormError(error.message);
    } else {
      setFormError(errorMessage(error));
    }
  };

  return {
    values,
    setValues,
    setField,
    errors,
    setErrors,
    formError,
    setFormError,
    showError,
  };
}

interface FieldProps {
  label: string;
  error?: string;
  hint?: string;
  children: (props: {
    id: string;
    'aria-invalid'?: boolean;
    'aria-describedby'?: string;
  }) => ReactElement;
}

export function Field({ label, error, hint, children }: FieldProps) {
  const id = useId();
  const messageId = `${id}-message`;
  return (
    <div className={error ? 'field has-error' : 'field'}>
      <label htmlFor={id}>{label}</label>
      {children({
        id,
        'aria-invalid': error ? true : undefined,
        'aria-describedby': error || hint ? messageId : undefined,
      })}
      {error ? (
        <span id={messageId} className="field-error">
          {error}
        </span>
      ) : (
        hint && (
          <span id={messageId} className="field-hint">
            {hint}
          </span>
        )
      )}
    </div>
  );
}

interface FormModalProps {
  title: string;
  onClose: () => void;
  onSubmit: () => void;
  saving: boolean;
  formError: string | null;
  submitLabel?: string;
  children: ReactNode;
}

export function FormModal({
  title,
  onClose,
  onSubmit,
  saving,
  formError,
  submitLabel = 'Save',
  children,
}: FormModalProps) {
  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    onSubmit();
  };
  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate>
        <div className="modal-body form-grid">
          {children}
          {formError && (
            <p className="form-error" role="alert">
              {formError}
            </p>
          )}
        </div>
        <footer className="modal-foot">
          <button type="button" className="button secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="button" disabled={saving}>
            {saving ? 'Saving…' : submitLabel}
          </button>
        </footer>
      </form>
    </Modal>
  );
}

export const optionalId = (value: string): number | null =>
  value === '' ? null : Number(value);
