import { Link } from 'react-router';
import { EmptyState } from '../components/StateViews';

export function NotFoundPage() {
  return (
    <EmptyState
      title="This page does not exist"
      message="Use the navigation above, or go back to the dashboard."
      action={
        <Link className="button" to="/">
          Go to the dashboard
        </Link>
      }
    />
  );
}
