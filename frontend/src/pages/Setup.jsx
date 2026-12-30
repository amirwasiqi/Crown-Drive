import { useEffect, useState } from 'react';
import { Alert, Box, Button, CircularProgress, Stack, TextField, Typography } from '@mui/material';
import RocketLaunchIcon from '@mui/icons-material/RocketLaunch';
import { Link, useNavigate } from 'react-router-dom';
import AuthShell from '../components/auth/AuthShell';
import { setupApi, apiError, setToken } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useDocumentTitle } from '../components/ui/Common';

export default function Setup() {
  useDocumentTitle('First-run setup');
  const navigate = useNavigate();
  const toast = useToast();
  const { refresh } = useAuth();
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [setupCode, setSetupCode] = useState('');
  const [form, setForm] = useState({ fullName: '', email: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setupApi.status()
      .then((res) => setStatus(res.data.data))
      .catch(() => setStatus({ needsSetup: false, error: true }))
      .finally(() => setLoading(false));
  }, []);

  const checks = {
    length: form.password.length >= 8,
    letter: /[A-Za-z]/.test(form.password),
    number: /[0-9]/.test(form.password),
    match: form.password === form.confirm,
  };

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (form.fullName.trim().length < 2) { setError('Enter your full name.'); return; }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email.trim())) { setError('Enter a valid email address.'); return; }
    if (!Object.values(checks).every(Boolean)) { setError('Password requirements are not met.'); return; }
    setSubmitting(true);
    try {
      const res = await setupApi.createSuperAdmin({
        fullName: form.fullName.trim(), email: form.email.trim(), password: form.password,
      }, setupCode.trim());
      const token = res.data.data?.accessToken;
      if (token) setToken(token);
      await refresh();
      toast.success('Super Admin created — the workspace is yours');
      navigate('/admin', { replace: true });
    } catch (err) {
      setError(apiError(err, 'Setup could not be completed. It may already have been finished.'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <AuthShell wide eyebrow="First-run setup" title="Preparing the" accent="workspace" text="Checking whether this installation already has an owner.">
        <Stack alignItems="center" spacing={2} sx={{ py: 5 }}>
          <CircularProgress size={32} sx={{ color: 'gold' }} />
          <Typography sx={{ fontSize: 12.5, letterSpacing: '0.16em', textTransform: 'uppercase', color: 'text.secondary' }}>Checking setup state…</Typography>
        </Stack>
      </AuthShell>
    );
  }

  if (!status?.needsSetup) {
    return (
      <AuthShell
        wide eyebrow="Setup complete" title="This workspace has" accent="an owner"
        text="For security, the first-run wizard is permanently disabled once a Super Admin exists."
      >
        <Alert severity="info" sx={{ bgcolor: 'rgba(200,162,74,0.06)' }}>
          Sign in with your Super Admin account to manage the platform.
        </Alert>
        <Stack direction="row" spacing={1.5} sx={{ mt: 3 }}>
          <Button component={Link} to="/login" variant="contained">Go to sign in</Button>
          <Button component={Link} to="/" variant="outlined">Back to site</Button>
        </Stack>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      eyebrow="First-run setup"
      title="Claim the"
      accent="workspace"
      text="Create the first Super Admin. There is no default password — this account is the root of trust for the entire platform."
      quote="Every great drive begins with a single decision."
      quoteBy="Crown Drive founding team"
      image="https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1400&q=80"
    >
      {error && <Alert severity="error" onClose={() => setError('')} sx={{ mb: 2.4 }}>{error}</Alert>}
      <Alert severity="warning" sx={{ mb: 2.6, bgcolor: 'rgba(224,164,88,0.08)' }}>
        This page is only available while no Super Admin exists. Complete setup immediately after installation.
      </Alert>

      <Box component="form" onSubmit={submit} noValidate>
        <Stack spacing={2}>
          {status.requiresSetupToken && (
            <TextField
              required fullWidth type="password" autoComplete="off" label="Private setup code"
              value={setupCode} onChange={(e) => setSetupCode(e.target.value)}
              helperText="Use the SETUP_TOKEN from your hosting dashboard."
            />
          )}
          <TextField
            fullWidth label="Full name" autoComplete="name" value={form.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
          />
          <TextField
            fullWidth label="Owner email" type="email" autoComplete="email" value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
          <TextField
            fullWidth label="Password" type="password" autoComplete="new-password" value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            helperText="8+ characters, including a letter and a number."
          />
          <TextField
            fullWidth label="Confirm password" type="password" autoComplete="new-password" value={form.confirm}
            onChange={(e) => setForm({ ...form, confirm: e.target.value })}
            error={form.confirm.length > 0 && !checks.match}
            helperText={form.confirm.length > 0 && !checks.match ? 'Passwords do not match' : ''}
          />
          <Button type="submit" variant="contained" size="large" fullWidth disabled={submitting} startIcon={submitting ? undefined : <RocketLaunchIcon />}>
            {submitting ? <CircularProgress size={20} sx={{ color: '#080808' }} /> : 'Create Super Admin & launch'}
          </Button>
        </Stack>
      </Box>

      <Box sx={{ mt: 3, p: 2, borderRadius: '10px', border: '1px solid rgba(200,162,74,0.14)', bgcolor: 'rgba(255,255,255,0.015)' }}>
        <Typography sx={{ fontSize: 10.5, letterSpacing: '0.18em', textTransform: 'uppercase', color: 'text.secondary', mb: 1 }}>
          Environment
        </Typography>
        <Stack direction="row" flexWrap="wrap" gap={2}>
          {[
            ['Google OAuth', status.googleEnabled ? 'configured' : 'not configured'],
            ['Payments', status.paymentsMode],
            ['Email', status.emailMode],
            ['SMS', status.smsMode],
          ].map(([label, value]) => (
            <Box key={label}>
              <Typography sx={{ fontSize: 10, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'text.secondary' }}>{label}</Typography>
              <Typography sx={{ fontSize: 12.5, color: 'cream' }}>{value}</Typography>
            </Box>
          ))}
        </Stack>
      </Box>
    </AuthShell>
  );
}
