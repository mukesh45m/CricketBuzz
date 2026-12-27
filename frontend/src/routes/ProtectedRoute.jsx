
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Alert, Button, Card, Spinner } from '../components/ui';

export function ProtectedRoute({
  children,
  allowedRoles = null,
  requireApproved = false,
}) {
  const { user, loading, isAuthenticated } = useAuth();
  const location = useLocation();

  if (loading) {
    return <Spinner fullScreen label="Checking session..." />;
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-navy-900 px-4">
        <Card className="max-w-md space-y-4 p-6 text-center">
          <Alert tone="error" title="Access Denied">
            Your role ({user.role}) does not have permission to view this page.
          </Alert>

          <Link to="/">
            <Button variant="secondary" className="w-full">
              Return Home
            </Button>
          </Link>
        </Card>
      </div>
    );
  }

  if (
    requireApproved &&
    user.role === 'conductor' &&
    user.approvalStatus !== 'approved'
  ) {
    const tone =
      user.approvalStatus === 'pending' ? 'warning' : 'error';

    const title =
      user.approvalStatus === 'pending'
        ? 'Account Pending Approval'
        : user.approvalStatus === 'rejected'
          ? 'Application Rejected'
          : 'Account Suspended';

    return (
      <div className="flex min-h-screen items-center justify-center bg-navy-900 px-4">
        <Card className="max-w-md space-y-4 p-6">
          <Alert tone={tone} title={title}>
            {user.approvalNote ||
              (user.approvalStatus === 'pending'
                ? 'A Super Admin must approve your conductor account before you can create teams or score matches.'
                : 'Please contact a platform administrator for assistance.')}
          </Alert>

          <Link to="/profile" className="block">
            <Button variant="secondary" className="w-full">
              View Profile &amp; Status
            </Button>
          </Link>
        </Card>
      </div>
    );
  }

  return children;
}
