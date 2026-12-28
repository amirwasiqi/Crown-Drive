import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Box, Button, CircularProgress, Stack, Typography } from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import MarkEmailReadIcon from '@mui/icons-material/MarkEmailRead';
import { Link, useSearchParams } from 'react-router-dom';
import AuthShell from '../components/auth/AuthShell';
import { authApi, apiError } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useDocumentTitle } from '../components/ui/Common';

export default function VerifyEmail() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const { user, refresh } = useAuth();
  const toast = useToast();
  const [state, setState] = useState(token ? 'working' : 'idle');
  const [message, setMessage] = useState('');
  const [resending, setResending] = useState(false);

  const done = state === 'done' || (!token && Boolean(user?.email_verified_at));
  useDocumentTitle(done ? 'Account verified' : 'Verify your email');

  const verify = useCallback(async () => {
    if (!token) return;
    setState('working');
    try {
      const res = await authApi.verifyEmail(token);
      setMessage(res.data.data?.message || 'Email verified');
      setState('done');
      window.history.replaceState(window.history.state, '', '/verify-email');
      refresh();
    } catch (err) {
      setMessage(apiError(err, 'This verification link is invalid or has expired.'));
      setState('error');
    }
  }, [token, refresh]);

  const submittedToken = useRef(null);
  useEffect(() => {
    if (!token || submittedToken.current === token) return;
    submittedToken.current = token;
    verify();
  }, [token, verify]);

  const resend = async () => {
    setResending(true);
    try {
      const res = await authApi.resend();
      const data = res.data.data || {};
      if (data.emailDelivery === 'sent') toast.success('Verification email sent');
      else if (data.emailDelivery === 'recent') toast.info('A link was sent recently. Please wait one minute before requesting another.');
      else toast.error('We could not send a verification email. Please contact support.');
    } catch (err) {
      toast.error(apiError(err, 'We could not resend the verification email.'));
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthShell
      eyebrow="Crown Drive membership"
      title={done ? 'Account' : 'Verify your'}
      accent={done ? 'verified' : 'email'}
      text={done ? '' : 'Use the link in your verification email within 24 hours.'}
      quote="Trust is built in the details."
      quoteBy="Crown Drive security"
    >
      {state === 'working' && (
        <Stack alignItems="center" spacing={2.2} sx={{ py: 4 }}>
          <CircularProgress size={34} thickness={2.5} sx={{ color: 'gold' }} />
          <Typography sx={{ color: 'text.secondary', fontSize: 13, letterSpacing: '0.16em', textTransform: 'uppercase' }}>
            Verifying your link…
          </Typography>
        </Stack>
      )}

      {done && (
        <Box role="status">
          <CheckCircleIcon sx={{ fontSize: 48, color: 'success.main', mb: 1.6 }} />
          <Typography sx={{ color: 'text.secondary', fontSize: 14, mt: 1.2 }}>{message || 'Your Crown Drive account is verified.'}</Typography>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ mt: 3.2 }}>
            <Button component={Link} to={user ? '/dashboard' : '/login'} variant="contained">
              {user ? 'Open my dashboard' : 'Sign in'}
            </Button>
            <Button component={Link} to="/" variant="outlined">Home</Button>
          </Stack>
        </Box>
      )}

      {state === 'error' && (
        <Box>
          <Stack direction="row" spacing={1.6} alignItems="flex-start">
            <ErrorOutlineIcon sx={{ fontSize: 34, color: 'warning.main', mt: 0.2 }} />
            <Box>
              <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 28 }}>That link did not work</Typography>
              <Typography sx={{ color: 'text.secondary', fontSize: 14, mt: 1, lineHeight: 1.8 }}>{message}</Typography>
            </Box>
          </Stack>
          {user?.email_verified_at ? (
            <Button component={Link} to="/dashboard/profile" variant="outlined" sx={{ mt: 3 }}>Check my account status</Button>
          ) : user ? (
            <Button variant="contained" fullWidth sx={{ mt: 3 }} onClick={resend} disabled={resending}>
              {resending ? <CircularProgress size={20} sx={{ color: '#080808' }} /> : 'Send a fresh verification link'}
            </Button>
          ) : (
            <Alert severity="info" sx={{ mt: 3, bgcolor: 'rgba(200,162,74,0.06)' }}>
              <Link to="/login">Sign in</Link> to request a new verification email.
            </Alert>
          )}
        </Box>
      )}

      {state === 'idle' && !done && (
        <Box>
          <Stack direction="row" spacing={1.6} alignItems="flex-start">
            <MarkEmailReadIcon sx={{ fontSize: 34, color: 'gold', mt: 0.2 }} />
            <Box>
              <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 28 }}>Open the link in your email</Typography>
              <Typography sx={{ color: 'text.secondary', fontSize: 14, mt: 1, lineHeight: 1.8 }}>
                This page verifies your address when it is opened from the email we sent.
              </Typography>
            </Box>
          </Stack>
          {user ? (
            <Button variant="outlined" fullWidth sx={{ mt: 3 }} onClick={resend} disabled={resending}>
              {resending ? <CircularProgress size={20} sx={{ color: '#C8A24A' }} /> : 'Resend verification email'}
            </Button>
          ) : (
            <Button component={Link} to="/login" variant="contained" fullWidth sx={{ mt: 3 }}>Sign in to continue</Button>
          )}
        </Box>
      )}
    </AuthShell>
  );
}
