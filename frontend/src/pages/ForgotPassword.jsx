import { useState } from 'react';
import { Alert, Box, Button, CircularProgress, Stack, TextField, Typography } from '@mui/material';
import MarkEmailReadIcon from '@mui/icons-material/MarkEmailRead';
import { Link } from 'react-router-dom';
import AuthShell from '../components/auth/AuthShell';
import { authApi, apiError } from '../lib/api';
import { useDocumentTitle } from '../components/ui/Common';

export default function ForgotPassword() {
  useDocumentTitle('Reset your password');
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) {
      setError('Enter the email tied to your account.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await authApi.forgot(email.trim());
      setResult(res.data.data);
    } catch (err) {
      setError(apiError(err, 'We could not send the reset email. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      eyebrow="Account recovery"
      title="Forgot your"
      accent="password?"
      text="Enter your email and we will send a secure, one-time link. The link expires in 60 minutes."
      quote="Every journey deserves a way back."
      quoteBy="Crown Drive member care"
      footer={(
        <Typography sx={{ fontSize: 13.5, color: 'text.secondary' }}>
          Remembered it? <Link to="/login" style={{ color: '#C8A24A' }}>Back to sign in</Link>
        </Typography>
      )}
    >
      {result ? (
        <Box>
          <Stack direction="row" spacing={1.6} alignItems="flex-start">
            <MarkEmailReadIcon sx={{ color: 'gold', fontSize: 30, mt: 0.3 }} />
            <Box>
              <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 28 }}>Check your inbox</Typography>
              <Typography sx={{ fontSize: 14, color: 'text.secondary', mt: 1, lineHeight: 1.8 }}>
                {result.message || 'If an account exists for that email, a reset link has been sent.'}
              </Typography>
            </Box>
          </Stack>
          <Button variant="outlined" fullWidth sx={{ mt: 3 }} onClick={() => setResult(null)}>
            Use a different email
          </Button>
        </Box>
      ) : (
        <Box component="form" onSubmit={submit} noValidate>
          {error && <Alert severity="error" onClose={() => setError('')} sx={{ mb: 2.4 }}>{error}</Alert>}
          <Stack spacing={2}>
            <TextField
              autoFocus fullWidth label="Email address" type="email" autoComplete="email"
              value={email} onChange={(e) => setEmail(e.target.value)}
            />
            <Button type="submit" variant="contained" size="large" fullWidth disabled={submitting}>
              {submitting ? <CircularProgress size={20} sx={{ color: '#080808' }} /> : 'Send reset link'}
            </Button>
          </Stack>
        </Box>
      )}
    </AuthShell>
  );
}
