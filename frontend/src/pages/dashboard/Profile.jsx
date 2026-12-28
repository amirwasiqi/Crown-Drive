import { useEffect, useRef, useState } from 'react';
import {
  Alert, Avatar, Box, Button, Checkbox, CircularProgress, Divider,
  FormControlLabel, MenuItem, Stack, TextField, Typography,
} from '@mui/material';
import PhotoCameraIcon from '@mui/icons-material/PhotoCamera';
import VerifiedIcon from '@mui/icons-material/Verified';
import MarkEmailReadIcon from '@mui/icons-material/MarkEmailRead';
import { Link } from 'react-router-dom';
import DashPage from '../../components/dashboard/DashPage';
import { useDocumentTitle } from '../../components/ui/Common';
import { authApi, api, apiError } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { fileUrl, initials, dateShort } from '../../lib/format';
import { LANGUAGES, applyDirection } from '../../i18n';
import i18n from '../../i18n';

export default function DashboardProfile() {
  useDocumentTitle('My profile');
  const { user, refresh } = useAuth();
  const toast = useToast();
  const fileRef = useRef(null);
  const [form, setForm] = useState({
    fullName: '', phone: '', language: 'en',
    notifEmail: true, notifSms: false, notifInapp: true, marketingOptIn: false,
  });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;
    setForm({
      fullName: user.full_name || '',
      phone: user.phone || '',
      language: user.language || 'en',
      notifEmail: user.notif_email !== false,
      notifSms: Boolean(user.notif_sms),
      notifInapp: user.notif_inapp !== false,
      marketingOptIn: Boolean(user.marketing_opt_in),
    });
  }, [user]);

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  const save = async (event) => {
    event.preventDefault();
    setError('');
    if (form.fullName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    setSaving(true);
    try {
      await authApi.updateProfile({
        fullName: form.fullName.trim(),
        phone: form.phone.trim(),
        language: form.language,
        notifEmail: form.notifEmail,
        notifSms: form.notifSms,
        notifInapp: form.notifInapp,
        marketingOptIn: form.marketingOptIn,
      });
      if (form.language !== i18n.language) {
        await i18n.changeLanguage(form.language);
        localStorage.setItem('autolux_lang', form.language);
        applyDirection(form.language);
      }
      await refresh();
      toast.success('Profile updated');
    } catch (err) {
      setError(apiError(err, 'We could not save your profile.'));
    } finally {
      setSaving(false);
    }
  };

  const uploadAvatar = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      toast.error('Please choose an image under 4 MB.');
      return;
    }
    const data = new FormData();
    data.append('file', file);
    setUploading(true);
    try {
      await api.post('/account/avatar', data);
      await refresh();
      toast.success('Photo updated');
    } catch (err) {
      toast.error(apiError(err, 'We could not upload that image.'));
    } finally {
      setUploading(false);
    }
  };

  return (
    <DashPage
      eyebrow="Account"
      title="Your profile"
      text="Keep your details current so we can reach you about bookings, deliveries and important account updates."
    >
      {error && <Alert severity="error" onClose={() => setError('')} sx={{ mb: 2.4 }}>{error}</Alert>}

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '320px 1fr' }, gap: { xs: 3, md: 4 }, alignItems: 'start' }}>
        <Box sx={{ p: 2.8, borderRadius: '14px', border: '1px solid rgba(200,162,74,0.16)', bgcolor: '#0e0e0e', textAlign: 'center' }}>
          <Typography sx={{ fontSize: 10.5, letterSpacing: '0.2em', textTransform: 'uppercase', color: 'text.secondary', mb: 2 }}>
            Member since {dateShort(user?.created_at)}
          </Typography>
          <Box sx={{ position: 'relative', display: 'inline-block' }}>
            <Avatar
              src={user?.avatar_url ? fileUrl(user.avatar_url) : undefined}
              sx={{
                width: 104, height: 104, mx: 'auto', bgcolor: 'rgba(200,162,74,0.18)',
                color: '#E6CD8A', fontSize: 34, fontWeight: 700,
                border: '1px solid rgba(200,162,74,0.4)',
              }}
            >
              {initials(user?.full_name)}
            </Avatar>
            <Button
              size="small"
              variant="contained"
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
              sx={{
                position: 'absolute', bottom: -6, right: -6, minWidth: 0, width: 34, height: 34,
                borderRadius: '50%', p: 0,
              }}
            >
              {uploading ? <CircularProgress size={15} sx={{ color: '#080808' }} /> : <PhotoCameraIcon sx={{ fontSize: 16 }} />}
            </Button>
            <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={uploadAvatar} />
          </Box>

          <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 26, mt: 2 }}>{user?.full_name}</Typography>
          <Typography sx={{ fontSize: 12.5, color: 'text.secondary', mt: 0.3 }}>{user?.email}</Typography>

          <Stack direction="row" spacing={1} justifyContent="center" sx={{ mt: 1.6 }}>
            {user?.email_verified_at ? (
              <Stack direction="row" spacing={0.5} alignItems="center" sx={{ color: 'success.main' }}>
                <VerifiedIcon sx={{ fontSize: 15 }} />
                <Typography sx={{ fontSize: 11.5 }}>Email verified</Typography>
              </Stack>
            ) : (
              <Stack direction="row" spacing={0.5} alignItems="center" sx={{ color: 'warning.main' }}>
                <MarkEmailReadIcon sx={{ fontSize: 15 }} />
                <Typography sx={{ fontSize: 11.5 }}>Email not verified</Typography>
              </Stack>
            )}
          </Stack>

          {!user?.email_verified_at && (
            <Alert severity="info" sx={{ mt: 2.2, bgcolor: 'rgba(200,162,74,0.05)', textAlign: 'left', fontSize: 12 }}>
              Check your inbox or <Box component={Link} to="/verify-email" sx={{ color: 'gold' }}>request a new link</Box>.
            </Alert>
          )}

          <Divider sx={{ my: 2.4, borderColor: 'rgba(200,162,74,0.12)' }} />

          <Typography sx={{ fontSize: 10.5, letterSpacing: '0.18em', textTransform: 'uppercase', color: 'text.secondary' }}>
            Role
          </Typography>
          <Typography sx={{ fontSize: 13, textTransform: 'capitalize', mt: 0.4 }}>
            {(user?.role_key || 'customer').replace(/_/g, ' ')}
          </Typography>
          <Typography sx={{ fontSize: 11, color: 'text.secondary', mt: 2 }}>
            Last sign-in {dateShort(user?.last_login_at)}
          </Typography>
        </Box>

        <Box sx={{ p: { xs: 2.4, md: 3 }, borderRadius: '14px', border: '1px solid rgba(200,162,74,0.14)', bgcolor: '#0e0e0e' }}>
          <Box component="form" onSubmit={save} noValidate>
            <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 26, mb: 0.6 }}>Personal details</Typography>
            <Typography sx={{ fontSize: 12.5, color: 'text.secondary', mb: 2.6 }}>
              These appear on rental agreements, invoices and delivery paperwork.
            </Typography>

            <Stack spacing={2.2}>
              <TextField fullWidth label="Full name" value={form.fullName} onChange={(e) => set({ fullName: e.target.value })} required />

              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <TextField fullWidth label="Email address" value={user?.email || ''} disabled helperText="Contact support to change your email." />
                <TextField fullWidth label="Phone" value={form.phone} onChange={(e) => set({ phone: e.target.value })} placeholder="+1 (555) 000-0000" />
              </Stack>

              <TextField
                select label="Preferred language" value={form.language}
                onChange={(e) => set({ language: e.target.value })}
                helperText="Interface language and the language we use in emails where possible."
              >
                {LANGUAGES.map((l) => (
                  <MenuItem key={l.code} value={l.code}>{l.native} · {l.label}{l.dir === 'rtl' ? ' (RTL)' : ''}</MenuItem>
                ))}
              </TextField>
            </Stack>

            <Divider sx={{ my: 3, borderColor: 'rgba(200,162,74,0.12)' }} />

            <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 24, mb: 0.4 }}>Notifications</Typography>
            <Typography sx={{ fontSize: 12.5, color: 'text.secondary', mb: 1.6 }}>
              Choose how we keep you informed. Essential security and transactional messages are always sent.
            </Typography>
            <Stack spacing={0.4}>
              {[
                ['notifEmail', 'Email updates', 'Booking confirmations, receipts and status changes.'],
                ['notifSms', 'SMS alerts', 'Short texts for pickup reminders and urgent changes.'],
                ['notifInapp', 'In-app notifications', 'A quiet feed inside your Crown Drive dashboard.'],
                ['marketingOptIn', 'Occasional offers', 'New arrivals, seasonal offers and driving stories.'],
              ].map(([key, label, hint]) => (
                <FormControlLabel
                  key={key}
                  sx={{ alignItems: 'flex-start', m: 0, py: 0.9 }}
                  control={<Checkbox size="small" checked={form[key]} onChange={(e) => set({ [key]: e.target.checked })} sx={{ pt: 0.2 }} />}
                  label={(
                    <Box>
                      <Typography sx={{ fontSize: 13.5 }}>{label}</Typography>
                      <Typography sx={{ fontSize: 11.5, color: 'text.secondary' }}>{hint}</Typography>
                    </Box>
                  )}
                />
              ))}
            </Stack>

            <Divider sx={{ my: 3, borderColor: 'rgba(200,162,74,0.12)' }} />

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.4} alignItems={{ xs: 'stretch', sm: 'center' }}>
              <Button type="submit" variant="contained" disabled={saving}>
                {saving ? <CircularProgress size={18} sx={{ color: '#080808' }} /> : 'Save changes'}
              </Button>
              <Button component={Link} to="/dashboard/security" variant="text" sx={{ fontSize: 12.5 }}>
                Security & password
              </Button>
            </Stack>
          </Box>
        </Box>
      </Box>
    </DashPage>
  );
}
