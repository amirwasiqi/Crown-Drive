import { useEffect, useState } from 'react';
import {
  Alert, Box, Button, CircularProgress, Divider, Stack, TextField, Typography,
} from '@mui/material';
import GoogleIcon from '@mui/icons-material/Google';
import SecurityIcon from '@mui/icons-material/Security';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import AuthShell from '../components/auth/AuthShell';
import { authApi, apiError, setToken } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useDocumentTitle } from '../components/ui/Common';

function destinationFor(user) {
  if (!user) return '/dashboard';
  return ['super_admin', 'admin', 'branch_manager', 'fleet_manager', 'sales_manager', 'rental_manager', 'finance_manager', 'support', 'employee'].includes(user.role_key)
    ? '/admin'
    : '/dashboard';
}

export default function Login() {
  useDocumentTitle('Sign in');
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const toast = useToast();
  const { login, refresh } = useAuth();
  const [providers, setProviders] = useState({ google: null });
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [mfaTicket, setMfaTicket] = useState(params.get('ticket') || '');
  const [mfaCode, setMfaCode] = useState('');
  const [mfaBusy, setMfaBusy] = useState(false);

  useEffect(() => {
    authApi.providers().then((r) => setProviders(r.data.data || {})).catch(() => setProviders({ google: false }));
  }, []);

  useEffect(() => {
    if (params.get('oauth') === 'unavailable') setError('Google sign-in is not configured on this environment yet.');
    if (params.get('error')) setError('Google sign-in could not be completed. Please try again or use your email.');
    if (params.get('mfa') === '1') setMfaTicket(params.get('ticket') || '');
  }, [params]);

  const from = location.state?.from;

  const finish = (user, message, delivery) => {
    if (delivery === 'sent' || delivery === 'recent') toast.info('Check your inbox to verify your Crown Drive account.');
    else if (delivery === 'failed') toast.warning('You’re signed in. We couldn’t send the verification email. Try again in your profile.');
    else toast.success(message);
    navigate(from || destinationFor(user), { replace: true });
  };

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    const next = {};
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email.trim())) next.email = 'Enter a valid email';
    if (!form.password) next.password = 'Enter your password';
    setErrors(next);
    if (Object.keys(next).length) return;

    setSubmitting(true);
    try {
      const session = await login(form.email.trim(), form.password);
      if (session.mfaRequired) {
        setMfaTicket(session.ticket);
        setForm((f) => ({ ...f, password: '' }));
        return;
      }
      finish(session.user, `Welcome back, ${session.user.full_name?.split(' ')[0] || 'friend'}`, session.emailDelivery);
    } catch (err) {
      const code = err?.response?.data?.error?.code;
      setError(code === 'ACCOUNT_LOCKED'
        ? apiError(err)
        : apiError(err, 'We could not sign you in. Check your details and try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  const submitMfa = async (event) => {
    event.preventDefault();
    if (!mfaCode.trim()) return;
    setMfaBusy(true);
    setError('');
    try {
      const res = await authApi.mfaVerify(mfaTicket, mfaCode.trim());
      setToken(res.data.data.accessToken);
      const user = await refresh();
      finish(user || res.data.data.user, 'Verified — welcome back', res.data.data.emailDelivery);
    } catch (err) {
      setError(apiError(err, 'That code did not work. Try the next one from your app.'));
    } finally {
      setMfaBusy(false);
    }
  };

  return (
    <AuthShell
      eyebrow={mfaTicket ? 'Two-factor verification' : 'Welcome back'}
      title={mfaTicket ? 'One more' : 'Sign in to'}
      accent={mfaTicket ? 'step' : 'Crown Drive'}
      text={mfaTicket
        ? 'Enter the six-digit code from your authenticator app, or a recovery code.'
        : 'Manage reservations, vehicle orders and the details of your garage in one place.'}
      footer={(
        <Typography sx={{ fontSize: 13.5, color: 'text.secondary' }}>
          New to Crown Drive? <Link to="/register" style={{ color: '#C8A24A' }}>Create an account</Link>
        </Typography>
      )}
    >
      {error && <Alert severity="error" onClose={() => setError('')} sx={{ mb: 2.4 }}>{error}</Alert>}

      {mfaTicket ? (
        <Box component="form" onSubmit={submitMfa}>
          <TextField
            autoFocus fullWidth label="Authentication code" value={mfaCode}
            onChange={(e) => setMfaCode(e.target.value.replace(/\s/g, ''))}
            placeholder="123 456" inputProps={{ maxLength: 12, inputMode: 'numeric' }}
            helperText="Codes rotate every 30 seconds. Recovery codes look like A1B2-C3D4."
          />
          <Button type="submit" variant="contained" size="large" fullWidth disabled={mfaBusy || mfaCode.trim().length < 6} sx={{ mt: 2.4 }}>
            {mfaBusy ? <CircularProgress size={20} sx={{ color: '#080808' }} /> : 'Verify and sign in'}
          </Button>
          <Button fullWidth variant="text" sx={{ mt: 1 }} onClick={() => { setMfaTicket(''); setMfaCode(''); }}>
            Use a different account
          </Button>
        </Box>
      ) : (
        <>
          <Box component="form" onSubmit={submit} noValidate>
            <Stack spacing={2}>
              <TextField
                fullWidth label="Email address" type="email" autoComplete="email"
                value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })}
                error={Boolean(errors.email)} helperText={errors.email}
              />
              <Box>
                <TextField
                  fullWidth label="Password" type="password" autoComplete="current-password"
                  value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })}
                  error={Boolean(errors.password)} helperText={errors.password}
                />
                <Box sx={{ textAlign: 'right', mt: 0.8 }}>
                  <Typography component={Link} to="/forgot-password" sx={{ fontSize: 12.5, color: 'gold' }}>
                    Forgot your password?
                  </Typography>
                </Box>
              </Box>
              <Button type="submit" variant="contained" size="large" fullWidth disabled={submitting}>
                {submitting ? <CircularProgress size={20} sx={{ color: '#080808' }} /> : 'Sign in'}
              </Button>
            </Stack>
          </Box>

          <Stack direction="row" alignItems="center" spacing={2} sx={{ my: 3 }}>
            <Divider sx={{ flex: 1, borderColor: 'rgba(200,162,74,0.18)' }} />
            <Typography sx={{ fontSize: 10.5, letterSpacing: '0.2em', textTransform: 'uppercase', color: 'text.secondary' }}>or</Typography>
            <Divider sx={{ flex: 1, borderColor: 'rgba(200,162,74,0.18)' }} />
          </Stack>

          <Button
            fullWidth variant="outlined" size="large" startIcon={<GoogleIcon />}
            component="a" href={authApi.googleUrl}
            disabled={!providers.google}
          >
            Continue with Google
          </Button>
          {providers.google === false && (
            <Typography sx={{ fontSize: 11, color: 'text.secondary', mt: 1, textAlign: 'center' }}>
              Google sign-in is currently unavailable. Please use email and password.
            </Typography>
          )}

          <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 3, color: 'text.secondary' }}>
            <SecurityIcon sx={{ fontSize: 15 }} />
            <Typography sx={{ fontSize: 11.5 }}>
              Protected by rate limiting, session rotation and optional two-factor authentication.
            </Typography>
          </Stack>
        </>
      )}
    </AuthShell>
  );
}
