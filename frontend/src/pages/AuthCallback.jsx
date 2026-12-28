import { useEffect, useRef, useState } from 'react';
import { Alert, Button, Stack, Typography, Box, CircularProgress } from '@mui/material';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import AuthShell from '../components/auth/AuthShell';
import { useAuth, STAFF_ROLES } from '../context/AuthContext';
import { authApi } from '../lib/api';
import { useToast } from '../context/ToastContext';
import { useDocumentTitle } from '../components/ui/Common';

const ERRORS = new Map([
  ['google_cancelled', 'Google sign-in was cancelled.'],
  ['google_expired', 'This sign-in link expired or was already used. Start a new sign-in.'],
  ['google_state_invalid', 'Your sign-in session expired. Start again from this page.'],
  ['google_no_email', 'Choose a Google account with a verified email address.'],
  ['account_inactive', 'This account is inactive. Please contact support.'],
  ['google_not_configured', 'Google sign-in is unavailable. Please use email and password.'],
  ['google_exchange_failed', 'The server could not exchange the Google sign-in code. Please try again.'],
  ['google_verification_failed', 'We could not verify your Google account. Please try again.'],
  ['google_account_failed', 'We could not load your account. Please contact support.'],
  ['google_session_failed', 'We could not start your session. Please sign in again.'],
]);

export default function AuthCallback() {
  useDocumentTitle('Signing you in');
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { applySession } = useAuth();
  const exchange = useRef(null);
  const [sessionError, setError] = useState('');
  const error = params.has('error') || params.get('status') !== 'ok'
    ? ERRORS.get(params.get('error')) || 'Please start a new Google sign-in.'
    : sessionError;

  useEffect(() => {
    if (params.has('error') || params.get('status') !== 'ok') return undefined;
    let active = true;
    (async () => {
      try {
        // A refresh rotates the cookie. Share one request across Strict Mode effects.
        exchange.current ??= authApi.refresh();
        const { data: { data: session } } = await exchange.current;
        if (!active) return;
        const user = session?.user;
        if (!user || !session.accessToken) {
          setError('We could not establish a session. Please sign in again.');
          return;
        }
        applySession(session);
        toast.success(`Welcome, ${user.full_name?.split(' ')[0] || 'friend'}`);
        navigate(STAFF_ROLES.includes(user.role_key) ? '/admin' : '/dashboard', { replace: true });
      } catch {
        if (active) setError('We could not establish a session. Please sign in again.');
      }
    })();
    return () => { active = false; };
  }, [navigate, params, applySession, toast]);

  return (
    <AuthShell eyebrow="Secure sign-in" title={error ? 'Sign in' : 'Signing you'} accent={error ? 'again' : 'in'} text={error ? 'You can also sign in with your email and password.' : 'We’re confirming your Google account.'}>
      {error ? (
        <>
          <Alert severity="error" sx={{ mb: 2.4 }}>{error}</Alert>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
            <Button component="a" href={authApi.googleUrl} variant="contained">Retry with Google</Button>
            <Button component={Link} to="/login" variant="outlined">Back to sign in</Button>
          </Stack>
        </>
      ) : (
        <Box sx={{ textAlign: 'center', py: 4 }}>
          <CircularProgress size={34} thickness={2.5} sx={{ color: 'gold', mb: 2 }} />
          <Typography sx={{ color: 'text.secondary', fontSize: 12.5, letterSpacing: '0.16em', textTransform: 'uppercase' }}>
            Establishing your session…
          </Typography>
        </Box>
      )}
    </AuthShell>
  );
}
