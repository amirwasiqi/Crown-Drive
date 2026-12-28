import { Box, Button, Stack, Typography } from '@mui/material';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { PageLoader } from './Common';

export function ProtectedRoute({ children, staff = false, permission = null }) {
  const { user, loading, can, isStaff } = useAuth();
  const location = useLocation();

  if (loading) return <PageLoader />;

  if (!user) {
    return (
      <Box sx={{ minHeight: '60vh', display: 'grid', placeItems: 'center', px: 3 }}>
        <Stack spacing={2.5} alignItems="center" textAlign="center" sx={{ maxWidth: 420 }}>
          <Typography className="eyebrow">Members only</Typography>
          <Typography variant="h2" sx={{ fontSize: 38 }}>Please sign in</Typography>
          <Typography sx={{ color: 'text.secondary', fontSize: 14.5 }}>
            Create an account or sign in to manage bookings, purchases and your garage.
          </Typography>
          <Stack direction="row" spacing={1.5}>
            <Button component={Link} to="/login" state={{ from: location.pathname }} variant="contained">Sign in</Button>
            <Button component={Link} to="/register" variant="outlined">Create account</Button>
          </Stack>
        </Stack>
      </Box>
    );
  }

  if (staff && !isStaff) {
    return (
      <Box sx={{ minHeight: '60vh', display: 'grid', placeItems: 'center', px: 3 }}>
        <Stack spacing={2} alignItems="center" textAlign="center">
          <Typography variant="h2" sx={{ fontSize: 34 }}>Staff access only</Typography>
          <Typography sx={{ color: 'text.secondary' }}>Your account does not have access to the management workspace.</Typography>
          <Button component={Link} to="/dashboard" variant="contained">Go to dashboard</Button>
        </Stack>
      </Box>
    );
  }

  if (permission && !can(permission)) {
    return (
      <Box sx={{ minHeight: '60vh', display: 'grid', placeItems: 'center', px: 3 }}>
        <Stack spacing={2} alignItems="center" textAlign="center">
          <Typography variant="h2" sx={{ fontSize: 34 }}>Permission required</Typography>
          <Typography sx={{ color: 'text.secondary' }}>Your role does not include access to this area. Ask a Super Admin to adjust your permissions.</Typography>
          <Button component={Link} to="/admin" variant="contained">Back to overview</Button>
        </Stack>
      </Box>
    );
  }

  return children;
}

/**
 * Route guard for a single admin permission. Renders a friendly denial
 * instead of the page when the signed-in staff member lacks the capability.
 */
export function RequirePermission({ permission, children }) {
  const { loading, user, can } = useAuth();
  const location = useLocation();

  if (loading) return <PageLoader />;

  if (!user) {
    return (
      <Box sx={{ minHeight: '60vh', display: 'grid', placeItems: 'center', px: 3 }}>
        <Stack spacing={2.5} alignItems="center" textAlign="center" sx={{ maxWidth: 420 }}>
          <Typography className="eyebrow">Staff only</Typography>
          <Typography variant="h2" sx={{ fontSize: 38 }}>Please sign in</Typography>
          <Button component={Link} to="/login" state={{ from: location.pathname }} variant="contained">Sign in</Button>
        </Stack>
      </Box>
    );
  }

  if (!can(permission)) {
    return (
      <Box sx={{ minHeight: '60vh', display: 'grid', placeItems: 'center', px: 3 }}>
        <Stack spacing={2} alignItems="center" textAlign="center" sx={{ maxWidth: 440 }}>
          <Typography className="eyebrow">Restricted</Typography>
          <Typography variant="h2" sx={{ fontSize: 34 }}>Permission required</Typography>
          <Typography sx={{ color: 'text.secondary', fontSize: 14 }}>
            Your role does not include <strong>{permission}</strong>. Ask a Super Admin to adjust your permissions.
          </Typography>
          <Button component={Link} to="/admin" variant="contained">Back to overview</Button>
        </Stack>
      </Box>
    );
  }

  return children;
}

export default ProtectedRoute;
