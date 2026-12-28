import { useEffect, useState } from 'react';
import {
  Alert, Box, Button, Divider, Stack, Typography,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import StorefrontIcon from '@mui/icons-material/Storefront';
import { Link, useParams } from 'react-router-dom';
import DashPage from '../../components/dashboard/DashPage';
import {
  EmptyState, PageLoader, PriceRow, StatusChip, useDocumentTitle,
} from '../../components/ui/Common';
import DataTable from '../../components/ui/DataTable';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import { api, apiError } from '../../lib/api';
import { dateShort, money2, titleize } from '../../lib/format';
import { useToast } from '../../context/ToastContext';

const CANCELLABLE = ['pending', 'paid', 'processing'];

export default function DashboardOrderDetail() {
  const { reference } = useParams();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancelOpen, setCancelOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  useDocumentTitle(reference ? `Order ${reference}` : 'Order');

  const load = () => {
    setLoading(true);
    api.get(`/orders/${reference}`)
      .then((res) => { setData(res.data.data); setError(''); })
      .catch((err) => setError(apiError(err, 'We could not load that order.')))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [reference]);

  const order = data?.order;
  const items = data?.items || [];
  const payments = data?.payments || [];
  const address = order?.shipping_address;

  const cancel = async () => {
    setBusy(true);
    try {
      await api.post(`/orders/${order.id}/cancel`);
      toast.success('Order cancelled');
      setCancelOpen(false);
      load();
    } catch (err) {
      toast.error(apiError(err, 'This order can no longer be cancelled online.'));
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <PageLoader label="Loading your order…" />;
  if (error) {
    return (
      <EmptyState
        title="Order unavailable"
        text={error}
        action={<Button component={Link} to="/dashboard/orders" variant="contained">Back to orders</Button>}
      />
    );
  }
  if (!order) return null;

  return (
    <DashPage
      eyebrow="Shop order"
      title={order.reference}
      text={`Placed ${dateShort(order.created_at)} · ${items.length} ${items.length === 1 ? 'item' : 'items'}`}
      action={(
        <Stack direction="row" spacing={1} flexWrap="wrap">
          <Button component={Link} to="/dashboard/orders" startIcon={<ArrowBackIcon />} size="small">All orders</Button>
          <StatusChip status={order.status} />
        </Stack>
      )}
    >
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1.5fr 1fr' }, gap: { xs: 2.4, md: 3 }, alignItems: 'start' }}>
        <Stack spacing={2.4}>
          <Box sx={{ p: 2.6, borderRadius: '14px', border: '1px solid rgba(200,162,74,0.14)', bgcolor: '#0e0e0e' }}>
            <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 24, mb: 1.6 }}>Items</Typography>
            <DataTable
              dense
              minWidth={620}
              rows={items}
              emptyTitle="No items on this order"
              columns={[
                {
                  key: 'name',
                  label: 'Product',
                  render: (r) => (
                    <Box>
                      <Typography sx={{ fontSize: 13, fontWeight: 600 }}>{r.name}</Typography>
                      <Typography sx={{ fontSize: 11, color: 'text.secondary' }}>SKU: {r.sku || '—'}</Typography>
                    </Box>
                  ),
                },
                { key: 'unit_price', label: 'Unit price', render: (r) => money2(r.unit_price) },
                { key: 'qty', label: 'Qty', align: 'center' },
                { key: 'total', label: 'Line total', align: 'right', render: (r) => money2(r.total) },
              ]}
            />
          </Box>

          <Box sx={{ p: 2.6, borderRadius: '14px', border: '1px solid rgba(200,162,74,0.14)', bgcolor: '#0e0e0e' }}>
            <Stack direction="row" spacing={1.2} alignItems="center" sx={{ mb: 1.6 }}>
              {order.delivery_type === 'pickup' ? <StorefrontIcon sx={{ color: 'gold' }} /> : <LocalShippingIcon sx={{ color: 'gold' }} />}
              <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 23 }}>
                {order.delivery_type === 'pickup' ? 'Branch pickup' : 'Shipping'}
              </Typography>
            </Stack>
            {order.delivery_type === 'shipping' && address ? (
              <Typography sx={{ fontSize: 13.5, color: 'text.secondary', lineHeight: 1.9 }}>
                {address.line1}<br />
                {address.line2 ? <>{address.line2}<br /></> : null}
                {[address.city, address.state, address.zip].filter(Boolean).join(', ')}<br />
                {address.country || 'United States'}
              </Typography>
            ) : (
              <Typography sx={{ fontSize: 13.5, color: 'text.secondary' }}>
                Collect from your selected Crown Drive branch. Bring your order reference and a photo ID.
              </Typography>
            )}
            {order.tracking_number && (
              <Alert severity="info" sx={{ mt: 2, bgcolor: 'rgba(200,162,74,0.05)' }}>
                Tracking number: <strong>{order.tracking_number}</strong>
              </Alert>
            )}
          </Box>

          <Box sx={{ p: 2.6, borderRadius: '14px', border: '1px solid rgba(200,162,74,0.14)', bgcolor: '#0e0e0e' }}>
            <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 24, mb: 1.4 }}>Payments</Typography>
            <DataTable
              dense
              minWidth={520}
              rows={payments}
              emptyTitle="No payments recorded"
              emptyText="This order has no payment transactions yet."
              columns={[
                { key: 'reference', label: 'Reference' },
                { key: 'provider', label: 'Provider', render: (r) => titleize(r.provider) },
                { key: 'amount', label: 'Amount', render: (r) => money2(r.amount) },
                { key: 'status', label: 'Status', render: (r) => <StatusChip status={r.status} /> },
                { key: 'created_at', label: 'Date', render: (r) => dateShort(r.created_at) },
              ]}
            />
          </Box>
        </Stack>

        <Stack spacing={2.4}>
          <Box sx={{ p: 2.6, borderRadius: '14px', border: '1px solid rgba(200,162,74,0.2)', bgcolor: '#0c0c0c' }}>
            <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 24, mb: 1.4 }}>Summary</Typography>
            <PriceRow label="Subtotal" value={money2(order.subtotal)} />
            {Number(order.discount) > 0 && <PriceRow label={`Discount${order.coupon_code ? ` · ${order.coupon_code}` : ''}`} value={`−${money2(order.discount)}`} />}
            <PriceRow label="Shipping" value={Number(order.shipping_fee) > 0 ? money2(order.shipping_fee) : 'Free'} />
            <PriceRow label="Tax" value={money2(order.tax)} />
            <Divider sx={{ my: 1.2, borderColor: 'rgba(200,162,74,0.14)' }} />
            <PriceRow label="Total" value={money2(order.total)} strong accent />
            <PriceRow label="Payment status" value={titleize(order.payment_status)} />
          </Box>

          <Box sx={{ p: 2.6, borderRadius: '14px', border: '1px solid rgba(200,162,74,0.14)', bgcolor: '#0e0e0e' }}>
            <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 22, mb: 1 }}>Need to change something?</Typography>
            <Typography sx={{ fontSize: 12.5, color: 'text.secondary', lineHeight: 1.7, mb: 2 }}>
              Orders can be cancelled online until they are shipped or ready for pickup.
            </Typography>
            {CANCELLABLE.includes(order.status) ? (
              <Button fullWidth variant="outlined" color="error" size="small" onClick={() => setCancelOpen(true)}>
                Cancel this order
              </Button>
            ) : (
              <Button fullWidth component={Link} to="/contact" variant="outlined" size="small">Contact support</Button>
            )}
          </Box>
        </Stack>
      </Box>

      <ConfirmDialog
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        onConfirm={cancel}
        title="Cancel this order?"
        text="Stock will be released and any eligible refund returned to your original payment method."
        confirmLabel="Cancel order"
        cancelLabel="Keep order"
        destructive
        loading={busy}
      />
    </DashPage>
  );
}
