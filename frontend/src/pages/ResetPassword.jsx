import { useMemo, useState } from 'react';
import {
  Alert, Box, Button, CircularProgress, Stack, TextField, Typography,
} from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import AuthShell from '../components/auth/AuthShell';
import { authApi, apiError } from '../lib/api';
import { useToast } from '../context/ToastContext';
import { useDocumentTitle } from '../components/ui/Common';

export default function ResetPassword() {
  useDocumentTitle('Choose a new password');
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const navigate = useNavigate();
  const toast = useToast();
  const [form, setForm] = useState({ password: '', confirm: '' });
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  const checks = useMemo(() => ({
    length: form.password.length >= 8,
    letter: /[A-Za-z]/.test(form.password),
    number: /[0-9]/.test(form.password),
    match: form.password.length > 0 && form.password === form.confirm,
  }), [form]);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (!Object.values(checks).every(Boolean)) {
      setError('Make sure your password meets every requirement and both fields match.');
      return;
    }
    setSubmitting(true);
    try {
      await authApi.reset(token, form.password);
      setDone(true);
      toast.success('Password updated — please sign in');
      setTimeout(() => navigate('/login', { replace: true }), 1600);
    } catch (err) {
      setError(apiError(err, 'This reset link may have expired. Request a new one.'));
    } finally {
      setSubmitting(false);
    }
  };

  if (!token) {
    return (
      <AuthShell eyebrow="Account recovery" title="Invalid" accent="link" text="This password reset link is missing its security token.">
        <Alert severity="warning" sx={{ mb: 2 }}>Reset links are single-use and expire after 60 minutes.</Alert>
        <Button component={Link} to="/forgot-password" variant="contained" fullWidth>Request a new link</Button>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      eyebrow="Account recovery"
      title="Choose a new"
      accent="password"
      text="Pick something strong and unique. Signing in elsewhere will require the new password."
      quote="Security is a quiet kind of luxury."
      quoteBy="Crown Drive member care"
    >
      {done ? (
        <Box sx={{ textAlign: 'center', py: 3 }}>
          <CheckCircleIcon sx={{ fontSize: 46, color: 'success.main', mb: 1.5 }} />
          <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 30 }}>Password updated</Typography>
          <Typography sx={{ color: 'text.secondary', fontSize: 14, mt: 1 }}>Taking you to sign in…</Typography>
          <Button component={Link} to="/login" variant="contained" sx={{ mt: 3 }}>Sign in now</Button>
        </Box>
      ) : (
        <Box component="form" onSubmit={submit} noValidate>
          {error && <Alert severity="error" onClose={() => setError('')} sx={{ mb: 2.4 }}>{error}</Alert>}
          <Stack spacing={2}>
            <TextField
              autoFocus fullWidth label="New password" type="password" autoComplete="new-password"
              value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
            <TextField
              fullWidth label="Confirm new password" type="password" autoComplete="new-password"
              value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })}
            />
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.2 }}>
              {[
                ['length', '8+ characters'],
                ['letter', 'A letter'],
                ['number', 'A number'],
                ['match', 'Passwords match'],
              ].map(([key, label]) => (
                <Stack
                  key={key} direction="row" spacing={0.5} alignItems="center"
                  sx={{ color: checks[key] ? 'success.main' : 'text.secondary', fontSize: 11.5 }}
                >
                  {checks[key] ? <CheckCircleIcon sx={{ fontSize: 13 }} /> : <ErrorOutlineIcon sx={{ fontSize: 13, opacity: 0.4 }} />}
                  <Typography sx={{ fontSize: 11.5 }}>{label}</Typography>
                </Stack>
              ))}
            </Box>
            <Button type="submit" variant="contained" size="large" fullWidth disabled={submitting}>
              {submitting ? <CircularProgress size={20} sx={{ color: '#080808' }} /> : 'Update password'}
            </Button>
          </Stack>
        </Box>
      )}
    </AuthShell>
  );
}
