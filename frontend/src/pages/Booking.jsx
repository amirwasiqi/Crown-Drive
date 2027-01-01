import { useEffect, useMemo, useState } from 'react';
import {
  Alert, Box, Button, Checkbox, CircularProgress, Divider, FormControlLabel, MenuItem, Radio,
  RadioGroup, Stack, Step, StepLabel, Stepper, TextField, Typography, Chip,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import LockIcon from '@mui/icons-material/Lock';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import PageHero from '../components/layout/PageHero';
import { Section } from '../components/ui/Section';
import SmartImage from '../components/ui/SmartImage';
import { PageLoader, PriceRow, useDocumentTitle } from '../components/ui/Common';
import { publicApi, api, apiError } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import { useToast } from '../context/ToastContext';
import { imageFor, money, money2, vehicleName, dateShort } from '../lib/format';

function isoDaysFromNow(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function toIso(dateStr, hour = 10) {
  const d = new Date(`${dateStr}T${String(hour).padStart(2, '0')}:00:00`);
  return d.toISOString();
}

export default function Booking() {
  const { slug } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { settings } = useSettings();
  const toast = useToast();

  const [vehicle, setVehicle] = useState(null);
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [step, setStep] = useState(0);
  const [result, setResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const saved = useMemo(() => {
    try { return JSON.parse(localStorage.getItem('autolux_dates') || 'null'); } catch { return null; }
  }, []);

  const [form, setForm] = useState({
    pickup: params.get('pickup') || saved?.pickup || isoDaysFromNow(3),
    return: params.get('return') || saved?.return || isoDaysFromNow(7),
    pickupBranchId: params.get('branch') || saved?.branch || '',
    returnBranchId: '',
    deliveryType: 'branch',
    deliveryAddress: { line1: '', city: '', state: '', zip: '' },
    insuranceKey: 'standard',
    extras: [],
    couponCode: '',
    notes: '',
    acceptedTerms: false,
    driver: {
      fullName: '', email: '', phone: '', dateOfBirth: '', address: '',
      licenseNumber: '', licenseRegion: '', licenseExpiresAt: '',
    },
  });

  useDocumentTitle(vehicle ? `Book the ${vehicleName(vehicle)}` : 'Booking');

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const [v, b] = await Promise.all([publicApi.vehicle(slug), publicApi.branches()]);
        if (!alive) return;
        const data = v.data.data;
        setVehicle(data.vehicle);
        setBranches(b.data.data || []);
        setForm((f) => ({
          ...f,
          pickupBranchId: f.pickupBranchId || data.vehicle.branch_id || '',
          returnBranchId: f.returnBranchId || data.vehicle.branch_id || '',
          driver: {
            ...f.driver,
            fullName: f.driver.fullName || user?.full_name || '',
            email: f.driver.email || user?.email || '',
            phone: f.driver.phone || user?.phone || '',
          },
        }));
      } catch {
        if (alive) setVehicle(null);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, [slug, user]);

  const days = useMemo(() => {
    const a = new Date(form.pickup); const b = new Date(form.return);
    return Math.max(1, Math.ceil((b - a) / 86400000));
  }, [form.pickup, form.return]);

  const insuranceList = settings.rental?.insuranceOptions || [];
  const extrasList = settings.rental?.extras || [];
  const selectedInsurance = insuranceList.find((i) => i.key === form.insuranceKey);
  const selectedExtras = extrasList.filter((e) => form.extras.includes(e.key));

  const estimate = useMemo(() => {
    const base = Number(vehicle?.rental_price_daily || 0) * days;
    const insuranceTotal = Number(selectedInsurance?.perDay || 0) * days;
    const extrasTotal = selectedExtras.reduce((s, e) => s + Number(e.perDay || 0) * days, 0);
    const taxRate = Number(settings.taxes?.rate || 0.0825);
    const tax = (base + insuranceTotal + extrasTotal) * taxRate;
    return { base, insuranceTotal, extrasTotal, tax, total: base + insuranceTotal + extrasTotal + tax };
  }, [vehicle, days, selectedInsurance, selectedExtras, settings.taxes]);

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const setDriver = (patch) => setForm((f) => ({ ...f, driver: { ...f.driver, ...patch } }));

  const validateStep0 = () => {
    if (!form.pickup || !form.return) { toast.error('Choose your pick-up and return dates'); return false; }
    if (new Date(form.return) <= new Date(form.pickup)) { toast.error('Return must be after pick-up'); return false; }
    if (!form.pickupBranchId) { toast.error('Choose a pick-up branch'); return false; }
    if (form.deliveryType === 'delivery' && (!form.deliveryAddress.line1 || !form.deliveryAddress.city || !form.deliveryAddress.state || !form.deliveryAddress.zip)) {
      toast.error('Complete the delivery address');
      return false;
    }
    return true;
  };

  const validateStep1 = () => {
    const d = form.driver;
    if (!d.fullName || !d.phone || !d.dateOfBirth) { toast.error('Complete your name, phone and date of birth'); return false; }
    if (!d.licenseNumber || !d.licenseRegion || !d.licenseExpiresAt) { toast.error('Complete your driving licence details'); return false; }
    return true;
  };

  const next = () => {
    if (step === 0 && !validateStep0()) return;
    if (step === 1 && !validateStep1()) return;
    setStep((s) => Math.min(2, s + 1));
    window.scrollTo({ top: 120, behavior: 'smooth' });
  };

  const submit = async () => {
    if (!form.acceptedTerms) { toast.error('Please accept the rental terms'); return; }
    setSubmitting(true);
    try {
      const payload = {
        vehicleId: vehicle.id,
        pickupAt: toIso(form.pickup),
        returnAt: toIso(form.return),
        pickupBranchId: form.pickupBranchId,
        returnBranchId: form.returnBranchId || form.pickupBranchId,
        deliveryType: form.deliveryType,
        insuranceKey: form.insuranceKey,
        extras: form.extras,
        couponCode: form.couponCode,
        provider: 'auto',
        notes: form.notes,
        acceptedTerms: true,
        driver: {
          ...form.driver,
          email: form.driver.email || undefined,
          address: form.driver.address || undefined,
        },
      };
      if (form.deliveryType === 'delivery') payload.deliveryAddress = form.deliveryAddress;
      const res = await api.post('/rentals', payload);
      if (res.data.data.checkoutUrl) return window.location.assign(res.data.data.checkoutUrl);
      setResult(res.data.data);
      setStep(3);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      toast.error(apiError(err, 'Could not complete your booking'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <PageLoader label="Preparing your booking…" />;
  if (!vehicle) {
    return (
      <Box className="container-lux" sx={{ py: 12, textAlign: 'center' }}>
        <Typography variant="h2">Vehicle not found</Typography>
        <Button component={Link} to="/rentals" variant="contained" sx={{ mt: 3 }}>Back to rentals</Button>
      </Box>
    );
  }

  if (result) {
    const r = result.reservation;
    return (
      <Section sx={{ pt: { xs: 8, md: 12 } }}>
        <Box sx={{ maxWidth: 720, mx: 'auto', textAlign: 'center' }}>
          <CheckCircleIcon sx={{ fontSize: 64, color: 'gold', mb: 2 }} />
          <Typography className="eyebrow" sx={{ mb: 1.5 }}>Reservation confirmed</Typography>
          <Typography variant="h1" sx={{ fontSize: { xs: 40, md: 56 } }}>You are going for a drive.</Typography>
          <Typography sx={{ color: 'text.secondary', mt: 2, fontSize: 15 }}>
            Reference <Box component="span" sx={{ color: 'gold', fontWeight: 700 }}>{r.reference}</Box>. A confirmation has been recorded
            in your account{result.payment?.status === 'paid' ? ' and your payment is complete' : '; payment may still be pending'}.
          </Typography>

          <Box sx={{ mt: 4, p: 3, borderRadius: '16px', border: '1px solid rgba(200,162,74,0.2)', background: '#101010', textAlign: 'left' }}>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2.4}>
              <SmartImage src={imageFor(vehicle)} alt={vehicleName(vehicle)} ratio="16/10" seed={2} sx={{ width: { sm: 220 }, borderRadius: 2 }} />
              <Box sx={{ flex: 1 }}>
                <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 26 }}>{vehicleName(vehicle)}</Typography>
                <Typography sx={{ fontSize: 13, color: 'text.secondary', mt: 0.6 }}>{dateShort(r.pickup_at)} → {dateShort(r.return_at)} · {r.days} days</Typography>
                <PriceRow label="Total" value={money2(r.total)} strong accent />
                <PriceRow label="Amount paid" value={money2(r.amount_paid)} />
                <Chip size="small" label={r.status.replace(/_/g, ' ')} sx={{ mt: 1, textTransform: 'capitalize' }} />
              </Box>
            </Stack>
          </Box>

          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} justifyContent="center" sx={{ mt: 4 }}>
            <Button component={Link} to={`/dashboard/reservations/${r.id}`} variant="contained">View reservation</Button>
            <Button component={Link} to="/rentals" variant="outlined">Continue exploring</Button>
          </Stack>
          <Typography sx={{ fontSize: 12, color: 'text.secondary', mt: 3 }}>
            Your contract PDF is available from the reservation page. Need help? Call +1 (800) 555-0199.
          </Typography>
        </Box>
      </Section>
    );
  }

  return (
    <Box>
      <PageHero
        eyebrow="Reserve your drive"
        title="Complete your"
        accent="booking"
        text={`${vehicleName(vehicle)} · ${dateShort(form.pickup)} → ${dateShort(form.return)} · ${days} day${days > 1 ? 's' : ''}`}
        image={imageFor(vehicle)}
        height={{ xs: 300, md: 340 }}
        crumbs={[{ label: 'Rentals', to: '/rentals' }, { label: vehicleName(vehicle), to: `/vehicles/${vehicle.slug}` }, { label: 'Book' }]}
      />

      <Section sx={{ pt: { xs: 5, md: 7 } }}>
        {!settings.paymentProviders?.length && (
          <Alert severity="info" sx={{ mb: 3 }}>Online booking is unavailable. You can review the price below or <Link to="/contact">ask our team about this rental</Link>.</Alert>
        )}
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1.6fr 1fr' }, gap: { xs: 4, md: 5 }, alignItems: 'start' }}>
          <Box>
            <Stepper activeStep={step} alternativeLabel sx={{ mb: 4, '& .MuiStepLabel-label': { fontSize: 12 }, '& .MuiStepIcon-root.Mui-active': { color: 'gold' }, '& .MuiStepIcon-root.Mui-completed': { color: 'gold' } }}>
              <Step><StepLabel>Dates & extras</StepLabel></Step>
              <Step><StepLabel>Driver details</StepLabel></Step>
              <Step><StepLabel>Review & pay</StepLabel></Step>
            </Stepper>

            {step === 0 && (
              <Stack spacing={3}>
                <Box sx={{ p: 2.6, border: '1px solid rgba(200,162,74,0.16)', borderRadius: '14px', background: '#101010' }}>
                  <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 26, mb: 2 }}>Dates & location</Typography>
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                    <TextField label="Pick-up date" type="date" fullWidth value={form.pickup} onChange={(e) => set({ pickup: e.target.value })} InputLabelProps={{ shrink: true }} />
                    <TextField label="Return date" type="date" fullWidth value={form.return} onChange={(e) => set({ return: e.target.value })} InputLabelProps={{ shrink: true }} />
                  </Stack>
                  <Stack direction="row" spacing={1} sx={{ mt: 1.2 }}>
                    <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>{days} rental day{days > 1 ? 's' : ''}</Typography>
                    <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>·</Typography>
                    <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>Pick-up 10:00, return 10:00</Typography>
                  </Stack>

                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mt: 2.6 }}>
                    <TextField select label="Pick-up branch" fullWidth value={form.pickupBranchId} onChange={(e) => set({ pickupBranchId: e.target.value })}>
                      {branches.map((b) => <MenuItem key={b.id} value={b.id}>{b.name} — {b.city}, {b.state}</MenuItem>)}
                    </TextField>
                    <TextField select label="Return branch" fullWidth value={form.returnBranchId || form.pickupBranchId} onChange={(e) => set({ returnBranchId: e.target.value })}>
                      {branches.map((b) => <MenuItem key={b.id} value={b.id}>{b.name} — {b.city}, {b.state}</MenuItem>)}
                    </TextField>
                  </Stack>

                  <RadioGroup row value={form.deliveryType} onChange={(e) => set({ deliveryType: e.target.value })} sx={{ mt: 2.2 }}>
                    <FormControlLabel value="branch" control={<Radio />} label="Collect at branch" />
                    <FormControlLabel value="delivery" control={<Radio />} label="Deliver to my address" />
                  </RadioGroup>

                  {form.deliveryType === 'delivery' && (
                    <Stack spacing={1.6} sx={{ mt: 1.4 }}>
                      <TextField label="Street address" fullWidth value={form.deliveryAddress.line1} onChange={(e) => set({ deliveryAddress: { ...form.deliveryAddress, line1: e.target.value } })} />
                      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.6}>
                        <TextField label="City" fullWidth value={form.deliveryAddress.city} onChange={(e) => set({ deliveryAddress: { ...form.deliveryAddress, city: e.target.value } })} />
                        <TextField label="State" fullWidth value={form.deliveryAddress.state} onChange={(e) => set({ deliveryAddress: { ...form.deliveryAddress, state: e.target.value } })} />
                        <TextField label="ZIP" fullWidth value={form.deliveryAddress.zip} onChange={(e) => set({ deliveryAddress: { ...form.deliveryAddress, zip: e.target.value } })} />
                      </Stack>
                      <Typography sx={{ fontSize: 11.5, color: 'text.secondary' }}>Delivery fee is set by your branch and added to the total.</Typography>
                    </Stack>
                  )}
                </Box>

                <Box sx={{ p: 2.6, border: '1px solid rgba(200,162,74,0.16)', borderRadius: '14px', background: '#101010' }}>
                  <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 26, mb: 0.6 }}>Protection</Typography>
                  <Typography sx={{ fontSize: 12.5, color: 'text.secondary', mb: 2 }}>Choose the level of cover for your journey.</Typography>
                  <RadioGroup value={form.insuranceKey} onChange={(e) => set({ insuranceKey: e.target.value })}>
                    {insuranceList.map((option) => (
                      <Box key={option.key} sx={{ border: '1px solid rgba(200,162,74,0.14)', borderRadius: 2, mb: 1.2, px: 2, py: 0.6, background: form.insuranceKey === option.key ? 'rgba(200,162,74,0.06)' : 'transparent' }}>
                        <FormControlLabel
                          value={option.key}
                          control={<Radio />}
                          sx={{ width: '100%', mr: 0, justifyContent: 'space-between' }}
                          labelPlacement="start"
                          label={
                            <Box sx={{ flex: 1, pr: 2 }}>
                              <Typography sx={{ fontSize: 14, fontWeight: 600 }}>{option.name}</Typography>
                              <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>{option.description}</Typography>
                            </Box>
                          }
                        />
                        <Typography component="span" sx={{ float: 'right', mt: -4, mr: 5, fontSize: 13, color: 'gold', fontWeight: 600 }}>
                          {Number(option.perDay) === 0 ? 'Included' : `${money(option.perDay)}/day`}
                        </Typography>
                      </Box>
                    ))}
                  </RadioGroup>
                </Box>

                <Box sx={{ p: 2.6, border: '1px solid rgba(200,162,74,0.16)', borderRadius: '14px', background: '#101010' }}>
                  <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 26, mb: 1.6 }}>Add to your journey</Typography>
                  <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1 }}>
                    {extrasList.map((extra) => (
                      <FormControlLabel
                        key={extra.key}
                        control={<Checkbox size="small" checked={form.extras.includes(extra.key)} onChange={(e) => set({ extras: e.target.checked ? [...form.extras, extra.key] : form.extras.filter((k) => k !== extra.key) })} />}
                        label={<Stack direction="row" spacing={1}><Typography sx={{ fontSize: 13.5 }}>{extra.name}</Typography><Typography sx={{ fontSize: 12, color: 'gold' }}>+{money(extra.perDay)}/day</Typography></Stack>}
                      />
                    ))}
                  </Box>
                  <TextField
                    label="Promo code (optional)" size="small" value={form.couponCode}
                    onChange={(e) => set({ couponCode: e.target.value.toUpperCase() })}
                    sx={{ mt: 1.6, maxWidth: 260 }}
                  />
                </Box>
              </Stack>
            )}

            {step === 1 && (
              <Box sx={{ p: 2.6, border: '1px solid rgba(200,162,74,0.16)', borderRadius: '14px', background: '#101010' }}>
                <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 26, mb: 0.6 }}>Driver details</Typography>
                <Typography sx={{ fontSize: 12.5, color: 'text.secondary', mb: 2.4 }}>The primary driver must be present at pick-up with a valid licence.</Typography>
                <Stack spacing={2}>
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                    <TextField label="Full name" fullWidth required value={form.driver.fullName} onChange={(e) => setDriver({ fullName: e.target.value })} />
                    <TextField label="Phone" fullWidth required value={form.driver.phone} onChange={(e) => setDriver({ phone: e.target.value })} />
                  </Stack>
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                    <TextField label="Email" type="email" fullWidth value={form.driver.email} onChange={(e) => setDriver({ email: e.target.value })} />
                    <TextField label="Date of birth" type="date" fullWidth required value={form.driver.dateOfBirth} onChange={(e) => setDriver({ dateOfBirth: e.target.value })} InputLabelProps={{ shrink: true }} />
                  </Stack>
                  <TextField label="Home address (optional)" fullWidth value={form.driver.address} onChange={(e) => setDriver({ address: e.target.value })} />
                  <Divider sx={{ borderColor: 'rgba(200,162,74,0.14)' }} />
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                    <TextField label="Licence number" fullWidth required value={form.driver.licenseNumber} onChange={(e) => setDriver({ licenseNumber: e.target.value })} />
                    <TextField label="Issuing region / state" fullWidth required value={form.driver.licenseRegion} onChange={(e) => setDriver({ licenseRegion: e.target.value })} />
                  </Stack>
                  <TextField label="Licence expiry" type="date" required value={form.driver.licenseExpiresAt} onChange={(e) => setDriver({ licenseExpiresAt: e.target.value })} InputLabelProps={{ shrink: true }} sx={{ maxWidth: { sm: 260 } }} />
                  <TextField label="Notes for the Crown Drive team (optional)" multiline minRows={2} value={form.notes} onChange={(e) => set({ notes: e.target.value })} />
                </Stack>
                <Alert severity="info" sx={{ mt: 2.4, bgcolor: 'rgba(200,162,74,0.06)' }}>
                  Your licence is verified against your booking. You can upload a copy later from your dashboard.
                </Alert>
              </Box>
            )}

            {step === 2 && (
              <Stack spacing={3}>
                <Box sx={{ p: 2.6, border: '1px solid rgba(200,162,74,0.16)', borderRadius: '14px', background: '#101010' }}>
                  <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 26, mb: 2 }}>Review your booking</Typography>
                  <Stack spacing={1.4}>
                    <PriceRow label="Vehicle" value={vehicleName(vehicle)} />
                    <PriceRow label="Pick-up" value={`${dateShort(form.pickup)} · ${branches.find((b) => b.id === form.pickupBranchId)?.name || ''}`} />
                    <PriceRow label="Return" value={`${dateShort(form.return)} · ${branches.find((b) => b.id === (form.returnBranchId || form.pickupBranchId))?.name || ''}`} />
                    <PriceRow label="Protection" value={selectedInsurance?.name || '—'} />
                    <PriceRow label="Extras" value={selectedExtras.length ? selectedExtras.map((e) => e.name).join(', ') : 'None'} />
                    <PriceRow label="Driver" value={form.driver.fullName} />
                  </Stack>
                </Box>

                <Box sx={{ p: 2.6, border: '1px solid rgba(200,162,74,0.16)', borderRadius: '14px', background: '#101010' }}>
                  <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 26, mb: 1.4 }}>Payment</Typography>
                  <Typography sx={{ fontSize: 12.5, color: 'text.secondary', mb: 2 }}>
                    {settings.paymentProviders?.length ? 'Continue to secure checkout to pay for your rental.' : (
                      <>Online payment is unavailable. <Link to="/contact">Contact us about this booking</Link>.</>
                    )}
                  </Typography>
                </Box>

                <Box sx={{ p: 2.6, border: '1px solid rgba(200,162,74,0.16)', borderRadius: '14px', background: '#101010' }}>
                  <FormControlLabel
                    control={<Checkbox checked={form.acceptedTerms} onChange={(e) => set({ acceptedTerms: e.target.checked })} />}
                    label={<Typography sx={{ fontSize: 13 }}>I have read and accept the <Link to="/terms" target="_blank" style={{ color: '#C8A24A' }}>rental terms</Link> and <Link to="/privacy" target="_blank" style={{ color: '#C8A24A' }}>privacy policy</Link>, and confirm I hold a valid driving licence.</Typography>}
                  />
                  <Alert severity="info" icon={<LockIcon />} sx={{ mt: 2, bgcolor: 'rgba(200,162,74,0.06)' }}>
                    Your card is never stored by Crown Drive. Payments are processed by the configured provider.
                  </Alert>
                </Box>
              </Stack>
            )}

            <Stack direction="row" justifyContent="space-between" sx={{ mt: 3 }}>
              <Button startIcon={<ArrowBackIcon />} onClick={() => (step === 0 ? navigate(-1) : setStep(step - 1))} disabled={submitting}>
                Back
              </Button>
              {step < 2 ? (
                step === 0 && !settings.paymentProviders?.length ? (
                  <Button component={Link} to="/contact" variant="contained" state={{
                    subject: 'Rental enquiry',
                    message: `I’d like to rent the ${vehicleName(vehicle)} from ${form.pickup} to ${form.return}. Please confirm availability and the total price.`,
                  }}>Enquire about this rental</Button>
                ) : (
                  <Button variant="contained" endIcon={<ArrowForwardIcon />} onClick={next}>Continue</Button>
                )
              ) : (
                <Button variant="contained" endIcon={<ArrowForwardIcon />} onClick={submit} disabled={submitting || !settings.paymentProviders?.length}>
                  {submitting ? <CircularProgress size={20} sx={{ color: '#080808' }} /> : (
                    settings.paymentsMode === 'test' ? 'Confirm test booking' : `Confirm & pay ${money2(estimate.total)}`
                  )}
                </Button>
              )}
            </Stack>
          </Box>

          {/* summary */}
          <Box sx={{ position: { lg: 'sticky' }, top: 100 }}>
            <Box sx={{ p: 3, borderRadius: '16px', border: '1px solid rgba(200,162,74,0.24)', background: 'linear-gradient(180deg,#121212,#0b0b0b)' }}>
              <SmartImage src={imageFor(vehicle)} alt={vehicleName(vehicle)} ratio="16/10" seed={2} sx={{ borderRadius: 2 }} />
              <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 25, mt: 2 }}>{vehicleName(vehicle)}</Typography>
              <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>{vehicle.category} · {vehicle.transmission} · {vehicle.seats} seats</Typography>
              <Divider sx={{ my: 2, borderColor: 'rgba(200,162,74,0.16)' }} />
              <PriceRow label={`Vehicle · ${days} day${days > 1 ? 's' : ''}`} value={money2(estimate.base)} />
              <PriceRow label="Protection" value={money2(estimate.insuranceTotal)} />
              <PriceRow label="Extras" value={money2(estimate.extrasTotal)} />
              <PriceRow label={`Tax (${Math.round(Number(settings.taxes?.rate || 0.0825) * 100)}%)`} value={money2(estimate.tax)} />
              <Divider sx={{ my: 1.4, borderColor: 'rgba(200,162,74,0.16)' }} />
              <PriceRow label="Estimated total" value={money2(estimate.total)} strong accent />
              <Typography sx={{ fontSize: 11, color: 'text.secondary', mt: 1.6 }}>
                Final price is confirmed server-side, including any delivery fee and applied coupon. Security deposit of {money(settings.rental?.deposit || 500)} is authorised, not charged.
              </Typography>
            </Box>
          </Box>
        </Box>
      </Section>
    </Box>
  );
}
