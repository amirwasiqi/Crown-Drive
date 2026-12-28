import { useEffect, useMemo, useState } from 'react';
import {
  Alert, Box, Button, Divider, Skeleton, Stack, Tab, Tabs, TextField, Typography,
} from '@mui/material';
import SaveIcon from '@mui/icons-material/Save';
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined';
import TuneOutlinedIcon from '@mui/icons-material/TuneOutlined';
import PublicOutlinedIcon from '@mui/icons-material/PublicOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import CodeOutlinedIcon from '@mui/icons-material/CodeOutlined';
import AdminPage from '../../components/admin/AdminPage';
import AdminCard from '../../components/admin/AdminCard';
import { useDocumentTitle } from '../../components/ui/Common';
import { api, apiError } from '../../lib/api';
import { useToast } from '../../context/ToastContext';

function Section({ title, subtitle, children, columns = 2 }) {
  return (
    <AdminCard title={title} subtitle={subtitle}>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: `repeat(${columns}, 1fr)` }, gap: 2 }}>
        {children}
      </Box>
    </AdminCard>
  );
}

export default function AdminSettings() {
  useDocumentTitle('Settings');
  const toast = useToast();
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState(0);
  const [advanced, setAdvanced] = useState({
    brand: '', social: '', taxes: '', rental: '', shop: '', maintenance: '', content: '', security: '', notifications: '',
  });

  useEffect(() => {
    api.get('/admin/settings')
      .then((res) => {
        const data = res.data.data || {};
        setSettings(data);
        const strings = {};
        for (const key of Object.keys(advanced)) {
          strings[key] = data[key] ? JSON.stringify(data[key], null, 2) : '';
        }
        setAdvanced(strings);
      })
      .catch((err) => toast.error(apiError(err, 'We could not load settings.')))
      .finally(() => setLoading(false));
  }, []);

  const set = (key, patch) => {
    const merged = { ...(settings?.[key] || {}), ...patch };
    setSettings((prev) => ({ ...prev, [key]: merged }));
    setAdvanced((prev) => ({ ...prev, [key]: JSON.stringify(merged, null, 2) }));
  };

  const save = async () => {
    let parsed = { ...settings };
    try {
      for (const [key, value] of Object.entries(advanced)) {
        if (value.trim()) parsed[key] = JSON.parse(value);
      }
    } catch {
      toast.error('One of the advanced JSON fields contains invalid JSON.');
      return;
    }
    setSaving(true);
    try {
      await api.put('/admin/settings', parsed);
      toast.success('Settings saved.');
    } catch (err) {
      toast.error(apiError(err, 'We could not save settings.'));
    } finally {
      setSaving(false);
    }
  };

  const brand = settings?.brand || {};
  const social = settings?.social || {};
  const taxes = settings?.taxes || {};
  const rental = settings?.rental || {};
  const shop = settings?.shop || {};
  const maintenance = settings?.maintenance || {};

  const tabs = useMemo(() => ([
    { label: 'Brand', icon: <StorefrontOutlinedIcon sx={{ fontSize: 16 }} /> },
    { label: 'Rental', icon: <TuneOutlinedIcon sx={{ fontSize: 16 }} /> },
    { label: 'Shop', icon: <LocalShippingOutlinedIcon sx={{ fontSize: 16 }} /> },
    { label: 'Tax & terms', icon: <ReceiptLongOutlinedIcon sx={{ fontSize: 16 }} /> },
    { label: 'Advanced', icon: <CodeOutlinedIcon sx={{ fontSize: 16 }} /> },
  ]), []);

  if (loading) {
    return (
      <AdminPage eyebrow="Platform" title="Settings">
        <Skeleton variant="rounded" height={520} sx={{ bgcolor: 'rgba(255,255,255,0.04)' }} />
      </AdminPage>
    );
  }

  return (
    <AdminPage
      eyebrow="Platform"
      title="Settings"
      text="Company identity, rental rules, shop economics and platform behaviour. Changes are audited."
      actions={(
        <Button variant="contained" startIcon={<SaveIcon sx={{ fontSize: 17 }} />} onClick={save} disabled={saving}>
          {saving ? 'Saving…' : 'Save settings'}
        </Button>
      )}
    >
      <Tabs value={tab} onChange={(_, value) => setTab(value)} variant="scrollable" sx={{ mb: 2.4, borderBottom: '1px solid rgba(200,162,74,0.12)' }}>
        {tabs.map((item) => <Tab key={item.label} icon={item.icon} iconPosition="start" label={item.label} sx={{ textTransform: 'none', minHeight: 46, fontSize: 13 }} />)}
      </Tabs>

      {tab === 0 && (
        <Stack spacing={2.4}>
          <Section title="Brand" subtitle="Shown across the website, emails and legal pages.">
            <TextField label="Company name" value={brand.name || ''} onChange={(event) => set('brand', { name: event.target.value })} />
            <TextField label="Tagline" value={brand.tagline || ''} onChange={(event) => set('brand', { tagline: event.target.value })} />
            <TextField label="Public email" value={brand.email || ''} onChange={(event) => set('brand', { email: event.target.value })} />
            <TextField label="Public phone" value={brand.phone || ''} onChange={(event) => set('brand', { phone: event.target.value })} />
          </Section>
          <Section title="Social profiles" subtitle="Links used in the footer and contact page.">
            {['x', 'facebook', 'instagram', 'youtube'].map((key) => (
              <TextField
                key={key}
                label={key === 'x' ? 'X / Twitter' : key.charAt(0).toUpperCase() + key.slice(1)}
                value={social[key] || ''}
                onChange={(event) => set('social', { [key]: event.target.value })}
              />
            ))}
          </Section>
        </Stack>
      )}

      {tab === 1 && (
        <Stack spacing={2.4}>
          <Section title="Rental rules" subtitle="Applied to every booking quote and contract." columns={3}>
            <TextField label="Minimum age" type="number" value={rental.minAge ?? ''} onChange={(event) => set('rental', { minAge: Number(event.target.value) })} />
            <TextField label="Security deposit (USD)" type="number" value={rental.deposit ?? ''} onChange={(event) => set('rental', { deposit: Number(event.target.value) })} />
            <TextField label="Miles per day" type="number" value={rental.mileagePerDay ?? ''} onChange={(event) => set('rental', { mileagePerDay: Number(event.target.value) })} />
            <TextField label="Grace period (minutes)" type="number" value={rental.graceMinutes ?? ''} onChange={(event) => set('rental', { graceMinutes: Number(event.target.value) })} />
            <TextField label="Late fee per hour (USD)" type="number" value={rental.lateFeePerHour ?? ''} onChange={(event) => set('rental', { lateFeePerHour: Number(event.target.value) })} />
            <TextField label="Free cancellation window (hours)" type="number" value={rental.cancellationWindowHours ?? ''} onChange={(event) => set('rental', { cancellationWindowHours: Number(event.target.value) })} />
            <TextField label="Fuel policy" value={rental.fuelPolicy || ''} onChange={(event) => set('rental', { fuelPolicy: event.target.value })} sx={{ gridColumn: { sm: 'span 2' } }} />
          </Section>
          <Section title="Advanced rental data" subtitle="The complete rental policy object, including insurance tiers and extras." columns={1}>
            <TextField
              label="Rental policy (JSON)" multiline minRows={10}
              value={advanced.rental}
              onChange={(event) => {
                setAdvanced((prev) => ({ ...prev, rental: event.target.value }));
                try {
                  setSettings((prev) => ({ ...prev, rental: JSON.parse(event.target.value) }));
                } catch { /* keep typing */ }
              }}
              helperText="Includes insuranceOptions[] and extras[] alongside the numeric rules above."
            />
          </Section>
        </Stack>
      )}

      {tab === 2 && (
        <Section title="Shop economics" subtitle="Shipping thresholds and pickup availability for the product store.">
          <TextField label="Standard shipping (USD)" type="number" value={shop.standardShipping ?? ''} onChange={(event) => set('shop', { standardShipping: Number(event.target.value) })} />
          <TextField label="Free shipping threshold (USD)" type="number" value={shop.freeShippingThreshold ?? ''} onChange={(event) => set('shop', { freeShippingThreshold: Number(event.target.value) })} />
          <TextField label="Shop tax rate" type="number" inputProps={{ step: 0.0001 }} value={shop.taxRate ?? ''} onChange={(event) => set('shop', { taxRate: Number(event.target.value) })} />
          <TextField label="Pickup enabled" select value={shop.pickupEnabled ? 'yes' : 'no'} onChange={(event) => set('shop', { pickupEnabled: event.target.value === 'yes' })}>
            <option value="yes">Yes</option>
            <option value="no">No</option>
          </TextField>
        </Section>
      )}

      {tab === 3 && (
        <Stack spacing={2.4}>
          <Section title="Tax" subtitle="Default tax applied to rentals and orders.">
            <TextField label="Tax rate" type="number" inputProps={{ step: 0.0001 }} value={taxes.rate ?? ''} onChange={(event) => set('taxes', { rate: Number(event.target.value) })} />
            <TextField label="Tax label" value={taxes.label || ''} onChange={(event) => set('taxes', { label: event.target.value })} />
          </Section>
          <Section title="Terms & maintenance" subtitle="The contract terms version is stamped on every generated contract.">
            <TextField label="Terms version" value={settings?.termsVersion || ''} onChange={(event) => setSettings((prev) => ({ ...prev, termsVersion: event.target.value }))} />
            <TextField label="Default service interval (miles)" type="number" value={maintenance.defaultServiceMiles ?? ''} onChange={(event) => set('maintenance', { defaultServiceMiles: Number(event.target.value) })} />
          </Section>
        </Stack>
      )}

      {tab === 4 && (
        <Stack spacing={2.4}>
          <Alert severity="info" sx={{ bgcolor: 'rgba(200,162,74,0.08)', color: 'text.secondary', border: '1px solid rgba(200,162,74,0.2)' }}>
            These blocks store structured configuration used by the platform. Edit carefully — invalid JSON is rejected on save.
          </Alert>
          {['content', 'security', 'notifications'].map((key) => (
            <AdminCard key={key} title={key.charAt(0).toUpperCase() + key.slice(1)} subtitle={`Structured ${key} configuration`}>
              <TextField
                label={`${key} (JSON)`} multiline minRows={5} fullWidth
                value={advanced[key]}
                onChange={(event) => setAdvanced((prev) => ({ ...prev, [key]: event.target.value }))}
              />
            </AdminCard>
          ))}
        </Stack>
      )}

      <Divider sx={{ borderColor: 'rgba(200,162,74,0.12)', my: 2.6 }} />
      <Stack direction="row" spacing={1.4} alignItems="center">
        <PublicOutlinedIcon sx={{ fontSize: 17, color: 'text.secondary' }} />
        <Typography sx={{ fontSize: 11.6, color: 'text.secondary' }}>
          Integration credentials (Stripe, PayPal, Resend, Twilio, S3) are configured through server environment variables, never here.
        </Typography>
      </Stack>
    </AdminPage>
  );
}
