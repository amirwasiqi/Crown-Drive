import { useEffect, useState } from 'react';
import {
  Alert, Box, Button, Checkbox, CircularProgress, Divider, FormControlLabel, Stack,
  TextField, Typography,
} from '@mui/material';
import GoogleIcon from '@mui/icons-material/Google';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import { Link, useNavigate } from 'react-router-dom';
import AuthShell from '../components/auth/AuthShell';
import { apiError, authApi } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useDocumentTitle } from '../components/ui/Common';

const RULES = [
  ['length', 'At least 8 characters'],
  ['letter', 'Contains a letter'],
  ['number', 'Contains a number'],
];

export default function Register() {
  useDocumentTitle('Create your account');
  const navigate = useNavigate();
  const toast = useToast();
  const { register } = useAuth();
  const [providers, setProviders] = useState({ google: null });
  const [form, setForm] = useState({
    fullName: '', email: '', phone: '', password: '', confirm: '', consent: false,
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    authApi.providers().then((r) => setProviders(r.data.data || {})).catch(() => setProviders({ google: false }));
  }, []);

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  const checks = {
    length: form.password.length >= 8,
    letter: /[A-Za-z]/.test(form.password),
    number: /[0-9]/.test(form.password),
  };

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    const next = {};
    if (form.fullName.trim().length < 2) next.fullName = 'Enter your full name';
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email.trim())) next.email = 'Enter a valid email';
    if (!Object.values(checks).every(Boolean)) next.password = 'Your password does not meet the requirements yet';
    if (form.password !== form.confirm) next.confirm = 'Passwords do not match';
    if (!form.consent) next.consent = 'Please accept the terms to continue';
    setErrors(next);
    if (Object.keys(next).length) return;

    setSubmitting(true);
    try {
      const session = await register({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        password: form.password,
        phone: form.phone.trim() || undefined,
        consent: true,
      });
      if (session.emailDelivery === 'sent') toast.success('Welcome to Crown Drive. Check your inbox to verify your account.');
      else toast.warning('Your account is ready. We couldn’t send the verification email. Try again in your profile.');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(apiError(err, 'We could not create your account. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      eyebrow="Join the club"
      title="Create your"
      accent="account"
      text="One account for rentals, vehicle purchases and the Crown Drive shop — with a garage that remembers everything you love."
      footer={(
        <Typography sx={{ fontSize: 13.5, color: 'text.secondary' }}>
          Already a member? <Link to="/login" style={{ color: '#C8A24A' }}>Sign in</Link>
        </Typography>
      )}
    >
      {error && <Alert severity="error" onClose={() => setError('')} sx={{ mb: 2.4 }}>{error}</Alert>}

      <Box component="form" onSubmit={submit} noValidate>
        <Stack spacing={2}>
          <TextField
            fullWidth label="Full name" autoComplete="name" value={form.fullName}
            onChange={(e) => set({ fullName: e.target.value })}
            error={Boolean(errors.fullName)} helperText={errors.fullName}
          />
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <TextField
              fullWidth label="Email address" type="email" autoComplete="email" value={form.email}
              onChange={(e) => set({ email: e.target.value })}
              error={Boolean(errors.email)} helperText={errors.email}
            />
            <TextField
              fullWidth label="Phone (optional)" autoComplete="tel" value={form.phone}
              onChange={(e) => set({ phone: e.target.value })}
            />
          </Stack>
          <TextField
            fullWidth label="Password" type="password" autoComplete="new-password"
            value={form.password} onChange={(e) => set({ password: e.target.value })}
            error={Boolean(errors.password)} helperText={errors.password}
          />
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.4, mt: -1 }}>
            {RULES.map(([key, label]) => (
              <Stack key={key} direction="row" spacing={0.6} alignItems="center" sx={{ color: checks[key] ? 'success.main' : 'text.secondary' }}>
                <CheckCircleIcon sx={{ fontSize: 14, opacity: checks[key] ? 1 : 0.32 }} />
                <Typography sx={{ fontSize: 11.5 }}>{label}</Typography>
              </Stack>
            ))}
          </Box>
          <TextField
            fullWidth label="Confirm password" type="password" autoComplete="new-password"
            value={form.confirm} onChange={(e) => set({ confirm: e.target.value })}
            error={Boolean(errors.confirm)} helperText={errors.confirm}
          />
          <FormControlLabel
            control={<Checkbox size="small" checked={form.consent} onChange={(e) => set({ consent: e.target.checked })} />}
            label={(
              <Typography sx={{ fontSize: 12.5, color: errors.consent ? 'error.main' : 'text.secondary' }}>
                I agree to the <Link to="/terms" style={{ color: '#C8A24A' }}>terms of service</Link> and{' '}
                <Link to="/privacy" style={{ color: '#C8A24A' }}>privacy policy</Link>.
              </Typography>
            )}
          />
          <Button type="submit" variant="contained" size="large" fullWidth disabled={submitting}>
            {submitting ? <CircularProgress size={20} sx={{ color: '#080808' }} /> : 'Create account'}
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
        component="a" href={authApi.googleUrl} disabled={!providers.google}
      >
        Continue with Google
      </Button>
      {providers.google === false && (
        <Typography sx={{ fontSize: 11, color: 'text.secondary', mt: 1, textAlign: 'center' }}>
          Google sign-in is currently unavailable. Please use email and password.
        </Typography>
      )}
    </AuthShell>
  );
}
