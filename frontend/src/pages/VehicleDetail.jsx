import { useEffect, useMemo, useState } from 'react';
import {
  Alert, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle,
  Divider, FormControl, FormControlLabel, IconButton, Radio, RadioGroup, Stack, Tab, Tabs,
  TextField, Tooltip, Typography,
} from '@mui/material';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import FavoriteIcon from '@mui/icons-material/Favorite';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ShieldIcon from '@mui/icons-material/Shield';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import EventSeatIcon from '@mui/icons-material/EventSeat';
import SettingsIcon from '@mui/icons-material/Settings';
import LocalGasStationIcon from '@mui/icons-material/LocalGasStation';
import SpeedIcon from '@mui/icons-material/Speed';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import StarIcon from '@mui/icons-material/Star';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import PageHero from '../components/layout/PageHero';
import { Section } from '../components/ui/Section';
import SmartImage from '../components/ui/SmartImage';
import VehicleCard from '../components/ui/VehicleCard';
import { PageLoader, useDocumentTitle, PriceRow } from '../components/ui/Common';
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

function parseImages(vehicle) {
  const list = [];
  if (vehicle?.main_image) list.push(vehicle.main_image);
  let imgs = vehicle?.images;
  if (typeof imgs === 'string') { try { imgs = JSON.parse(imgs); } catch { imgs = []; } }
  if (Array.isArray(imgs)) list.push(...imgs);
  return [...new Set(list.filter(Boolean))];
}

export default function VehicleDetail() {
  const { slug } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { settings } = useSettings();
  const toast = useToast();

  const savedDates = useMemo(() => {
    try { return JSON.parse(localStorage.getItem('autolux_dates') || 'null'); } catch { return null; }
  }, []);

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState(0);
  const [activeImage, setActiveImage] = useState(0);
  const [isFavorite, setIsFavorite] = useState(false);
  const [dates, setDates] = useState({
    pickup: params.get('pickup') || savedDates?.pickup || isoDaysFromNow(3),
    return: params.get('return') || savedDates?.return || isoDaysFromNow(7),
  });
  const [enquiryOpen, setEnquiryOpen] = useState(false);
  const [enquiry, setEnquiry] = useState({ name: '', email: '', phone: '', message: '' });
  const [reserveOpen, setReserveOpen] = useState(false);
  const [paymentOption, setPaymentOption] = useState('deposit');
  const [submitting, setSubmitting] = useState(false);
  const [availability, setAvailability] = useState(null);

  const mode = params.get('mode') === 'sale' ? 'sale' : 'rent';

  useEffect(() => {
    let alive = true;
    setLoading(true);
    publicApi.vehicle(slug)
      .then((res) => {
        if (!alive) return;
        setData(res.data.data);
        setIsFavorite(Boolean(res.data.data.isFavorite));
        setActiveImage(0);
      })
      .catch(() => { if (alive) setData(null); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [slug]);

  useEffect(() => {
    if (user) setEnquiry((e) => ({ ...e, name: e.name || user.full_name || '', email: e.email || user.email || '', phone: e.phone || user.phone || '' }));
  }, [user]);

  const vehicle = data?.vehicle;
  useDocumentTitle(vehicle ? vehicleName(vehicle) : 'Vehicle');

  useEffect(() => {
    if (!vehicle || mode !== 'rent' || !dates.pickup || !dates.return) return;
    setAvailability(null);
    publicApi.availability(vehicle.id, {
      pickup: new Date(`${dates.pickup}T10:00:00`).toISOString(),
      return: new Date(`${dates.return}T10:00:00`).toISOString(),
    }).then((res) => setAvailability(res.data.data)).catch(() => setAvailability(null));
  }, [vehicle, dates.pickup, dates.return, mode]);

  const images = useMemo(() => parseImages(vehicle), [vehicle]);
  const days = useMemo(() => {
    const a = new Date(dates.pickup); const b = new Date(dates.return);
    return Math.max(1, Math.ceil((b - a) / 86400000));
  }, [dates]);

  const toggleFavorite = async () => {
    if (!user) { navigate('/login', { state: { from: `/vehicles/${slug}` } }); return; }
    try {
      if (isFavorite) { await api.delete(`/account/favorites/${vehicle.id}`); setIsFavorite(false); }
      else { await api.post(`/account/favorites/${vehicle.id}`); setIsFavorite(true); toast.success('Saved to your garage'); }
    } catch (err) { toast.error(apiError(err)); }
  };

  const submitEnquiry = async () => {
    if (!enquiry.name || !enquiry.email || enquiry.message.length < 10) {
      toast.error('Please complete your name, email and a short message.');
      return;
    }
    setSubmitting(true);
    try {
      await publicApi.salesEnquiry({ ...enquiry, vehicleId: vehicle.id });
      setEnquiryOpen(false);
      setEnquiry({ name: '', email: '', phone: '', message: '' });
      toast.success('Thank you — our sales team will contact you shortly.');
    } catch (err) {
      toast.error(apiError(err, 'Could not send your enquiry'));
    } finally {
      setSubmitting(false);
    }
  };

  const reserveVehicle = async () => {
    if (!user) { navigate('/login', { state: { from: `/vehicles/${slug}?mode=sale` } }); return; }
    setSubmitting(true);
    try {
      const res = await api.post('/sales/orders', {
        vehicleId: vehicle.id,
        paymentOption,
        deliveryType: 'branch',
        branchId: vehicle.branch_id || undefined,
        provider: 'auto',
      });
      if (res.data.data.checkoutUrl) return window.location.assign(res.data.data.checkoutUrl);
      setReserveOpen(false);
      toast.success(`Reservation ${res.data.data.order.reference} created`);
      navigate('/dashboard/sales-orders');
    } catch (err) {
      toast.error(apiError(err, 'Could not create your reservation'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <PageLoader label="Opening the garage…" />;
  if (!vehicle) {
    return (
      <Box className="container-lux" sx={{ py: 12, textAlign: 'center' }}>
        <Typography variant="h2">Vehicle not found</Typography>
        <Button component={Link} to="/rentals" variant="contained" sx={{ mt: 3 }}>Back to the fleet</Button>
      </Box>
    );
  }

  const isRent = mode === 'rent' && vehicle.available_for_rent;
  const price = isRent ? vehicle.rental_price_daily : vehicle.sale_price;
  const insurance = settings.rental?.insuranceOptions || [];

  return (
    <Box>
      <PageHero
        eyebrow={vehicle.category}
        title={`${vehicle.make} ${vehicle.model}`}
        accent={String(vehicle.year)}
        text={vehicle.description || 'Hand-selected, fully inspected and prepared to the Crown Drive standard.'}
        image={imageFor(vehicle) || images[0]}
        height={{ xs: 380, md: 460 }}
        crumbs={[{ label: isRent ? 'Rentals' : 'For sale', to: isRent ? '/rentals' : '/sales' }, { label: vehicleName(vehicle) }]}
      />

      <Section sx={{ pt: { xs: 5, md: 7 } }}>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1.6fr 1fr' }, gap: { xs: 4, md: 5 }, alignItems: 'start' }}>
          <Box>
            {/* gallery */}
            <Box sx={{ position: 'relative', borderRadius: '16px', overflow: 'hidden', border: '1px solid rgba(200,162,74,0.16)' }}>
              <SmartImage src={images[activeImage]} alt={vehicleName(vehicle)} ratio="16/10" seed={activeImage + 1} />
              <Stack direction="row" spacing={0.6} sx={{ position: 'absolute', top: 14, left: 14 }}>
                <Chip size="small" label={isRent ? 'For rent' : 'For sale'} sx={{ bgcolor: 'rgba(200,162,74,0.92)', color: '#080808', fontWeight: 700 }} />
                <Chip size="small" label={vehicle.condition} sx={{ bgcolor: 'rgba(7,7,7,0.65)', backdropFilter: 'blur(8px)', textTransform: 'capitalize' }} />
              </Stack>
              <Tooltip title={isFavorite ? 'Remove from favourites' : 'Save to favourites'}>
                <IconButton onClick={toggleFavorite} sx={{ position: 'absolute', top: 12, right: 12, bgcolor: 'rgba(7,7,7,0.6)' }}>
                  {isFavorite ? <FavoriteIcon sx={{ color: 'gold' }} /> : <FavoriteBorderIcon />}
                </IconButton>
              </Tooltip>
            </Box>
            {images.length > 1 && (
              <Stack direction="row" spacing={1.2} sx={{ mt: 1.4, overflowX: 'auto', pb: 0.5 }}>
                {images.map((img, i) => (
                  <Box
                    key={`${img}-${i}`}
                    onClick={() => setActiveImage(i)}
                    sx={{
                      width: 92, flexShrink: 0, borderRadius: 1.5, overflow: 'hidden', cursor: 'pointer',
                      outline: i === activeImage ? '2px solid #C8A24A' : '1px solid rgba(200,162,74,0.16)',
                      opacity: i === activeImage ? 1 : 0.65, transition: 'opacity .2s',
                      '&:hover': { opacity: 1 },
                    }}
                  >
                    <SmartImage src={img} alt="" ratio="4/3" seed={i} />
                  </Box>
                ))}
              </Stack>
            )}

            {/* headline */}
            <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'flex-end' }} sx={{ mt: 3.5 }} spacing={2}>
              <Box>
                <Typography sx={{ fontSize: 11, letterSpacing: '0.22em', textTransform: 'uppercase', color: 'text.secondary' }}>
                  {vehicle.category} · {vehicle.branch_city}, {vehicle.branch_state}
                </Typography>
                <Typography variant="h2" sx={{ fontSize: { xs: 34, md: 46 }, mt: 0.6 }}>{vehicleName(vehicle)}</Typography>
              </Box>
              <Stack direction="row" alignItems="center" spacing={0.6}>
                <StarIcon sx={{ color: 'gold', fontSize: 18 }} />
                <Typography sx={{ fontWeight: 600 }}>{Number(vehicle.rating || 5).toFixed(1)}</Typography>
                <Typography sx={{ color: 'text.secondary', fontSize: 12.5 }}>({vehicle.rental_count || 0} journeys)</Typography>
              </Stack>
            </Stack>

            <Stack direction="row" spacing={2.5} sx={{ mt: 2.5, flexWrap: 'wrap', color: 'text.secondary' }}>
              <Stack direction="row" spacing={0.7} alignItems="center"><EventSeatIcon sx={{ fontSize: 17 }} /><Typography sx={{ fontSize: 13 }}>{vehicle.seats} seats</Typography></Stack>
              <Stack direction="row" spacing={0.7} alignItems="center"><SettingsIcon sx={{ fontSize: 17 }} /><Typography sx={{ fontSize: 13 }}>{vehicle.transmission}</Typography></Stack>
              <Stack direction="row" spacing={0.7} alignItems="center"><LocalGasStationIcon sx={{ fontSize: 17 }} /><Typography sx={{ fontSize: 13 }}>{vehicle.fuel_type}</Typography></Stack>
              <Stack direction="row" spacing={0.7} alignItems="center"><SpeedIcon sx={{ fontSize: 17 }} /><Typography sx={{ fontSize: 13 }}>{vehicle.mileage?.toLocaleString()} mi</Typography></Stack>
            </Stack>

            <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mt: 4, borderBottom: '1px solid rgba(200,162,74,0.16)' }} variant="scrollable" allowScrollButtonsMobile>
              <Tab label="Overview" />
              <Tab label="Specifications" />
              <Tab label="Features" />
              <Tab label={isRent ? 'Rental terms' : 'Purchase terms'} />
            </Tabs>

            <Box sx={{ pt: 3 }}>
              {tab === 0 && (
                <Box>
                  <Typography sx={{ color: 'text.secondary', lineHeight: 1.9, fontSize: 14.5 }}>
                    {vehicle.description || `The ${vehicle.year} ${vehicle.make} ${vehicle.model} represents the best of the ${vehicle.category.toLowerCase()} segment — ${vehicle.horsepower ? `${vehicle.horsepower} horsepower, ` : ''}${vehicle.transmission.toLowerCase()} transmission and a cabin finished to a standard that rewards every mile. Each Crown Drive vehicle passes a 180-point inspection before it joins the fleet.`}
                  </Typography>
                  <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', sm: 'repeat(4, 1fr)' }, gap: 1.6, mt: 3 }}>
                    {[
                      ['Year', vehicle.year],
                      ['Category', vehicle.category],
                      ['Engine', vehicle.engine || '—'],
                      ['Power', vehicle.horsepower ? `${vehicle.horsepower} hp` : '—'],
                      ['Transmission', vehicle.transmission],
                      ['Fuel', vehicle.fuel_type],
                      ['Doors', vehicle.doors],
                      ['Condition', vehicle.condition],
                    ].map(([label, value]) => (
                      <Box key={label} sx={{ p: 1.8, border: '1px solid rgba(200,162,74,0.12)', borderRadius: 2, background: '#101010' }}>
                        <Typography sx={{ fontSize: 10.5, textTransform: 'uppercase', letterSpacing: '0.16em', color: 'text.secondary' }}>{label}</Typography>
                        <Typography sx={{ fontSize: 14.5, mt: 0.5, textTransform: 'capitalize' }}>{value}</Typography>
                      </Box>
                    ))}
                  </Box>
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mt: 3 }}>
                    {[
                      [<ShieldIcon key="s" />, 'Fully insured', 'Every journey covered'],
                      [<LocalShippingIcon key="d" />, 'Door delivery', 'Complimentary within 25 mi'],
                      [<CheckCircleIcon key="i" />, '180-point check', 'Independently verified'],
                    ].map(([icon, title, text]) => (
                      <Stack key={title} direction="row" spacing={1.2} alignItems="center" sx={{ flex: 1, p: 1.8, border: '1px solid rgba(200,162,74,0.12)', borderRadius: 2 }}>
                        <Box sx={{ color: 'gold' }}>{icon}</Box>
                        <Box>
                          <Typography sx={{ fontSize: 13, fontWeight: 600 }}>{title}</Typography>
                          <Typography sx={{ fontSize: 11.5, color: 'text.secondary' }}>{text}</Typography>
                        </Box>
                      </Stack>
                    ))}
                  </Stack>
                </Box>
              )}

              {tab === 1 && (
                <Box component="table" sx={{ width: '100%', borderCollapse: 'collapse', '& td': { py: 1.2, borderBottom: '1px solid rgba(200,162,74,0.1)', fontSize: 13.5 }, '& td:first-child': { color: 'text.secondary', width: '45%' } }}>
                  <tbody>
                    {[
                      ['Make', vehicle.make], ['Model', vehicle.model], ['Year', vehicle.year], ['Category', vehicle.category],
                      ['Engine', vehicle.engine], ['Horsepower', vehicle.horsepower ? `${vehicle.horsepower} hp` : '—'],
                      ['Transmission', vehicle.transmission], ['Fuel type', vehicle.fuel_type], ['Seats', vehicle.seats],
                      ['Doors', vehicle.doors], ['Mileage', `${Number(vehicle.mileage).toLocaleString()} mi`], ['Condition', vehicle.condition],
                    ].map(([k, v]) => (
                      <tr key={k}><td>{k}</td><td>{v || '—'}</td></tr>
                    ))}
                  </tbody>
                </Box>
              )}

              {tab === 2 && (
                <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', sm: 'repeat(3, 1fr)' }, gap: 1.4 }}>
                  {(Array.isArray(vehicle.features) ? vehicle.features : []).map((f) => (
                    <Stack key={f} direction="row" spacing={1} alignItems="center">
                      <CheckCircleIcon sx={{ fontSize: 15, color: 'gold' }} />
                      <Typography sx={{ fontSize: 13 }}>{f}</Typography>
                    </Stack>
                  ))}
                </Box>
              )}

              {tab === 3 && (
                <Stack spacing={1.6}>
                  {(isRent ? [
                    ['Minimum age', `${settings.rental?.minAge || 21} years`],
                    ['Security deposit', money(settings.rental?.deposit || 500)],
                    ['Mileage allowance', `${settings.rental?.mileagePerDay || 200} miles / day`],
                    ['Fuel policy', settings.rental?.fuelPolicy || 'Full-to-full'],
                    ['Cancellation', `Free up to ${settings.rental?.cancellationWindowHours || 24} hours before pick-up`],
                    ['Late return', `${money(settings.rental?.lateFeePerHour || 35)} per hour`],
                  ] : [
                    ['Inspection', '180-point mechanical and cosmetic report included'],
                    ['Deposit', '10% reserves the vehicle; balance due on delivery'],
                    ['Financing', 'Third-party finance and trade-in accepted'],
                    ['Warranty', 'Remainder of manufacturer warranty where applicable'],
                    ['Delivery', 'Nationwide enclosed transport available'],
                    ['Returns', '7-day exchange on certified vehicles'],
                  ]).map(([label, value]) => (
                    <Stack key={label} direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" sx={{ py: 1.2, borderBottom: '1px solid rgba(200,162,74,0.1)' }}>
                      <Typography sx={{ fontSize: 13.5, color: 'text.secondary' }}>{label}</Typography>
                      <Typography sx={{ fontSize: 13.5, fontWeight: 500 }}>{value}</Typography>
                    </Stack>
                  ))}
                  <Typography sx={{ fontSize: 12, color: 'text.secondary', mt: 1 }}>
                    Full terms are presented at checkout and included in your contract PDF. Crown Drive does not provide legal advice.
                  </Typography>
                </Stack>
              )}
            </Box>
          </Box>

          {/* booking card */}
          <Box sx={{ position: { lg: 'sticky' }, top: 100 }}>
            <Box sx={{ p: 3, borderRadius: '16px', border: '1px solid rgba(200,162,74,0.24)', background: 'linear-gradient(180deg,#121212,#0b0b0b)', boxShadow: '0 30px 80px rgba(0,0,0,0.35)' }}>
              <Stack direction="row" alignItems="flex-end" justifyContent="space-between">
                <Box>
                  <Typography sx={{ fontSize: 11, letterSpacing: '0.2em', textTransform: 'uppercase', color: 'text.secondary' }}>
                    {isRent ? 'Daily rate' : 'Sale price'}
                  </Typography>
                  <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 44, fontWeight: 700, color: '#E6CD8A', lineHeight: 1.1 }}>
                    {money(price)}
                  </Typography>
                  <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>{isRent ? 'per day · taxes at checkout' : 'plus tax, title and registration'}</Typography>
                </Box>
                {!isRent && vehicle.market_price && Number(vehicle.market_price) > Number(price) && (
                  <Chip label={`Save ${money(Number(vehicle.market_price) - Number(price))}`} color="success" size="small" />
                )}
              </Stack>

              <Divider sx={{ my: 2.4, borderColor: 'rgba(200,162,74,0.16)' }} />

              {isRent ? (
                <>
                  <Stack direction="row" spacing={1.4}>
                    <TextField
                      label="Pick-up" type="date" fullWidth value={dates.pickup}
                      onChange={(e) => setDates({ ...dates, pickup: e.target.value })}
                      InputLabelProps={{ shrink: true }}
                    />
                    <TextField
                      label="Return" type="date" fullWidth value={dates.return}
                      onChange={(e) => setDates({ ...dates, return: e.target.value })}
                      InputLabelProps={{ shrink: true }}
                    />
                  </Stack>
                  <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 1.6 }}>
                    <CalendarMonthIcon sx={{ fontSize: 15, color: 'gold' }} />
                    <Typography sx={{ fontSize: 12.5, color: 'text.secondary' }}>
                      {dateShort(dates.pickup)} → {dateShort(dates.return)} · {days} day{days > 1 ? 's' : ''}
                    </Typography>
                  </Stack>

                  {availability && !availability.available && (
                    <Alert severity="warning" sx={{ mt: 2 }}>Those dates are already booked. Choose different dates.</Alert>
                  )}
                  {availability && availability.available && (
                    <Alert severity="success" icon={<CheckCircleIcon />} sx={{ mt: 2, bgcolor: 'rgba(127,183,126,0.08)' }}>Available for your dates</Alert>
                  )}

                  <Box sx={{ mt: 2.4 }}>
                    <PriceRow label={`${money(price)} × ${days} day${days > 1 ? 's' : ''}`} value={money2(Number(price) * days)} />
                    <PriceRow label="Estimated taxes & fees" value="Calculated at checkout" />
                    <Divider sx={{ my: 1.4, borderColor: 'rgba(200,162,74,0.12)' }} />
                    <PriceRow label="Estimated total" value={money2(Number(price) * days)} strong accent />
                  </Box>

                  <Button
                    fullWidth variant="contained" size="large" endIcon={<ArrowForwardIcon />}
                    disabled={availability?.available === false}
                    sx={{ mt: 2.4, py: 1.4 }}
                    onClick={() => navigate(`/book/${vehicle.slug}?pickup=${dates.pickup}&return=${dates.return}`)}
                  >
                    Continue to booking
                  </Button>
                  <Typography sx={{ fontSize: 11, color: 'text.secondary', textAlign: 'center', mt: 1.4 }}>
                    No charge until you confirm · Free cancellation
                  </Typography>
                </>
              ) : (
                <>
                  <Stack spacing={1.2} sx={{ mb: 2.4 }}>
                    {[
                      ['10% deposit reserves this vehicle', true],
                      ['180-point inspection included', true],
                      ['Delivery available nationwide', true],
                    ].map(([text]) => (
                      <Stack key={text} direction="row" spacing={1} alignItems="center">
                        <CheckCircleIcon sx={{ fontSize: 16, color: 'gold' }} />
                        <Typography sx={{ fontSize: 13 }}>{text}</Typography>
                      </Stack>
                    ))}
                  </Stack>
                  <Stack spacing={1.2}>
                    {!!settings.paymentProviders?.length && (
                      <Button fullWidth variant="contained" size="large" onClick={() => setReserveOpen(true)}>Reserve this vehicle</Button>
                    )}
                    <Button fullWidth variant="outlined" onClick={() => setEnquiryOpen(true)}>Ask a specialist</Button>
                  </Stack>
                  <Typography sx={{ fontSize: 11, color: 'text.secondary', textAlign: 'center', mt: 1.6 }}>
                    {settings.paymentProviders?.length ? 'Deposit fully refundable within 48 hours · Balance on delivery' : 'Ask our sales team about availability and payment options.'}
                  </Typography>
                </>
              )}

              <Divider sx={{ my: 2, borderColor: 'rgba(200,162,74,0.16)' }} />
              <Stack spacing={1.2}>
                <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>
                  <Box component="span" sx={{ color: 'text.primary', fontWeight: 600 }}>Pick-up:</Box> {vehicle.branch_name || 'Crown Drive'} — {vehicle.branch_address || `${vehicle.branch_city}, ${vehicle.branch_state}`}
                </Typography>
                {insurance.length > 0 && isRent && (
                  <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>
                    Protection from {money(Math.min(...insurance.map((i) => Number(i.perDay))))}/day · selected at checkout
                  </Typography>
                )}
              </Stack>
            </Box>
          </Box>
        </Box>
      </Section>

      {data?.similar?.length > 0 && (
        <Section sx={{ pt: 0 }}>
          <Typography variant="h2" sx={{ fontSize: { xs: 30, md: 40 }, mb: 4 }}>You may also like</Typography>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: 'repeat(4, 1fr)' }, gap: 2.2 }}>
            {data.similar.map((v) => <VehicleCard key={v.id} vehicle={v} />)}
          </Box>
        </Section>
      )}

      {/* enquiry dialog */}
      <Dialog open={enquiryOpen} onClose={() => setEnquiryOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 28 }}>Ask about this {vehicle.make}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField label="Full name" value={enquiry.name} onChange={(e) => setEnquiry({ ...enquiry, name: e.target.value })} required />
            <TextField label="Email" type="email" value={enquiry.email} onChange={(e) => setEnquiry({ ...enquiry, email: e.target.value })} required />
            <TextField label="Phone (optional)" value={enquiry.phone} onChange={(e) => setEnquiry({ ...enquiry, phone: e.target.value })} />
            <TextField
              label="Message" multiline minRows={4} value={enquiry.message}
              onChange={(e) => setEnquiry({ ...enquiry, message: e.target.value })}
              placeholder={`I'd like to know more about the ${vehicleName(vehicle)}, including availability and trade-in options.`}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 2.5 }}>
          <Button onClick={() => setEnquiryOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={submitEnquiry} disabled={submitting}>
            {submitting ? 'Sending…' : 'Send enquiry'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* reserve dialog */}
      <Dialog open={reserveOpen} onClose={() => setReserveOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 26 }}>Reserve {vehicleName(vehicle)}</DialogTitle>
        <DialogContent>
          <Typography sx={{ color: 'text.secondary', fontSize: 13.5, mb: 2 }}>
            Choose how you would like to secure this vehicle. Deposits are fully refundable within 48 hours.
          </Typography>
          <FormControl>
            <RadioGroup value={paymentOption} onChange={(e) => setPaymentOption(e.target.value)}>
              <FormControlLabel value="deposit" control={<Radio />} label={<Box><Typography sx={{ fontSize: 14 }}>10% deposit — {money2(Number(price) * 0.1)}</Typography><Typography sx={{ fontSize: 11.5, color: 'text.secondary' }}>Reserve now, pay the balance on delivery</Typography></Box>} />
              <FormControlLabel value="full" control={<Radio />} label={<Box><Typography sx={{ fontSize: 14 }}>Pay in full — {money2(price)}</Typography><Typography sx={{ fontSize: 11.5, color: 'text.secondary' }}>Complete the purchase online today</Typography></Box>} />
            </RadioGroup>
          </FormControl>
        </DialogContent>
        <DialogActions sx={{ p: 2.5 }}>
          <Button onClick={() => setReserveOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={reserveVehicle} disabled={submitting}>
            {submitting ? 'Creating…' : (settings.paymentsMode === 'test' ? 'Confirm test reservation' : 'Confirm reservation')}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
