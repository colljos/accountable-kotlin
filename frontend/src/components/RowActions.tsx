interface RowActionsProps {
  name: string;
  onEdit: () => void;
  onDelete: () => void;
}

export function RowActions({ name, onEdit, onDelete }: RowActionsProps) {
  return (
    <div className="row-actions">
      <button
        type="button"
        className="link-button"
        aria-label={`Edit ${name}`}
        onClick={onEdit}
      >
        Edit
      </button>
      <button
        type="button"
        className="link-button danger-text"
        aria-label={`Delete ${name}`}
        onClick={onDelete}
      >
        Delete
      </button>
    </div>
  );
}

export type RecordDialog<T> =
  | { kind: 'new' }
  | { kind: 'edit'; record: T }
  | { kind: 'delete'; record: T }
  | null;
