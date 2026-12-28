import { useEffect, useMemo, useState } from 'react';
import {
  Alert, Box, Button, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle,
  Divider, Stack, TextField, Typography,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import DownloadIcon from '@mui/icons-material/Download';
import EventRepeatIcon from '@mui/icons-material/EventRepeat';
import CancelOutlinedIcon from '@mui/icons-material/CancelOutlined';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import LockIcon from '@mui/icons-material/Lock';
import { Link, useNavigate, useParams } from 'react-router-dom';
import DashPage from '../../components/dashboard/DashPage';
import { EmptyState, PageLoader, PriceRow, StatusChip, useDocumentTitle } from '../../components/ui/Common';
import SmartImage from '../../components/ui/SmartImage';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import DataTable from '../../components/ui/DataTable';
import { api, apiError } from '../../lib/api';
import { dateShort, dateTime, money2, titleize, vehicleName, toInputDateTime } from '../../lib/format';
import { useToast } from '../../context/ToastContext';

const CANCELLABLE = ['requested', 'pending_verification', 'awaiting_payment', 'confirmed', 'ready_for_pickup'];
const EXTENDABLE = ['confirmed', 'ready_for_pickup', 'active', 'awaiting_payment'];

export default function DashboardReservationDetail() {
  const { reference } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancelOpen, setCancelOpen] = useState(false);
  const [extendOpen, setExtendOpen] = useState(false);
  const [newReturn, setNewReturn] = useState('');
  const [busy, setBusy] = useState(false);
  const [downloading, setDownloading] = useState(false);

  useDocumentTitle(data ? `${data.reservation.reference}` : 'Reservation');

  const load = () => {
    setLoading(true);
    api.get(`/rentals/${reference}`)
      .then((res) => { setData(res.data.data); setError(''); })
      .catch((err) => setError(apiError(err, 'We could not load that reservation.')))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [reference]);

  const reservation = data?.reservation;
  const payments = data?.payments || [];
  const pricing = reservation?.pricing || {};
  const driver = useMemo(() => {
    const raw = reservation?.driver;
    if (!raw) return null;
    if (typeof raw === 'string') { try { return JSON.parse(raw); } catch { return null; } }
    return raw;
  }, [reservation]);

  const pendingPayment = payments.find((p) => ['pending', 'requires_action'].includes(p.status));

  const cancel = async () => {
    setBusy(true);
    try {
      await api.post(`/rentals/${reservation.id}/cancel`, { reason: 'Cancelled by customer' });
      toast.success('Reservation cancelled');
      setCancelOpen(false);
      load();
    } catch (err) {
      toast.error(apiError(err, 'We could not cancel this reservation. Contact support.'));
    } finally {
      setBusy(false);
    }
  };

  const openExtend = () => {
    const base = reservation?.return_at ? new Date(reservation.return_at) : new Date();
    base.setDate(base.getDate() + 1);
    setNewReturn(toInputDateTime(base));
    setExtendOpen(true);
  };

  const extend = async () => {
    if (!newReturn) return;
    setBusy(true);
    try {
      const res = await api.post(`/rentals/${reservation.id}/extend`, { returnAt: new Date(newReturn).toISOString() });
      const result = res.data.data;
      toast.success(`Reservation extended by ${result.difference > 0 ? money2(result.difference) : 'no extra charge'}`);
      setExtendOpen(false);
      if (result.checkoutUrl) {
        window.location.href = result.checkoutUrl;
        return;
      }
      if (result.checkoutUrl) return window.location.assign(result.checkoutUrl);
      if (result.payment?.reference) {
        navigate(`/payment/${result.payment.reference}`);
        return;
      }
      load();
    } catch (err) {
      toast.error(apiError(err, 'We could not extend this reservation.'));
    } finally {
      setBusy(false);
    }
  };

  const download = async (url, filename) => {
    setDownloading(true);
    try {
      const res = await api.get(url, { responseType: 'blob' });
      const href = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = href;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(href);
    } catch (err) {
      toast.error(apiError(err, 'That document is not available yet.'));
    } finally {
      setDownloading(false);
    }
  };

  if (loading) return <PageLoader label="Loading your reservation…" />;
  if (error) {
    return (
      <EmptyState
        title="Reservation unavailable"
        text={error}
        action={<Button component={Link} to="/dashboard/reservations" variant="contained">Back to reservations</Button>}
      />
    );
  }
  if (!reservation) return null;

  return (
    <DashPage
      eyebrow={reservation.reference}
      title={vehicleName(reservation)}
      text={`${dateShort(reservation.pickup_at)} → ${dateShort(reservation.return_at)} · ${reservation.days} ${reservation.days === 1 ? 'day' : 'days'}`}
      action={(
        <Stack direction="row" spacing={1} flexWrap="wrap">
          <Button component={Link} to="/dashboard/reservations" startIcon={<ArrowBackIcon />} size="small">All reservations</Button>
          <StatusChip status={reservation.status} />
        </Stack>
      )}
    >
      {pendingPayment && (
        <Alert
          severity="warning"
          sx={{ mb: 2.6, bgcolor: 'rgba(224,164,88,0.08)' }}
          action={<Button size="small" component={Link} to={`/payment/${pendingPayment.reference}`}>Complete payment</Button>}
        >
          A payment of {money2(pendingPayment.amount)} is still pending. Complete it to lock in your reservation.
        </Alert>
      )}

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1.45fr 1fr' }, gap: { xs: 2.4, md: 3 }, alignItems: 'start' }}>
        <Stack spacing={2.4}>
          <Box sx={{ borderRadius: '14px', overflow: 'hidden', border: '1px solid rgba(200,162,74,0.14)', bgcolor: '#0e0e0e' }}>
            <SmartImage src={reservation.main_image} alt={vehicleName(reservation)} ratio="16/8" seed={3} />
            <Box sx={{ p: 2.6 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={2} flexWrap="wrap">
                <Box>
                  <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 29 }}>{vehicleName(reservation)}</Typography>
                  <Typography sx={{ fontSize: 12, color: 'text.secondary', mt: 0.4, textTransform: 'uppercase', letterSpacing: '0.14em' }}>
                    {reservation.delivery_type === 'delivery' ? 'Delivered to you' : 'Branch pickup'}
                  </Typography>
                </Box>
                {reservation.vehicle_slug && (
                  <Button component={Link} to={`/vehicles/${reservation.vehicle_slug}`} size="small" variant="outlined">View vehicle</Button>
                )}
              </Stack>

              <Divider sx={{ my: 2.2, borderColor: 'rgba(200,162,74,0.12)' }} />

              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
                {[
                  ['Pickup', `${dateTime(reservation.pickup_at)}`],
                  ['Return', `${dateTime(reservation.return_at)}`],
                  ['Pickup location', reservation.pickup_branch_name || '—'],
                  ['Return location', reservation.return_branch_name || reservation.pickup_branch_name || '—'],
                ].map(([label, value]) => (
                  <Box key={label}>
                    <Typography sx={{ fontSize: 10, letterSpacing: '0.18em', textTransform: 'uppercase', color: 'text.secondary' }}>{label}</Typography>
                    <Typography sx={{ fontSize: 13.5, mt: 0.4, lineHeight: 1.6 }}>{value}</Typography>
                  </Box>
                ))}
              </Box>

              {reservation.delivery_address && (
                <Box sx={{ mt: 2 }}>
                  <Typography sx={{ fontSize: 10, letterSpacing: '0.18em', textTransform: 'uppercase', color: 'text.secondary' }}>Delivery address</Typography>
                  <Typography sx={{ fontSize: 13, mt: 0.4 }}>
                    {typeof reservation.delivery_address === 'string'
                      ? [reservation.delivery_address.line1, reservation.delivery_address.city, reservation.delivery_address.state, reservation.delivery_address.zip].filter(Boolean).join(', ')
                      : [reservation.delivery_address.line1, reservation.delivery_address.city, reservation.delivery_address.state, reservation.delivery_address.zip].filter(Boolean).join(', ')}
                  </Typography>
                </Box>
              )}
            </Box>
          </Box>

          <Box sx={{ p: 2.6, borderRadius: '14px', border: '1px solid rgba(200,162,74,0.14)', bgcolor: '#0e0e0e' }}>
            <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 24, mb: 1.6 }}>Driver details</Typography>
            {driver ? (
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
                {[
                  ['Name', driver.fullName],
                  ['Email', driver.email],
                  ['Phone', driver.phone],
                  ['Licence', driver.licenseNumber],
                  ['Region', driver.licenseRegion],
                  ['Expires', driver.licenseExpiresAt ? dateShort(driver.licenseExpiresAt) : '—'],
                ].filter(([, v]) => v).map(([label, value]) => (
                  <Box key={label}>
                    <Typography sx={{ fontSize: 10, letterSpacing: '0.18em', textTransform: 'uppercase', color: 'text.secondary' }}>{label}</Typography>
                    <Typography sx={{ fontSize: 13, mt: 0.35 }}>{value}</Typography>
                  </Box>
                ))}
              </Box>
            ) : (
              <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>Driver details were captured at booking.</Typography>
            )}
            {driver?.additionalDrivers?.length > 0 && (
              <Box sx={{ mt: 2 }}>
                <Typography sx={{ fontSize: 10, letterSpacing: '0.18em', textTransform: 'uppercase', color: 'text.secondary' }}>Additional drivers</Typography>
                {driver.additionalDrivers.map((d) => (
                  <Typography key={d.fullName} sx={{ fontSize: 13, mt: 0.4 }}>{d.fullName}{d.licenseNumber ? ` · ${d.licenseNumber}` : ''}</Typography>
                ))}
              </Box>
            )}
          </Box>

          <Box sx={{ p: 2.6, borderRadius: '14px', border: '1px solid rgba(200,162,74,0.14)', bgcolor: '#0e0e0e' }}>
            <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 24, mb: 1.4 }}>Payments</Typography>
            <DataTable
              dense
              minWidth={560}
              rows={payments}
              emptyTitle="No payments recorded"
              emptyText="A payment will appear here as soon as one is created."
              columns={[
                { key: 'reference', label: 'Reference', render: (r) => <Typography sx={{ fontSize: 12.5 }}>{r.reference}</Typography> },
                { key: 'provider', label: 'Provider', render: (r) => titleize(r.provider) },
                { key: 'amount', label: 'Amount', render: (r) => money2(r.amount) },
                { key: 'status', label: 'Status', render: (r) => <StatusChip status={r.status} /> },
                { key: 'created_at', label: 'Date', render: (r) => dateShort(r.created_at) },
                {
                  key: 'actions',
                  label: '',
                  align: 'right',
                  render: (r) => r.status === 'paid' ? (
                    <Button
                      size="small"
                      startIcon={<ReceiptLongIcon sx={{ fontSize: 15 }} />}
                      onClick={() => download(`/payments/receipt/${r.reference}.pdf`, `${r.reference}.pdf`)}
                      disabled={downloading}
                    >
                      Receipt
                    </Button>
                  ) : null,
                },
              ]}
            />
          </Box>
        </Stack>

        <Stack spacing={2.4}>
          <Box sx={{ p: 2.6, borderRadius: '14px', border: '1px solid rgba(200,162,74,0.2)', bgcolor: '#0c0c0c' }}>
            <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 24, mb: 1.4 }}>Price breakdown</Typography>
            <PriceRow label={`Rental${pricing.days ? ` · ${pricing.days} days` : ''}`} value={money2(pricing.base ?? reservation.subtotal)} />
            {Number(pricing.extrasTotal) > 0 && <PriceRow label="Extras" value={money2(pricing.extrasTotal)} />}
            {Number(pricing.insuranceTotal) > 0 && <PriceRow label={`Protection${pricing.insurance?.name ? ` · ${pricing.insurance.name}` : ''}`} value={money2(pricing.insuranceTotal)} />}
            {Number(pricing.deliveryFee) > 0 && <PriceRow label="Delivery" value={money2(pricing.deliveryFee)} />}
            {Number(pricing.discount) > 0 && <PriceRow label={`Discount${pricing.coupon ? ` · ${pricing.coupon}` : ''}`} value={`−${money2(pricing.discount)}`} />}
            <PriceRow label="Tax" value={money2(pricing.tax ?? reservation.tax)} />
            <Divider sx={{ my: 1.2, borderColor: 'rgba(200,162,74,0.14)' }} />
            <PriceRow label="Total" value={money2(reservation.total)} strong accent />
            <PriceRow label="Paid" value={money2(reservation.amount_paid)} />
            <PriceRow label="Balance due" value={money2(reservation.balance_due)} />
            <Divider sx={{ my: 1.2, borderColor: 'rgba(200,162,74,0.14)' }} />
            <PriceRow label="Refundable deposit" value={money2(reservation.deposit)} />
          </Box>

          <Box sx={{ p: 2.6, borderRadius: '14px', border: '1px solid rgba(200,162,74,0.14)', bgcolor: '#0e0e0e' }}>
            <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 22, mb: 1.2 }}>Documents</Typography>
            <Stack spacing={1.2}>
              <Button
                fullWidth variant="outlined" size="small" startIcon={<DownloadIcon />}
                onClick={() => download(`/rentals/${reservation.id}/contract.pdf`, `${reservation.reference}.pdf`)}
                disabled={downloading}
              >
                Rental agreement (PDF)
              </Button>
              {pendingPayment && (
                <Button fullWidth variant="contained" size="small" component={Link} to={`/payment/${pendingPayment.reference}`}>
                  Pay {money2(pendingPayment.amount)}
                </Button>
              )}
            </Stack>
          </Box>

          <Box sx={{ p: 2.6, borderRadius: '14px', border: '1px solid rgba(200,162,74,0.14)', bgcolor: '#0e0e0e' }}>
            <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 22, mb: 1.2 }}>Manage booking</Typography>
            <Stack spacing={1.2}>
              {EXTENDABLE.includes(reservation.status) && (
                <Button fullWidth variant="outlined" size="small" startIcon={<EventRepeatIcon />} onClick={openExtend}>
                  Extend return date
                </Button>
              )}
              {CANCELLABLE.includes(reservation.status) && (
                <Button fullWidth variant="text" color="error" size="small" startIcon={<CancelOutlinedIcon />} onClick={() => setCancelOpen(true)}>
                  Cancel reservation
                </Button>
              )}
              <Alert icon={<LockIcon />} severity="info" sx={{ bgcolor: 'rgba(200,162,74,0.05)', fontSize: 11.5, mt: 0.6 }}>
                Changes are subject to fleet availability. Cancellation windows and fees follow the rental terms.
              </Alert>
            </Stack>
          </Box>
        </Stack>
      </Box>

      <ConfirmDialog
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        onConfirm={cancel}
        title="Cancel this reservation?"
        text="Any eligible refund will be returned to the original payment method. This cannot be undone."
        confirmLabel="Cancel reservation"
        cancelLabel="Keep it"
        destructive
        loading={busy}
      />

      <Dialog open={extendOpen} onClose={busy ? undefined : () => setExtendOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 26 }}>Extend your rental</DialogTitle>
        <DialogContent>
          <Typography sx={{ fontSize: 13, color: 'text.secondary', mb: 2 }}>
            Current return: {dateTime(reservation.return_at)}. Choose a later date and we will confirm availability and any additional charge.
          </Typography>
          <TextField
            fullWidth type="datetime-local" label="New return" value={newReturn}
            onChange={(e) => setNewReturn(e.target.value)} InputLabelProps={{ shrink: true }}
          />
        </DialogContent>
        <DialogActions sx={{ p: 2.4 }}>
          <Button onClick={() => setExtendOpen(false)} disabled={busy}>Cancel</Button>
          <Button variant="contained" onClick={extend} disabled={busy || !newReturn}>
            {busy ? <CircularProgress size={18} sx={{ color: '#080808' }} /> : 'Confirm extension'}
          </Button>
        </DialogActions>
      </Dialog>

      <Box sx={{ mt: 3 }}>
        <Button component={Link} to="/dashboard/reservations" startIcon={<ArrowBackIcon />} size="small" sx={{ fontSize: 12 }}>
          Back to all reservations
        </Button>
      </Box>
    </DashPage>
  );
}
