import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert, Box, Button, CircularProgress, Divider, Stack, Typography,
} from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ScheduleIcon from '@mui/icons-material/Schedule';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Section } from '../components/ui/Section';
import { useDocumentTitle } from '../components/ui/Common';
import { publicApi, apiError, api } from '../lib/api';
import { money2, titleize } from '../lib/format';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const STEPS = {
  rental: { title: 'Your reservation', to: '/dashboard/reservations' },
  shop_order: { title: 'Your order', to: '/dashboard/orders' },
  sales_order: { title: 'Your vehicle order', to: '/dashboard/sales-orders' },
};

export default function PaymentResult() {
  useDocumentTitle('Payment status');
  const { reference: route } = useParams();
  const [params] = useSearchParams();
  const reference = ['success', 'cancelled'].includes(route) ? params.get('ref') : route;
  const { user } = useAuth();
  const toast = useToast();
  const [payment, setPayment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [syncing, setSyncing] = useState(false);
  const pollRef = useRef(null);

  const load = useCallback(async () => {
    try {
      const res = await publicApi.paymentStatus(reference);
      setPayment(res.data.data);
    } catch (err) {
      setError(apiError(err, 'We could not find that payment reference.'));
    } finally {
      setLoading(false);
    }
  }, [reference]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (!payment || !['pending', 'requires_action', 'processing'].includes(payment.status)) return undefined;
    pollRef.current = setInterval(load, 5000);
    return () => clearInterval(pollRef.current);
  }, [payment, load]);

  const sync = async () => {
    setSyncing(true);
    try {
      const res = await publicApi.syncPayment(reference);
      toast.success(`Payment status: ${titleize(res.data.data.status)}`);
      await load();
    } catch (err) {
      toast.error(apiError(err, 'We could not refresh the payment status.'));
    } finally {
      setSyncing(false);
    }
  };

  const downloadReceipt = async () => {
    try {
      const res = await api.get(`/payments/receipt/${reference}.pdf`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${reference}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(apiError(err, 'Receipts are available once a payment is marked paid.'));
    }
  };

  const target = STEPS[payment?.purpose] || { title: 'Dashboard', to: '/dashboard' };
  const paid = payment?.status === 'paid';
  const failed = ['failed', 'cancelled', 'refunded'].includes(payment?.status);

  return (
    <Section sx={{ pt: { xs: 8, md: 12 }, pb: { xs: 8, md: 12 }, minHeight: '70vh' }}>
      <Box sx={{ maxWidth: 660, mx: 'auto' }}>
        {loading ? (
          <Box sx={{ textAlign: 'center', py: 8 }}>
            <CircularProgress size={34} sx={{ color: 'gold', mb: 2 }} />
            <Typography sx={{ color: 'text.secondary', fontSize: 12.5, letterSpacing: '0.16em', textTransform: 'uppercase' }}>
              Retrieving payment…
            </Typography>
          </Box>
        ) : error ? (
          <Box>
            <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>
            <Button component={Link} to="/" variant="contained">Return home</Button>
          </Box>
        ) : (
          <Box sx={{ p: { xs: 3, md: 5 }, borderRadius: '18px', border: '1px solid rgba(200,162,74,0.2)', bgcolor: '#0e0e0e', textAlign: 'center' }}>
            <Box sx={{ color: paid ? 'success.main' : failed ? 'error.main' : 'gold', mb: 2 }}>
              {paid ? <CheckCircleIcon sx={{ fontSize: 54 }} /> : failed ? <ErrorOutlineIcon sx={{ fontSize: 54 }} /> : <ScheduleIcon sx={{ fontSize: 54 }} />}
            </Box>
            <Typography className="eyebrow" sx={{ mb: 1 }}>{paid ? 'Payment confirmed' : failed ? 'Payment issue' : 'Waiting for confirmation'}</Typography>
            <Typography variant="h1" sx={{ fontSize: { xs: 34, md: 46 }, lineHeight: 1.05 }}>
              {paid ? 'Thank you' : failed ? 'Something went wrong' : 'Almost there'}
            </Typography>
            <Typography sx={{ color: 'text.secondary', mt: 1.6, fontSize: 14.5, lineHeight: 1.8 }}>
              {paid
                ? payment.mode === 'test' ? 'Your test checkout is complete. No money was charged.' : 'Payment details are available in your dashboard.'
                : failed
                  ? 'This payment did not complete. No funds were captured — you can try again from your dashboard.'
                  : 'Confirmation is still in progress. This page refreshes automatically every few seconds.'}
            </Typography>

            <Box sx={{ mt: 4, textAlign: 'left', p: 2.6, borderRadius: '12px', border: '1px solid rgba(200,162,74,0.14)', bgcolor: '#0a0a0a' }}>
              {[
                ['Reference', payment.reference],
                ['Purpose', titleize(payment.purpose || 'payment')],
                ['Provider', titleize(payment.provider || '—')],
                ['Amount', money2(payment.amount)],
                ['Status', titleize(payment.status)],
                ['Mode', payment.mode === 'test' ? 'Test · no charge' : payment.provider === 'mock' ? 'Simulated · no charge' : 'Live'],
              ].map(([label, value], i) => (
                <Box key={label}>
                  {i > 0 && <Divider sx={{ borderColor: 'rgba(200,162,74,0.08)' }} />}
                  <Stack direction="row" justifyContent="space-between" sx={{ py: 1.1 }}>
                    <Typography sx={{ fontSize: 12.5, color: 'text.secondary' }}>{label}</Typography>
                    <Typography sx={{ fontSize: 13, fontWeight: 600 }}>{value}</Typography>
                  </Stack>
                </Box>
              ))}
            </Box>

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.4} justifyContent="center" sx={{ mt: 4 }}>
              {!paid && !failed && (
                <Button variant="contained" onClick={sync} disabled={syncing}>
                  {syncing ? <CircularProgress size={18} sx={{ color: '#080808' }} /> : 'Check status now'}
                </Button>
              )}
              {paid && user && (
                <>
                  <Button variant="contained" onClick={downloadReceipt} startIcon={<ReceiptLongIcon />}>Download receipt</Button>
                  <Button component={Link} to={target.to} variant="outlined">{target.title}</Button>
                </>
              )}
              {paid && !user && (
                <Button component={Link} to="/login" variant="contained">Sign in to view details</Button>
              )}
              {failed && (
                <Button component={Link} to={target.to} variant="contained">Try again from your dashboard</Button>
              )}
            </Stack>
            <Typography sx={{ fontSize: 11.5, color: 'text.secondary', mt: 2.4 }}>
              Keep this reference handy: <strong>{payment.reference}</strong>
            </Typography>
          </Box>
        )}
      </Box>
    </Section>
  );
}
