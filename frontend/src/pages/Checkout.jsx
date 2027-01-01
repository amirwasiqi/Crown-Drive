import { useEffect, useMemo, useState } from 'react';
import {
  Alert, Box, Button, Chip, CircularProgress, Divider, MenuItem, Radio, RadioGroup,
  FormControlLabel, Stack, TextField, Typography,
} from '@mui/material';
import LockIcon from '@mui/icons-material/Lock';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import StorefrontIcon from '@mui/icons-material/Storefront';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { Link, useNavigate } from 'react-router-dom';
import { Section } from '../components/ui/Section';
import { EmptyState, PageHeader, PriceRow, useDocumentTitle } from '../components/ui/Common';
import SmartImage from '../components/ui/SmartImage';
import { publicApi, api, apiError } from '../lib/api';
import { money2 } from '../lib/format';
import { useCart } from '../context/CartContext';
import { useSettings } from '../context/SettingsContext';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';

const PROVIDERS = [
  ['stripe', 'Credit or debit card', 'Stripe'],
  ['paypal', 'PayPal balance or card', 'PayPal'],
];

export default function Checkout() {
  useDocumentTitle('Checkout');
  const navigate = useNavigate();
  const toast = useToast();
  const { user } = useAuth();
  const { items, subtotal, count, refresh, loading: cartLoading } = useCart();
  const { settings } = useSettings();
  const shop = settings.shop || {};
  const threshold = Number(shop.freeShippingThreshold ?? 150);
  const standardShipping = Number(shop.standardShipping ?? 12);
  const taxRate = Number(shop.taxRate ?? 0.0825);

  const [deliveryType, setDeliveryType] = useState('shipping');
  const [address, setAddress] = useState({ line1: '', line2: '', city: '', state: '', zip: '', country: 'United States' });
  const [branches, setBranches] = useState([]);
  const [branchId, setBranchId] = useState('');
  const [couponCode, setCouponCode] = useState('');
  const [notes, setNotes] = useState('');
  const [provider, setProvider] = useState('auto');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    publicApi.branches().then((r) => {
      const list = r.data.data || [];
      setBranches(list);
      const active = list.find((b) => b.status === 'active');
      if (active) setBranchId(active.id);
    }).catch(() => {});
  }, []);

  const shipping = deliveryType === 'pickup' || subtotal >= threshold ? 0 : standardShipping;
  const tax = Math.round(subtotal * taxRate * 100) / 100;
  const estimate = subtotal + shipping + tax;

  const addressReady = address.line1.trim().length >= 3 && address.city.trim().length >= 2 && address.state.trim().length >= 2 && address.zip.trim().length >= 3;
  const canSubmit = settings.paymentProviders?.length && items.length > 0 && !submitting && (deliveryType === 'pickup' ? Boolean(branchId) : addressReady);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (!canSubmit) {
      setError(deliveryType === 'pickup' ? 'Choose a pickup branch.' : 'Complete the shipping address.');
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        deliveryType,
        provider,
        notes: notes.trim() || undefined,
        couponCode: couponCode.trim() || undefined,
      };
      if (deliveryType === 'shipping') payload.shippingAddress = { ...address, line1: address.line1.trim(), city: address.city.trim(), state: address.state.trim(), zip: address.zip.trim() };
      else payload.branchId = branchId;
      const res = await api.post('/orders', payload);
      const data = res.data.data;
      await refresh();
      toast.success(`Order ${data.order.reference} created`);
      if (data.checkoutUrl) window.location.assign(data.checkoutUrl);
      else navigate(`/payment/${data.payment.reference}`);
    } catch (err) {
      setError(apiError(err, 'We could not place your order. Please review your details.'));
    } finally {
      setSubmitting(false);
    }
  };

  const orderSummary = useMemo(() => (
    <Box sx={{ border: '1px solid rgba(200,162,74,0.16)', borderRadius: '14px', p: { xs: 2.4, md: 3 }, bgcolor: '#101010', position: { lg: 'sticky' }, top: 100 }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
        <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 27 }}>Your order</Typography>
        <Chip size="small" label={`${count} items`} variant="outlined" />
      </Stack>
      <Stack spacing={1.4} sx={{ maxHeight: 300, overflowY: 'auto', pr: 0.5, mb: 2 }}>
        {items.map((item) => (
          <Stack key={item.id} direction="row" spacing={1.4} alignItems="center">
            <SmartImage src={item.image} alt={item.name} ratio="1/1" seed={item.name.length} sx={{ width: 54, flexShrink: 0, borderRadius: 1 }} />
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography sx={{ fontSize: 12.5, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.name}</Typography>
              <Typography sx={{ fontSize: 11, color: 'text.secondary' }}>Qty {item.qty} × {money2(item.unit_price)}</Typography>
            </Box>
            <Typography sx={{ fontSize: 13, fontWeight: 600 }}>{money2(item.line_total)}</Typography>
          </Stack>
        ))}
      </Stack>
      <Divider sx={{ borderColor: 'rgba(200,162,74,0.12)', mb: 1.2 }} />
      <PriceRow label="Subtotal" value={money2(subtotal)} />
      <PriceRow label="Shipping" value={shipping === 0 ? 'Complimentary' : money2(shipping)} />
      <PriceRow label="Tax" value={money2(tax)} />
      {couponCode.trim() && <Typography sx={{ fontSize: 11, color: 'text.secondary', mt: 0.6 }}>Coupon “{couponCode.trim()}” is validated when the order is placed.</Typography>}
      <Divider sx={{ borderColor: 'rgba(200,162,74,0.12)', my: 1.4 }} />
      <PriceRow label="Estimated total" value={money2(estimate)} strong accent />
      <Stack direction="row" spacing={0.8} alignItems="center" justifyContent="center" sx={{ mt: 2, color: 'text.secondary' }}>
        <LockIcon sx={{ fontSize: 14 }} />
        <Typography sx={{ fontSize: 11.5 }}>Payment details are handled by the payment provider</Typography>
      </Stack>
    </Box>
  ), [items, count, subtotal, shipping, tax, estimate, couponCode]);

  if (!cartLoading && items.length === 0) {
    return (
      <Section>
        <EmptyState
          title="Your cart is empty"
          text="Add something from the shop before heading to checkout."
          action={<Button component={Link} to="/products" variant="contained">Browse the shop</Button>}
        />
      </Section>
    );
  }

  return (
    <Section>
      <PageHeader
        eyebrow="Checkout"
        title="Complete your order"
        text={`Signed in as ${user?.email || 'guest'}. All prices in USD.`}
        action={<Button component={Link} to="/cart" startIcon={<ArrowBackIcon />} variant="text">Back to cart</Button>}
      />

      <Box component="form" onSubmit={submit} sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1fr 400px' }, gap: 4, alignItems: 'start' }}>
        <Stack spacing={3}>
          {error && <Alert severity="error" onClose={() => setError('')}>{error}</Alert>}

          <Box sx={{ border: '1px solid rgba(200,162,74,0.14)', borderRadius: '14px', p: { xs: 2.4, md: 3 }, bgcolor: '#0e0e0e' }}>
            <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 25, mb: 2 }}>01 · Delivery</Typography>
            <RadioGroup row value={deliveryType} onChange={(e) => setDeliveryType(e.target.value)} sx={{ gap: 1.4, mb: 2.4 }}>
              <FormControlLabel value="shipping" control={<Radio size="small" />} label={<Stack direction="row" spacing={1} alignItems="center"><LocalShippingIcon sx={{ fontSize: 18, color: 'gold' }} /><Typography sx={{ fontSize: 13.5 }}>Ship to my address</Typography></Stack>} />
              <FormControlLabel value="pickup" control={<Radio size="small" />} label={<Stack direction="row" spacing={1} alignItems="center"><StorefrontIcon sx={{ fontSize: 18, color: 'gold' }} /><Typography sx={{ fontSize: 13.5 }}>Collect at a branch</Typography></Stack>} />
            </RadioGroup>

            {deliveryType === 'shipping' ? (
              <Stack spacing={2}>
                <TextField label="Address line 1" value={address.line1} onChange={(e) => setAddress({ ...address, line1: e.target.value })} required />
                <TextField label="Address line 2 (optional)" value={address.line2} onChange={(e) => setAddress({ ...address, line2: e.target.value })} />
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                  <TextField label="City" value={address.city} onChange={(e) => setAddress({ ...address, city: e.target.value })} required sx={{ flex: 1 }} />
                  <TextField label="State" value={address.state} onChange={(e) => setAddress({ ...address, state: e.target.value })} required sx={{ width: { sm: 140 } }} />
                  <TextField label="ZIP code" value={address.zip} onChange={(e) => setAddress({ ...address, zip: e.target.value })} required sx={{ width: { sm: 140 } }} />
                </Stack>
                <TextField label="Country" value={address.country} onChange={(e) => setAddress({ ...address, country: e.target.value })} />
              </Stack>
            ) : (
              <TextField select fullWidth label="Pickup branch" value={branchId} onChange={(e) => setBranchId(e.target.value)} required>
                {branches.filter((b) => b.status === 'active').map((b) => (
                  <MenuItem key={b.id} value={b.id}>{b.name} — {b.city}, {b.state}</MenuItem>
                ))}
              </TextField>
            )}
          </Box>

          <Box sx={{ border: '1px solid rgba(200,162,74,0.14)', borderRadius: '14px', p: { xs: 2.4, md: 3 }, bgcolor: '#0e0e0e' }}>
            <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 25, mb: 2 }}>02 · Payment</Typography>
            <RadioGroup value={provider === 'auto' ? settings.paymentProviders?.[0] || '' : provider} onChange={(e) => setProvider(e.target.value)}>
              {PROVIDERS.filter(([value]) => settings.paymentProviders?.includes(value)).map(([value, label, hint]) => (
                <FormControlLabel key={value} value={value} control={<Radio size="small" />} sx={{ mb: 0.8, alignItems: 'flex-start', '& .MuiRadio-root': { pt: 0.4 } }} label={(
                  <Box>
                    <Typography sx={{ fontSize: 13.5 }}>{label}</Typography>
                    <Typography sx={{ fontSize: 11.5, color: 'text.secondary' }}>{hint}</Typography>
                  </Box>
                )} />
              ))}
            </RadioGroup>
            {!settings.paymentProviders?.length && (
              <Alert severity="info">Online payment is unavailable. <Link to="/contact" state={{
                subject: 'Shop order',
                message: 'I’d like to order ' + items.map(item => item.qty + ' × ' + item.name).join(', ') + '. Please confirm pricing and availability.',
              }}>Contact us about your order</Link>.</Alert>
            )}
          </Box>

          <Box sx={{ border: '1px solid rgba(200,162,74,0.14)', borderRadius: '14px', p: { xs: 2.4, md: 3 }, bgcolor: '#0e0e0e' }}>
            <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 25, mb: 2 }}>03 · Final details</Typography>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField label="Coupon code" value={couponCode} onChange={(e) => setCouponCode(e.target.value.toUpperCase())} placeholder="WELCOME10" sx={{ flex: 1 }} />
            </Stack>
            <TextField label="Order notes (optional)" value={notes} onChange={(e) => setNotes(e.target.value)} multiline minRows={2} sx={{ mt: 2 }} />
            <Typography sx={{ fontSize: 11.5, color: 'text.secondary', mt: 2, lineHeight: 1.7 }}>
              By placing this order you accept our <Link to="/terms" style={{ color: '#C8A24A' }}>terms of sale</Link> and <Link to="/privacy" style={{ color: '#C8A24A' }}>privacy policy</Link>.
            </Typography>
          </Box>

          <Button type="submit" variant="contained" size="large" disabled={!canSubmit} sx={{ alignSelf: 'flex-start', minWidth: 240 }}>
            {submitting ? <CircularProgress size={20} sx={{ color: '#080808' }} /> : (
              settings.paymentsMode === 'test' ? 'Place test order' : `Pay ${money2(estimate)}`
            )}
          </Button>
        </Stack>

        {orderSummary}
      </Box>
    </Section>
  );
}
