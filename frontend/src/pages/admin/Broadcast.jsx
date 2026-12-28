import { useState } from 'react';
import {
  Alert, Box, Button, Checkbox, Divider, FormControlLabel, MenuItem, Stack, TextField, Typography,
} from '@mui/material';
import CampaignOutlinedIcon from '@mui/icons-material/CampaignOutlined';
import AdminPage from '../../components/admin/AdminPage';
import AdminCard from '../../components/admin/AdminCard';
import { useDocumentTitle } from '../../components/ui/Common';
import { api, apiError } from '../../lib/api';
import { number, titleize } from '../../lib/format';
import { useToast } from '../../context/ToastContext';

const AUDIENCES = [
  { value: 'customers', label: 'Customers' },
  { value: 'staff', label: 'Staff' },
  { value: 'all', label: 'Everyone' },
];

const CHANNELS = [
  { value: 'inapp', label: 'In-app notification' },
  { value: 'email', label: 'Email' },
  { value: 'sms', label: 'SMS' },
];

export default function AdminBroadcast() {
  useDocumentTitle('Broadcast');
  const toast = useToast();

  const [form, setForm] = useState({
    audience: 'customers',
    channels: ['inapp'],
    title: '',
    message: '',
    emailSubject: '',
  });
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState(null);

  const toggleChannel = (channel) => {
    setForm((prev) => {
      const has = prev.channels.includes(channel);
      const next = has ? prev.channels.filter((c) => c !== channel) : [...prev.channels, channel];
      return { ...prev, channels: next };
    });
  };

  const send = async () => {
    if (!form.title.trim() || form.message.trim().length < 2) {
      toast.error('Add a title and a message.');
      return;
    }
    if (form.channels.length === 0) {
      toast.error('Select at least one delivery channel.');
      return;
    }
    setSending(true);
    setResult(null);
    try {
      const res = await api.post('/admin/broadcast', {
        audience: form.audience,
        channels: form.channels,
        title: form.title.trim(),
        message: form.message.trim(),
        emailSubject: form.emailSubject.trim() || undefined,
      });
      setResult(res.data.data);
      toast.success('Broadcast sent.');
    } catch (err) {
      toast.error(apiError(err, 'We could not send this broadcast.'));
    } finally {
      setSending(false);
    }
  };

  const reset = () => {
    setForm({ audience: 'customers', channels: ['inapp'], title: '', message: '', emailSubject: '' });
    setResult(null);
  };

  return (
    <AdminPage
      eyebrow="People & access"
      title="Broadcast"
      text="Send a coordinated announcement to customers or staff across in-app, email and SMS channels."
    >
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', xl: '1.5fr 1fr' }, gap: 2.4 }}>
        <AdminCard title="Compose" subtitle="Messages respect each member's channel preferences and consent.">
          <Stack spacing={2.2}>
            <TextField select label="Audience" value={form.audience} onChange={(event) => setForm({ ...form, audience: event.target.value })}>
              {AUDIENCES.map((audience) => <MenuItem key={audience.value} value={audience.value}>{audience.label}</MenuItem>)}
            </TextField>

            <Box>
              <Typography sx={{ fontSize: 12, color: 'text.secondary', mb: 0.6 }}>Channels</Typography>
              <Stack direction="row" flexWrap="wrap" gap={1}>
                {CHANNELS.map((channel) => (
                  <Box
                    key={channel.value}
                    sx={{
                      px: 1.4, py: 0.6, borderRadius: '8px', cursor: 'pointer',
                      border: '1px solid',
                      borderColor: form.channels.includes(channel.value) ? 'rgba(200,162,74,0.5)' : 'rgba(200,162,74,0.16)',
                      bgcolor: form.channels.includes(channel.value) ? 'rgba(200,162,74,0.12)' : 'transparent',
                    }}
                    onClick={() => toggleChannel(channel.value)}
                  >
                    <FormControlLabel
                      sx={{ m: 0, pointerEvents: 'none' }}
                      control={<Checkbox size="small" checked={form.channels.includes(channel.value)} sx={{ py: 0.2 }} />}
                      label={<Typography sx={{ fontSize: 12 }}>{channel.label}</Typography>}
                    />
                  </Box>
                ))}
              </Stack>
            </Box>

            <TextField
              label="Title" required value={form.title}
              onChange={(event) => setForm({ ...form, title: event.target.value })}
              helperText="Shown as the notification heading and default email subject."
            />
            <TextField
              label="Message" required multiline minRows={5} value={form.message}
              onChange={(event) => setForm({ ...form, message: event.target.value })}
            />
            <TextField
              label="Email subject override" value={form.emailSubject}
              onChange={(event) => setForm({ ...form, emailSubject: event.target.value })}
              helperText="Optional — used only for the email channel."
            />

            <Stack direction="row" spacing={1.2}>
              <Button variant="contained" startIcon={<CampaignOutlinedIcon sx={{ fontSize: 17 }} />} onClick={send} disabled={sending}>
                {sending ? 'Sending…' : 'Send broadcast'}
              </Button>
              <Button variant="text" onClick={reset} disabled={sending}>Reset</Button>
            </Stack>
          </Stack>
        </AdminCard>

        <Stack spacing={2.4}>
          <AdminCard title="Delivery mode" subtitle="Channels without credentials run in mock mode">
            <Stack spacing={1.2}>
              <Typography sx={{ fontSize: 12, color: 'text.secondary', lineHeight: 1.7 }}>
                Email and SMS are delivered live only when Resend and Twilio credentials are configured on the server.
                In mock mode, messages are recorded and logged without external delivery.
              </Typography>
              <Divider sx={{ borderColor: 'rgba(200,162,74,0.08)' }} />
              <Typography sx={{ fontSize: 11.6, color: 'text.secondary' }}>
                Users who have opted out of marketing or disabled a channel are automatically skipped for that channel.
              </Typography>
            </Stack>
          </AdminCard>

          {result && (
            <AdminCard title="Last broadcast" subtitle={`Audience: ${titleize(form.audience)}`}>
              <Stack spacing={1.4}>
                <Stack direction="row" justifyContent="space-between">
                  <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>Recipients</Typography>
                  <Typography sx={{ fontSize: 13, color: '#E6CD8A', fontWeight: 600 }}>{number(result.recipients)}</Typography>
                </Stack>
                <Stack direction="row" justifyContent="space-between">
                  <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>In-app</Typography>
                  <Typography sx={{ fontSize: 13 }}>{number(result.inapp)}</Typography>
                </Stack>
                <Stack direction="row" justifyContent="space-between">
                  <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>Emails</Typography>
                  <Typography sx={{ fontSize: 13 }}>{number(result.emails)}</Typography>
                </Stack>
                <Stack direction="row" justifyContent="space-between">
                  <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>SMS</Typography>
                  <Typography sx={{ fontSize: 13 }}>{number(result.sms)}</Typography>
                </Stack>
                {result.mode && (
                  <Typography sx={{ fontSize: 11, color: 'text.secondary' }}>
                    Email: {result.mode.email} · SMS: {result.mode.sms}
                  </Typography>
                )}
                {result.failures?.length > 0 && (
                  <Alert severity="warning" sx={{ bgcolor: 'rgba(224,164,88,0.1)', color: 'warning.main' }}>
                    {result.failures.length} delivery failure(s): {result.failures.map((f) => `${f.user} (${f.channel})`).join(', ')}
                  </Alert>
                )}
              </Stack>
            </AdminCard>
          )}
        </Stack>
      </Box>
    </AdminPage>
  );
}
