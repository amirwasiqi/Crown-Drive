import { useEffect, useState } from 'react';
import {
  Alert, Box, Button, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle,
  Divider, Skeleton, Stack, TextField, Typography,
} from '@mui/material';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';
import DevicesOutlinedIcon from '@mui/icons-material/DevicesOutlined';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import LogoutIcon from '@mui/icons-material/Logout';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import DashPage from '../../components/dashboard/DashPage';
import { useDocumentTitle } from '../../components/ui/Common';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import { api, apiError, authApi } from '../../lib/api';
import { dateTime } from '../../lib/format';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

function describeAgent(ua = '') {
  const str = String(ua);
  const browser = /Edg\//.test(str) ? 'Edge'
    : /OPR\//.test(str) ? 'Opera'
      : /Firefox\//.test(str) ? 'Firefox'
        : /Chrome\//.test(str) ? 'Chrome'
          : /Safari\//.test(str) ? 'Safari'
            : 'Browser';
  const os = /Windows/.test(str) ? 'Windows'
    : /Mac OS X|Macintosh/.test(str) ? 'macOS'
      : /Android/.test(str) ? 'Android'
        : /iPhone|iPad/.test(str) ? 'iOS'
          : /Linux/.test(str) ? 'Linux'
            : 'Unknown OS';
  return `${browser} on ${os}`;
}

export default function DashboardSecurity() {
  useDocumentTitle('Security');
  const { user, refresh, logout } = useAuth();
  const toast = useToast();
  const [passwords, setPasswords] = useState({ current: '', next: '', confirm: '' });
  const [changing, setChanging] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [sessions, setSessions] = useState([]);
  const [sessionsLoading, setSessionsLoading] = useState(true);
  const [revoking, setRevoking] = useState('');
  const [logoutAllOpen, setLogoutAllOpen] = useState(false);
  const [mfaSetup, setMfaSetup] = useState(null);
  const [mfaCode, setMfaCode] = useState('');
  const [mfaBusy, setMfaBusy] = useState(false);
  const [recoveryCodes, setRecoveryCodes] = useState([]);
  const [disableOpen, setDisableOpen] = useState(false);
  const [disableForm, setDisableForm] = useState({ password: '', code: '' });

  const loadSessions = () => {
    setSessionsLoading(true);
    api.get('/account/sessions')
      .then((res) => setSessions(res.data.data || []))
      .catch((err) => toast.error(apiError(err, 'We could not load your active sessions.')))
      .finally(() => setSessionsLoading(false));
  };

  useEffect(() => { loadSessions(); }, []);

  const changePassword = async (event) => {
    event.preventDefault();
    setPasswordError('');
    if (passwords.next.length < 8 || !/[A-Za-z]/.test(passwords.next) || !/[0-9]/.test(passwords.next)) {
      setPasswordError('Use at least 8 characters with a letter and a number.');
      return;
    }
    if (passwords.next !== passwords.confirm) {
      setPasswordError('The new passwords do not match.');
      return;
    }
    setChanging(true);
    try {
      await authApi.changePassword({ currentPassword: passwords.current, newPassword: passwords.next });
      setPasswords({ current: '', next: '', confirm: '' });
      toast.success('Password changed — other devices have been signed out');
      loadSessions();
    } catch (err) {
      setPasswordError(apiError(err, 'We could not change your password.'));
    } finally {
      setChanging(false);
    }
  };

  const revoke = async (session) => {
    setRevoking(session.id);
    try {
      await api.delete(`/account/sessions/${session.id}`);
      setSessions((list) => list.filter((s) => s.id !== session.id));
      toast.success('Session revoked');
    } catch (err) {
      toast.error(apiError(err, 'We could not revoke that session.'));
    } finally {
      setRevoking('');
    }
  };

  const logoutEverywhere = async () => {
    try {
      await api.post('/auth/logout-all');
      await logout();
      window.location.href = '/';
    } catch (err) {
      toast.error(apiError(err, 'We could not sign out all devices.'));
    }
  };

  const startMfa = async () => {
    setMfaBusy(true);
    setMfaCode('');
    try {
      const res = await authApi.mfaSetup();
      setMfaSetup(res.data.data);
    } catch (err) {
      toast.error(apiError(err, 'We could not start MFA setup.'));
    } finally {
      setMfaBusy(false);
    }
  };

  const enableMfa = async () => {
    if (mfaCode.replace(/\D/g, '').length < 6) {
      toast.error('Enter the 6-digit code from your authenticator app.');
      return;
    }
    setMfaBusy(true);
    try {
      const res = await authApi.mfaEnable(mfaCode.trim());
      setRecoveryCodes(res.data.data.recoveryCodes || []);
      setMfaSetup(null);
      setMfaCode('');
      await refresh();
      toast.success('Two-factor authentication enabled');
    } catch (err) {
      toast.error(apiError(err, 'That code did not work. Check your authenticator and try again.'));
    } finally {
      setMfaBusy(false);
    }
  };

  const disableMfa = async () => {
    setMfaBusy(true);
    try {
      await authApi.mfaDisable({ password: disableForm.password, code: disableForm.code });
      setDisableOpen(false);
      setDisableForm({ password: '', code: '' });
      setRecoveryCodes([]);
      await refresh();
      toast.success('Two-factor authentication disabled');
    } catch (err) {
      toast.error(apiError(err, 'We could not disable MFA. Check your password and code.'));
    } finally {
      setMfaBusy(false);
    }
  };

  const copyCodes = async () => {
    try {
      await navigator.clipboard.writeText(recoveryCodes.join('\n'));
      toast.success('Recovery codes copied');
    } catch {
      toast.error('Copy failed — select and copy the codes manually.');
    }
  };

  const mfaEnabled = Boolean(user?.mfa_enabled);

  return (
    <DashPage
      eyebrow="Account security"
      title="Security"
      text="Protect your account with a strong password, two-factor authentication and a short list of trusted devices."
    >
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1fr 1fr' }, gap: { xs: 2.6, md: 3.2 }, alignItems: 'start' }}>
        <Box sx={{ p: { xs: 2.4, md: 3 }, borderRadius: '14px', border: '1px solid rgba(200,162,74,0.14)', bgcolor: '#0e0e0e' }}>
          <Stack direction="row" spacing={1.2} alignItems="center" sx={{ mb: 0.5 }}>
            <LockOutlinedIcon sx={{ color: 'gold', fontSize: 22 }} />
            <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 26 }}>Password</Typography>
          </Stack>
          <Typography sx={{ fontSize: 12.5, color: 'text.secondary', mb: 2.4 }}>
            Changing your password signs out every other device.
          </Typography>

          {passwordError && <Alert severity="error" onClose={() => setPasswordError('')} sx={{ mb: 2 }}>{passwordError}</Alert>}

          <Box component="form" onSubmit={changePassword} noValidate>
            <Stack spacing={2}>
              <TextField
                fullWidth type="password" label="Current password" autoComplete="current-password"
                value={passwords.current} onChange={(e) => setPasswords({ ...passwords, current: e.target.value })}
              />
              <TextField
                fullWidth type="password" label="New password" autoComplete="new-password"
                value={passwords.next} onChange={(e) => setPasswords({ ...passwords, next: e.target.value })}
                helperText="8+ characters with at least one letter and one number."
              />
              <TextField
                fullWidth type="password" label="Confirm new password" autoComplete="new-password"
                value={passwords.confirm} onChange={(e) => setPasswords({ ...passwords, confirm: e.target.value })}
              />
              <Box>
                <Button type="submit" variant="contained" disabled={changing || !passwords.current || !passwords.next}>
                  {changing ? <CircularProgress size={18} sx={{ color: '#080808' }} /> : 'Update password'}
                </Button>
              </Box>
            </Stack>
          </Box>
        </Box>

        <Box sx={{ p: { xs: 2.4, md: 3 }, borderRadius: '14px', border: '1px solid rgba(200,162,74,0.14)', bgcolor: '#0e0e0e' }}>
          <Stack direction="row" spacing={1.2} alignItems="center" sx={{ mb: 0.5 }}>
            <ShieldOutlinedIcon sx={{ color: 'gold', fontSize: 22 }} />
            <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 26 }}>Two-factor authentication</Typography>
          </Stack>
          <Typography sx={{ fontSize: 12.5, color: 'text.secondary', mb: 2.4, lineHeight: 1.7 }}>
            {mfaEnabled
              ? 'MFA is active. You will be asked for a 6-digit code when signing in on a new device.'
              : 'Add a second layer with any authenticator app — Google Authenticator, 1Password, Authy and similar.'}
          </Typography>

          {mfaEnabled ? (
            <Stack spacing={1.4}>
              <Alert severity="success" icon={<CheckCircleIcon />} sx={{ bgcolor: 'rgba(127,183,126,0.07)' }}>
                Two-factor authentication is enabled on this account.
              </Alert>
              <Button variant="outlined" color="error" onClick={() => setDisableOpen(true)}>
                Disable two-factor authentication
              </Button>
            </Stack>
          ) : mfaSetup ? (
            <Stack spacing={2}>
              <Box sx={{ display: 'grid', placeItems: 'center', p: 2, borderRadius: '10px', bgcolor: '#fff' }}>
                <Box component="img" src={mfaSetup.qrDataUrl} alt="MFA QR code" sx={{ width: 180, height: 180 }} />
              </Box>
              <Box>
                <Typography sx={{ fontSize: 10.5, letterSpacing: '0.18em', textTransform: 'uppercase', color: 'text.secondary' }}>
                  Manual entry key
                </Typography>
                <Typography sx={{ fontFamily: 'monospace', fontSize: 13, letterSpacing: '0.08em', wordBreak: 'break-all', mt: 0.4 }}>
                  {mfaSetup.secret}
                </Typography>
              </Box>
              <TextField
                fullWidth label="6-digit code" value={mfaCode}
                onChange={(e) => setMfaCode(e.target.value.replace(/[^\d]/g, '').slice(0, 6))}
                inputProps={{ inputMode: 'numeric', maxLength: 6 }}
              />
              <Stack direction="row" spacing={1.2}>
                <Button variant="contained" onClick={enableMfa} disabled={mfaBusy || mfaCode.length < 6}>
                  {mfaBusy ? <CircularProgress size={18} sx={{ color: '#080808' }} /> : 'Verify & enable'}
                </Button>
                <Button variant="text" onClick={() => { setMfaSetup(null); setMfaCode(''); }} disabled={mfaBusy}>
                  Cancel
                </Button>
              </Stack>
            </Stack>
          ) : (
            <Button variant="contained" onClick={startMfa} disabled={mfaBusy}>
              {mfaBusy ? <CircularProgress size={18} sx={{ color: '#080808' }} /> : 'Set up two-factor authentication'}
            </Button>
          )}

          {recoveryCodes.length > 0 && (
            <Box sx={{ mt: 2.6, p: 2, borderRadius: '10px', border: '1px solid rgba(200,162,74,0.24)', bgcolor: 'rgba(200,162,74,0.05)' }}>
              <Typography sx={{ fontSize: 12.5, fontWeight: 600, mb: 0.4 }}>Save your recovery codes</Typography>
              <Typography sx={{ fontSize: 11.5, color: 'text.secondary', mb: 1.6, lineHeight: 1.6 }}>
                Each code works once if you lose access to your authenticator. Store them somewhere safe and offline.
              </Typography>
              <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 0.6 }}>
                {recoveryCodes.map((code) => (
                  <Typography key={code} sx={{ fontFamily: 'monospace', fontSize: 12.5, color: '#E6CD8A' }}>{code}</Typography>
                ))}
              </Box>
              <Button size="small" startIcon={<ContentCopyIcon sx={{ fontSize: 15 }} />} onClick={copyCodes} sx={{ mt: 1.6 }}>
                Copy codes
              </Button>
            </Box>
          )}
        </Box>
      </Box>

      <Box sx={{ mt: { xs: 2.6, md: 3.2 }, p: { xs: 2.4, md: 3 }, borderRadius: '14px', border: '1px solid rgba(200,162,74,0.14)', bgcolor: '#0e0e0e' }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" spacing={1.4} sx={{ mb: 1.2 }}>
          <Stack direction="row" spacing={1.2} alignItems="center">
            <DevicesOutlinedIcon sx={{ color: 'gold', fontSize: 22 }} />
            <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 26 }}>Active sessions</Typography>
          </Stack>
          <Button size="small" color="error" startIcon={<LogoutIcon sx={{ fontSize: 16 }} />} onClick={() => setLogoutAllOpen(true)}>
            Sign out all devices
          </Button>
        </Stack>
        <Typography sx={{ fontSize: 12.5, color: 'text.secondary', mb: 2.2 }}>
          Sessions stay active for up to 30 days. Revoke anything you do not recognise.
        </Typography>

        {sessionsLoading ? (
          <Stack spacing={1}>{[...Array(2)].map((_, i) => <Skeleton key={i} variant="rounded" height={64} sx={{ bgcolor: 'rgba(255,255,255,0.04)' }} />)}</Stack>
        ) : sessions.length === 0 ? (
          <Typography sx={{ fontSize: 12.5, color: 'text.secondary', py: 2 }}>No active sessions found.</Typography>
        ) : (
          <Stack spacing={1}>
            {sessions.map((session, i) => (
              <Box key={session.id}>
                {i > 0 && <Divider sx={{ borderColor: 'rgba(200,162,74,0.08)' }} />}
                <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1.6} sx={{ py: 1.3 }}>
                  <Box sx={{ minWidth: 0 }}>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Typography sx={{ fontSize: 13, fontWeight: 600 }}>{describeAgent(session.user_agent)}</Typography>
                      {session.current && (
                        <Typography sx={{ fontSize: 9.5, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'success.main' }}>
                          This device
                        </Typography>
                      )}
                    </Stack>
                    <Typography sx={{ fontSize: 11, color: 'text.secondary', mt: 0.3 }}>
                      {session.ip || 'Unknown IP'} · Started {dateTime(session.created_at)} · Last active {dateTime(session.last_used_at)}
                    </Typography>
                  </Box>
                  {!session.current && (
                    <Button size="small" color="error" onClick={() => revoke(session)} disabled={revoking === session.id}>
                      {revoking === session.id ? <CircularProgress size={14} sx={{ color: '#D96C6C' }} /> : 'Revoke'}
                    </Button>
                  )}
                </Stack>
              </Box>
            ))}
          </Stack>
        )}
      </Box>

      <ConfirmDialog
        open={logoutAllOpen}
        onClose={() => setLogoutAllOpen(false)}
        onConfirm={logoutEverywhere}
        title="Sign out everywhere?"
        text="Every device, including this one, will need to sign in again."
        confirmLabel="Sign out all devices"
        destructive
      />

      <Dialog open={disableOpen} onClose={mfaBusy ? undefined : () => setDisableOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 26 }}>Disable two-factor authentication</DialogTitle>
        <DialogContent>
          <Typography sx={{ fontSize: 12.5, color: 'text.secondary', mb: 2.2, lineHeight: 1.7 }}>
            Confirm your password and a current authenticator code (or a recovery code) to turn off MFA.
          </Typography>
          <Stack spacing={2}>
            <TextField
              fullWidth type="password" label="Password" autoComplete="current-password"
              value={disableForm.password} onChange={(e) => setDisableForm({ ...disableForm, password: e.target.value })}
            />
            <TextField
              fullWidth label="Authenticator or recovery code"
              value={disableForm.code} onChange={(e) => setDisableForm({ ...disableForm, code: e.target.value })}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 2.4 }}>
          <Button onClick={() => setDisableOpen(false)} disabled={mfaBusy}>Cancel</Button>
          <Button
            color="error" variant="contained" onClick={disableMfa} disabled={mfaBusy || !disableForm.password || !disableForm.code}
          >
            {mfaBusy ? <CircularProgress size={18} sx={{ color: '#fff' }} /> : 'Disable MFA'}
          </Button>
        </DialogActions>
      </Dialog>
    </DashPage>
  );
}
