import { useEffect, useState } from 'react';
import {
  Box, Button, Chip, Divider, Skeleton, Stack, Typography,
} from '@mui/material';
import RefreshIcon from '@mui/icons-material/Refresh';
import BoltOutlinedIcon from '@mui/icons-material/BoltOutlined';
import StorageOutlinedIcon from '@mui/icons-material/StorageOutlined';
import MemoryOutlinedIcon from '@mui/icons-material/MemoryOutlined';
import PeopleAltOutlinedIcon from '@mui/icons-material/PeopleAltOutlined';
import DirectionsCarOutlinedIcon from '@mui/icons-material/DirectionsCarOutlined';
import EventAvailableOutlinedIcon from '@mui/icons-material/EventAvailableOutlined';
import PaymentsOutlinedIcon from '@mui/icons-material/PaymentsOutlined';
import SyncOutlinedIcon from '@mui/icons-material/SyncOutlined';
import AdminPage from '../../components/admin/AdminPage';
import AdminCard from '../../components/admin/AdminCard';
import StatCard from '../../components/ui/StatCard';
import { useDocumentTitle } from '../../components/ui/Common';
import { api, apiError } from '../../lib/api';
import { dateTime, number, titleize } from '../../lib/format';
import { useToast } from '../../context/ToastContext';

function integrationTone(value) {
  if (value === true || value === 'live' || value === 'configured') return { color: '#7FB77E', bg: 'rgba(127,183,126,0.14)' };
  if (value === 'mock') return { color: '#E0A458', bg: 'rgba(224,164,88,0.14)' };
  return { color: '#9A958A', bg: 'rgba(154,149,138,0.12)' };
}

function IntegrationRow({ label, value }) {
  const tone = integrationTone(value);
  const text = typeof value === 'boolean' ? (value ? 'Configured' : 'Not configured') : titleize(String(value));
  return (
    <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1} sx={{ py: 0.9 }}>
      <Typography sx={{ fontSize: 12.5 }}>{label}</Typography>
      <Chip size="small" label={text} sx={{ height: 22, fontSize: 10.5, fontWeight: 600, color: tone.color, bgcolor: tone.bg }} />
    </Stack>
  );
}

function uptime(seconds) {
  const s = Number(seconds) || 0;
  const days = Math.floor(s / 86400);
  const hours = Math.floor((s % 86400) / 3600);
  const minutes = Math.floor((s % 3600) / 60);
  if (days) return `${days}d ${hours}h`;
  if (hours) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

export default function AdminSystem() {
  useDocumentTitle('System health');
  const toast = useToast();
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [flushing, setFlushing] = useState(false);

  const load = () => {
    setLoading(true);
    api.get('/admin/system/health')
      .then((res) => setHealth(res.data.data))
      .catch((err) => toast.error(apiError(err, 'We could not load system health.')))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const flush = async () => {
    setFlushing(true);
    try {
      const res = await api.post('/admin/system/flush-first-signins');
      toast.success(`${res.data.data.written} first sign-in record(s) written to the private file.`);
      load();
    } catch (err) {
      toast.error(apiError(err, 'We could not flush the first sign-in queue.'));
    } finally {
      setFlushing(false);
    }
  };

  if (loading) {
    return (
      <AdminPage eyebrow="Platform" title="System health">
        <Skeleton variant="rounded" height={520} sx={{ bgcolor: 'rgba(255,255,255,0.04)' }} />
      </AdminPage>
    );
  }

  if (!health) {
    return (
      <AdminPage eyebrow="Platform" title="System health">
        <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>Health data is unavailable right now.</Typography>
      </AdminPage>
    );
  }

  const { counts = {}, memory = {}, database = {}, integrations = {}, first_signins_file: file = {} } = health;

  return (
    <AdminPage
      eyebrow="Platform"
      title="System health"
      text="Live service status, database connectivity, integration modes and the private first sign-in ledger."
      actions={(
        <Button variant="outlined" startIcon={<RefreshIcon sx={{ fontSize: 16 }} />} onClick={load}>Refresh</Button>
      )}
    >
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', lg: 'repeat(4, 1fr)' }, gap: 1.6, mb: 2.6 }}>
        <StatCard label="Status" value={health.status === 'ok' ? 'Healthy' : titleize(health.status || 'unknown')} hint={`Node ${health.node_version}`} icon={<BoltOutlinedIcon />} accent />
        <StatCard label="Uptime" value={uptime(health.uptime_seconds)} hint="Since last restart" icon={<SyncOutlinedIcon />} />
        <StatCard label="DB latency" value={`${database.latency_ms ?? '—'} ms`} hint={database.version || 'PostgreSQL'} icon={<StorageOutlinedIcon />} />
        <StatCard label="Memory" value={`${memory.heap_used_mb ?? 0} MB`} hint={`RSS ${memory.rss_mb ?? 0} MB`} icon={<MemoryOutlinedIcon />} />
      </Box>

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', xl: '1.4fr 1fr' }, gap: 2.4 }}>
        <Stack spacing={2.4}>
          <AdminCard title="Data snapshot" subtitle="Live row counts across the platform">
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(3, 1fr)' }, gap: 1.4 }}>
              {[
                { label: 'Users', value: counts.users, icon: <PeopleAltOutlinedIcon sx={{ fontSize: 18 }} /> },
                { label: 'Vehicles', value: counts.vehicles, icon: <DirectionsCarOutlinedIcon sx={{ fontSize: 18 }} /> },
                { label: 'Reservations', value: counts.reservations, icon: <EventAvailableOutlinedIcon sx={{ fontSize: 18 }} /> },
                { label: 'Shop orders', value: counts.orders, icon: <BoltOutlinedIcon sx={{ fontSize: 18 }} /> },
                { label: 'Payments', value: counts.payments, icon: <PaymentsOutlinedIcon sx={{ fontSize: 18 }} /> },
                { label: 'Audit entries', value: counts.audit_logs, icon: <StorageOutlinedIcon sx={{ fontSize: 18 }} /> },
              ].map((item) => (
                <Box key={item.label} sx={{ p: 1.6, borderRadius: '10px', border: '1px solid rgba(200,162,74,0.12)', bgcolor: 'rgba(255,255,255,0.015)' }}>
                  <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ color: 'text.secondary' }}>
                    <Typography sx={{ fontSize: 10.5, letterSpacing: '0.12em', textTransform: 'uppercase' }}>{item.label}</Typography>
                    {item.icon}
                  </Stack>
                  <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 26, color: '#E6CD8A', mt: 0.4 }}>
                    {number(item.value)}
                  </Typography>
                </Box>
              ))}
            </Box>
            <Divider sx={{ borderColor: 'rgba(200,162,74,0.1)', my: 2 }} />
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2.4}>
              <Typography sx={{ fontSize: 11.8, color: 'text.secondary' }}>Active sessions: <Box component="span" sx={{ color: 'cream' }}>{number(counts.active_sessions)}</Box></Typography>
              <Typography sx={{ fontSize: 11.8, color: 'text.secondary' }}>First sign-ins: <Box component="span" sx={{ color: 'cream' }}>{number(counts.first_signins)}</Box></Typography>
              <Typography sx={{ fontSize: 11.8, color: 'text.secondary' }}>Awaiting file sync: <Box component="span" sx={{ color: 'cream' }}>{number(counts.first_signins_pending)}</Box></Typography>
            </Stack>
          </AdminCard>

          <AdminCard
            title="First sign-in ledger"
            subtitle="Private, deduplicated record of every customer's first authentication"
            action={(
              <Button size="small" variant="outlined" onClick={flush} disabled={flushing || (counts.first_signins_pending || 0) === 0}>
                {flushing ? 'Flushing…' : 'Flush queue'}
              </Button>
            )}
          >
            <Stack spacing={1}>
              <Stack direction="row" justifyContent="space-between">
                <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>Private file</Typography>
                <Typography sx={{ fontSize: 11.5, fontFamily: 'monospace', color: 'text.secondary', maxWidth: 360, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {file.path || 'backend/private-data/first-signins.jsonl'}
                </Typography>
              </Stack>
              <Stack direction="row" justifyContent="space-between">
                <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>File status</Typography>
                <Chip size="small" label={file.exists ? 'Available' : 'Pending first write'} sx={{ height: 20, fontSize: 10, color: file.exists ? '#7FB77E' : '#E0A458', bgcolor: file.exists ? 'rgba(127,183,126,0.14)' : 'rgba(224,164,88,0.14)' }} />
              </Stack>
              <Typography sx={{ fontSize: 11.4, color: 'text.secondary', mt: 0.4 }}>
                Each sign-in is committed to PostgreSQL immediately and mirrored to the JSONL ledger. Pending rows flush automatically and can be forced here.
              </Typography>
            </Stack>
          </AdminCard>
        </Stack>

        <Stack spacing={2.4}>
          <AdminCard title="Integrations" subtitle="Live when credentials are configured, otherwise mock mode">
            <IntegrationRow label="Google OAuth" value={integrations.google_oauth} />
            <Divider sx={{ borderColor: 'rgba(200,162,74,0.08)' }} />
            <IntegrationRow label="Email (Resend)" value={integrations.email} />
            <Divider sx={{ borderColor: 'rgba(200,162,74,0.08)' }} />
            <IntegrationRow label="SMS (Twilio)" value={integrations.sms} />
            <Divider sx={{ borderColor: 'rgba(200,162,74,0.08)' }} />
            <IntegrationRow label="Payments" value={integrations.payments} />
            <Divider sx={{ borderColor: 'rgba(200,162,74,0.08)' }} />
            <IntegrationRow label="Stripe key" value={integrations.stripe_key} />
            <Divider sx={{ borderColor: 'rgba(200,162,74,0.08)' }} />
            <IntegrationRow label="PayPal" value={integrations.paypal} />
            <Divider sx={{ borderColor: 'rgba(200,162,74,0.08)' }} />
            <IntegrationRow label="Storage" value={integrations.storage} />
          </AdminCard>

          <AdminCard title="Database" subtitle="PostgreSQL connection pool">
            <Stack spacing={1.2}>
              <Stack direction="row" justifyContent="space-between">
                <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>Version</Typography>
                <Typography sx={{ fontSize: 11.5, textAlign: 'right', maxWidth: 220 }}>{database.version || '—'}</Typography>
              </Stack>
              <Stack direction="row" justifyContent="space-between">
                <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>Server time</Typography>
                <Typography sx={{ fontSize: 11.8 }}>{database.server_time ? dateTime(database.server_time) : '—'}</Typography>
              </Stack>
              <Stack direction="row" justifyContent="space-between">
                <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>Pool size</Typography>
                <Typography sx={{ fontSize: 11.8 }}>{database.pool_total ?? '—'}</Typography>
              </Stack>
            </Stack>
          </AdminCard>
        </Stack>
      </Box>
    </AdminPage>
  );
}
