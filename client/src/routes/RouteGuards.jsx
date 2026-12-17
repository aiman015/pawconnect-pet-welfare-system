import { Link, Navigate, Outlet, useLocation } from 'react-router-dom';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import LoadingFallback from '../components/common/LoadingFallback';
import { Badge, Button, Card } from '../components/ui';
import { ROLE_LABELS } from '../constants/theme';

export const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <LoadingFallback message="Checking your PawConnect session…" />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children || <Outlet />;
};

export const GuestRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <LoadingFallback message="Preparing PawConnect…" />;
  }

  if (isAuthenticated) {
    const redirectTo = location.state?.from?.pathname || '/dashboard';
    return <Navigate to={redirectTo} replace />;
  }

  return children || <Outlet />;
};

export const RoleRoute = ({ allowedRoles = [], children }) => {
  const { user, isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <LoadingFallback message="Verifying permissions…" />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(user?.role)) {
    return (
      <div className="mx-auto flex min-h-[70vh] max-w-xl items-center justify-center px-4 py-12">
        <Card variant="elevated" className="w-full text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-danger-50 text-danger">
            <ShieldAlert className="h-7 w-7" />
          </div>
          <Badge variant="danger" className="mb-3">
            403 · Access Restricted
          </Badge>
          <h1 className="font-display text-2xl font-bold text-ink-900">
            This area isn&apos;t unlocked for your role
          </h1>
          <p className="mt-2 text-sm text-ink-700">
            You are currently signed in as{' '}
            <strong className="text-ink-900">
              {ROLE_LABELS[user?.role] || user?.role}
            </strong>
            . This page requires:{' '}
            <span className="font-semibold text-ink-900">
              {allowedRoles.map((r) => ROLE_LABELS[r] || r).join(', ')}
            </span>
            .
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link to="/dashboard">
              <Button leftIcon={<ArrowLeft className="h-4 w-4" />}>
                Go to My Dashboard
              </Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  return children || <Outlet />;
};

