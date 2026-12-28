import { useEffect, useState } from 'react';
import {
  Box, Button, Divider, MenuItem, Skeleton, Stack, TextField, Typography,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import SaveIcon from '@mui/icons-material/Save';
import { Link, useParams } from 'react-router-dom';
import AdminPage from '../../components/admin/AdminPage';
import AdminCard from '../../components/admin/AdminCard';
import { ORDER_STATUSES } from '../../components/admin/options';
import { EmptyState, PriceRow, StatusChip, useDocumentTitle } from '../../components/ui/Common';
import { api, apiError } from '../../lib/api';
import { dateTime, money2, titleize } from '../../lib/format';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function AdminOrderDetail() {
  const { id } = useParams();
  useDocumentTitle('Order detail');
  const { can } = useAuth();
  const toast = useToast();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ status: 'pending', trackingNumber: '' });

  const load = (quiet = false) => {
    if (!quiet) setLoading(true);
    api.get(`/admin/orders/${id}`)
      .then((res) => {
        const payload = res.data.data;
        setData(payload);
        setForm({ status: payload.order?.status || 'pending', trackingNumber: payload.order?.tracking_number || '' });
      })
      .catch((err) => toast.error(apiError(err, 'We could not load this order.')))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [id]);

  const save = async () => {
    setSaving(true);
    try {
      const res = await api.patch(`/admin/orders/${id}`, {
        status: form.status,
        trackingNumber: form.trackingNumber || null,
      });
      setData((prev) => ({ ...prev, order: { ...prev.order, ...res.data.data.order } }));
      toast.success('Order updated.');
    } catch (err) {
      toast.error(apiError(err, 'We could not update this order.'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <AdminPage eyebrow="Commerce" title="Order" actions={<Button component={Link} to="/admin/orders" startIcon={<ArrowBackIcon />}>Back</Button>}>
        <Skeleton variant="rounded" height={480} sx={{ bgcolor: 'rgba(255,255,255,0.04)' }} />
      </AdminPage>
    );
  }

  if (!data?.order) {
    return (
      <AdminPage eyebrow="Commerce" title="Order">
        <EmptyState title="Order not found" text="It may have been removed." action={<Button component={Link} to="/admin/orders" variant="contained">Back to orders</Button>} />
      </AdminPage>
    );
  }

  const o = data.order;

  return (
    <AdminPage
      eyebrow={`Order ${o.reference}`}
      title={o.customer_name}
      text={`${o.customer_email} · placed ${dateTime(o.created_at)}`}
      actions={(
        <>
          <Button component={Link} to="/admin/orders" size="small" variant="text" startIcon={<ArrowBackIcon sx={{ fontSize: 16 }} />}>Orders</Button>
          {can('orders:write') && (
            <Button size="small" variant="contained" startIcon={<SaveIcon sx={{ fontSize: 16 }} />} onClick={save} disabled={saving}>
              {saving ? 'Saving…' : 'Save'}
            </Button>
          )}
        </>
      )}
    >
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', xl: '1.6fr 1fr' }, gap: { xs: 2, md: 2.4 } }}>
        <Stack spacing={{ xs: 2, md: 2.4 }}>
          <AdminCard title="Fulfilment" subtitle="Update the order state and add tracking for the customer.">
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
              <TextField select label="Status" value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })} disabled={!can('orders:write')}>
                {ORDER_STATUSES.map((status) => <MenuItem key={status} value={status}>{titleize(status)}</MenuItem>)}
              </TextField>
              <TextField label="Tracking number" value={form.trackingNumber} onChange={(event) => setForm({ ...form, trackingNumber: event.target.value })} disabled={!can('orders:write')} />
            </Box>
            <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 2 }}>
              <StatusChip status={o.status} />
              <StatusChip status={o.payment_status} />
              <Typography sx={{ fontSize: 11.5, color: 'text.secondary' }}>{titleize(o.delivery_type || 'shipping')}</Typography>
            </Stack>
          </AdminCard>

          <AdminCard title="Items">
            <Stack spacing={1.4} divider={<Divider sx={{ borderColor: 'rgba(200,162,74,0.08)' }} />}>
              {(data.items || []).map((item) => (
                <Stack key={item.id} direction="row" justifyContent="space-between" alignItems="center" spacing={1.4}>
                  <Box sx={{ minWidth: 0 }}>
                    <Typography sx={{ fontSize: 12.8, fontWeight: 600 }}>{item.name}</Typography>
                    <Typography sx={{ fontSize: 11, color: 'text.secondary' }}>{item.qty} × {money2(item.unit_price)}</Typography>
                  </Box>
                  <Typography sx={{ fontSize: 12.6, color: '#E6CD8A' }}>{money2(item.total)}</Typography>
                </Stack>
              ))}
              {(!data.items || data.items.length === 0) && (
                <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>No line items recorded.</Typography>
              )}
            </Stack>
          </AdminCard>

          <AdminCard title="Payments">
            {data.payments?.length ? (
              <Stack spacing={1.2} divider={<Divider sx={{ borderColor: 'rgba(200,162,74,0.08)' }} />}>
                {data.payments.map((payment) => (
                  <Stack key={payment.id} direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
                    <Box>
                      <Typography sx={{ fontSize: 12, fontFamily: 'monospace' }}>{payment.reference}</Typography>
                      <Typography sx={{ fontSize: 10.6, color: 'text.secondary' }}>{titleize(payment.provider)} · {dateTime(payment.created_at)}</Typography>
                    </Box>
                    <Stack alignItems="flex-end" spacing={0.2}>
                      <StatusChip status={payment.status} />
                      <Typography sx={{ fontSize: 11.6, color: '#E6CD8A' }}>{money2(payment.amount)}</Typography>
                    </Stack>
                  </Stack>
                ))}
              </Stack>
            ) : <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>No payments recorded.</Typography>}
          </AdminCard>
        </Stack>

        <Stack spacing={{ xs: 2, md: 2.4 }}>
          <AdminCard title="Summary">
            <PriceRow label="Subtotal" value={money2(o.subtotal)} />
            {Number(o.discount) > 0 && <PriceRow label={`Discount${o.coupon_code ? ` (${o.coupon_code})` : ''}`} value={`− ${money2(o.discount)}`} />}
            <PriceRow label="Shipping" value={money2(o.shipping_fee)} />
            <PriceRow label="Tax" value={money2(o.tax)} />
            <Divider sx={{ borderColor: 'rgba(200,162,74,0.1)', my: 0.6 }} />
            <PriceRow label="Total" value={money2(o.total)} strong accent />
          </AdminCard>

          <AdminCard title="Shipping address">
            {o.shipping_address && typeof o.shipping_address === 'object' ? (
              <Typography sx={{ fontSize: 12.3, color: 'text.secondary', whiteSpace: 'pre-wrap', lineHeight: 1.8 }}>
                {[o.shipping_address.name, o.shipping_address.line1, o.shipping_address.line2, o.shipping_address.city, o.shipping_address.state, o.shipping_address.zip, o.shipping_address.country]
                  .filter(Boolean).join('\n')}
              </Typography>
            ) : (
              <Typography sx={{ fontSize: 12.2, color: 'text.secondary' }}>No shipping address on file.</Typography>
            )}
          </AdminCard>

          <AdminCard title="Customer">
            <Typography sx={{ fontSize: 13.4, fontWeight: 600 }}>{o.customer_name}</Typography>
            <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>{o.customer_email}</Typography>
          </AdminCard>
        </Stack>
      </Box>
    </AdminPage>
  );
}
