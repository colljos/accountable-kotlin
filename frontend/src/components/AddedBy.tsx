import './AddedBy.css';

/** Who added a record: a person's name, or Sample data for the sample records. */
export function AddedBy({ name }: { name: string }) {
  return (
    <span className="added-by">
      Added by <span className="added-by-name">{name}</span>
    </span>
  );
}
