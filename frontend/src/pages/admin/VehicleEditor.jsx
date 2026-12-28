import { useEffect, useMemo, useState } from 'react';
import {
  Box, Button, Chip, Divider, FormControlLabel, MenuItem, Skeleton, Stack, Switch,
  TextField, Typography,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import SaveIcon from '@mui/icons-material/Save';
import ArchiveOutlinedIcon from '@mui/icons-material/ArchiveOutlined';
import HistoryIcon from '@mui/icons-material/History';
import { Link, useNavigate, useParams } from 'react-router-dom';
import AdminPage from '../../components/admin/AdminPage';
import AdminCard from '../../components/admin/AdminCard';
import { VEHICLE_CATEGORIES, VEHICLE_CONDITIONS, VEHICLE_STATUSES } from '../../components/admin/options';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import SmartImage from '../../components/ui/SmartImage';
import { EmptyState, StatusChip, useDocumentTitle } from '../../components/ui/Common';
import { api, apiError } from '../../lib/api';
import { dateShort, money2, titleize, vehicleName } from '../../lib/format';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const HISTORY_EVENTS = ['service', 'repair', 'inspection', 'mileage', 'note', 'transfer'];

const blankForm = () => ({
  make: '', model: '', year: new Date().getFullYear(), category: 'Sedan', description: '',
  transmission: 'Automatic', fuelType: 'Gasoline', seats: 5, doors: 4, engine: '', horsepower: '',
  mileage: 0, condition: 'new', features: '', images: '', mainImage: '', rentalPriceDaily: '',
  rentalPriceWeekly: '', rentalPriceMonthly: '', marketPrice: '', salePrice: '', branchId: '',
  status: 'available', availableForRent: true, availableForSale: false, isFeatured: false,
  vin: '', plate: '',
});

const numberOrNull = (value) => (value === '' || value === null || value === undefined ? null : Number(value));
const splitList = (value) => String(value || '').split(/[\n,]+/).map((item) => item.trim()).filter(Boolean);

function formFromVehicle(vehicle) {
  return {
    ...blankForm(),
    make: vehicle.make || '',
    model: vehicle.model || '',
    year: vehicle.year ?? new Date().getFullYear(),
    category: vehicle.category || 'Sedan',
    description: vehicle.description || '',
    transmission: vehicle.transmission || 'Automatic',
    fuelType: vehicle.fuel_type || 'Gasoline',
    seats: vehicle.seats ?? 5,
    doors: vehicle.doors ?? 4,
    engine: vehicle.engine || '',
    horsepower: vehicle.horsepower ?? '',
    mileage: vehicle.mileage ?? 0,
    condition: vehicle.condition || 'new',
    features: Array.isArray(vehicle.features) ? vehicle.features.join(', ') : '',
    images: Array.isArray(vehicle.images) ? vehicle.images.join('\n') : '',
    mainImage: vehicle.main_image || '',
    rentalPriceDaily: vehicle.rental_price_daily ?? '',
    rentalPriceWeekly: vehicle.rental_price_weekly ?? '',
    rentalPriceMonthly: vehicle.rental_price_monthly ?? '',
    marketPrice: vehicle.market_price ?? '',
    salePrice: vehicle.sale_price ?? '',
    branchId: vehicle.branch_id || '',
    status: vehicle.status || 'available',
    availableForRent: Boolean(vehicle.available_for_rent),
    availableForSale: Boolean(vehicle.available_for_sale),
    isFeatured: Boolean(vehicle.is_featured),
    vin: vehicle.vin || '',
    plate: vehicle.plate || '',
  };
}

export default function AdminVehicleEditor() {
  const { id } = useParams();
  const isNew = !id;
  useDocumentTitle(isNew ? 'Add vehicle' : 'Edit vehicle');
  const navigate = useNavigate();
  const { can } = useAuth();
  const toast = useToast();

  const [form, setForm] = useState(blankForm());
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [branches, setBranches] = useState([]);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyForm, setHistoryForm] = useState({ event: 'service', mileage: '', cost: '', notes: '' });
  const [historySaving, setHistorySaving] = useState(false);

  useEffect(() => {
    api.get('/admin/branches')
      .then((res) => setBranches(res.data.data || []))
      .catch(() => { /* branch select optional */ });
  }, []);

  const load = () => {
    if (isNew) { setForm(blankForm()); return; }
    setLoading(true);
    api.get(`/admin/vehicles/${id}`)
      .then((res) => {
        const payload = res.data.data;
        setDetail(payload);
        setForm(formFromVehicle(payload.vehicle || {}));
      })
      .catch((err) => toast.error(apiError(err, 'We could not load this vehicle.')))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [id]);

  const previews = useMemo(() => splitList(form.images), [form.images]);
  const features = useMemo(() => splitList(form.features), [form.features]);

  const submit = async () => {
    if (!form.make.trim() || !form.model.trim()) {
      toast.error('Make and model are required.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        make: form.make.trim(),
        model: form.model.trim(),
        year: Number(form.year),
        category: form.category,
        description: form.description,
        transmission: form.transmission,
        fuelType: form.fuelType,
        seats: Number(form.seats),
        doors: Number(form.doors),
        engine: form.engine,
        mileage: Number(form.mileage) || 0,
        condition: form.condition,
        features: splitList(form.features),
        images: splitList(form.images),
        mainImage: form.mainImage || '',
        rentalPriceDaily: numberOrNull(form.rentalPriceDaily),
        rentalPriceWeekly: numberOrNull(form.rentalPriceWeekly),
        rentalPriceMonthly: numberOrNull(form.rentalPriceMonthly),
        marketPrice: numberOrNull(form.marketPrice),
        salePrice: numberOrNull(form.salePrice),
        branchId: form.branchId || null,
        status: form.status,
        availableForRent: form.availableForRent,
        availableForSale: form.availableForSale,
        isFeatured: form.isFeatured,
        vin: form.vin,
        plate: form.plate,
      };
      const horsepower = numberOrNull(form.horsepower);
      if (horsepower !== null) payload.horsepower = horsepower;

      if (isNew) {
        const res = await api.post('/admin/vehicles', payload);
        toast.success('Vehicle added to the fleet.');
        navigate(`/admin/vehicles/${res.data.data.vehicle.id}`);
      } else {
        await api.patch(`/admin/vehicles/${id}`, payload);
        toast.success('Vehicle updated.');
        load();
      }
    } catch (err) {
      toast.error(apiError(err, 'We could not save this vehicle.'));
    } finally {
      setSaving(false);
    }
  };

  const archive = async () => {
    try {
      await api.delete(`/admin/vehicles/${id}`);
      toast.success('Vehicle archived.');
      navigate('/admin/vehicles');
    } catch (err) {
      toast.error(apiError(err, 'We could not archive this vehicle.'));
    }
  };

  const addHistory = async () => {
    setHistorySaving(true);
    try {
      await api.post(`/admin/vehicles/${id}/history`, {
        event: historyForm.event,
        mileage: historyForm.mileage === '' ? undefined : Number(historyForm.mileage),
        cost: historyForm.cost === '' ? undefined : Number(historyForm.cost),
        notes: historyForm.notes || undefined,
      });
      toast.success('Fleet history updated.');
      setHistoryOpen(false);
      setHistoryForm({ event: 'service', mileage: '', cost: '', notes: '' });
      load();
    } catch (err) {
      toast.error(apiError(err, 'We could not add this history entry.'));
    } finally {
      setHistorySaving(false);
    }
  };

  const set = (patch) => setForm((prev) => ({ ...prev, ...patch }));
  const vehicle = detail?.vehicle;

  if (loading) {
    return (
      <AdminPage eyebrow="Fleet" title="Vehicle" actions={<Button component={Link} to="/admin/vehicles" startIcon={<ArrowBackIcon />}>Back</Button>}>
        <Skeleton variant="rounded" height={520} sx={{ bgcolor: 'rgba(255,255,255,0.04)' }} />
      </AdminPage>
    );
  }

  if (!isNew && !vehicle) {
    return (
      <AdminPage eyebrow="Fleet" title="Vehicle">
        <EmptyState title="Vehicle not found" text="It may have been removed." action={<Button component={Link} to="/admin/vehicles" variant="contained">Back to fleet</Button>} />
      </AdminPage>
    );
  }

  return (
    <AdminPage
      eyebrow="Fleet"
      title={isNew ? 'Add a vehicle' : vehicleName(vehicle)}
      text={isNew ? 'Create a rental, sale or dual-purpose listing.' : `${vehicle.plate || 'No plate'} · ${vehicle.category} · ${vehicle.branch_name || 'Unassigned'}`}
      actions={(
        <>
          <Button component={Link} to="/admin/vehicles" size="small" variant="text" startIcon={<ArrowBackIcon sx={{ fontSize: 16 }} />}>Fleet</Button>
          {!isNew && can('vehicles:archive') && vehicle.status !== 'archived' && (
            <Button size="small" variant="text" color="error" startIcon={<ArchiveOutlinedIcon sx={{ fontSize: 16 }} />} onClick={() => setArchiveOpen(true)}>
              Archive
            </Button>
          )}
          {can('vehicles:write') && (
            <Button size="small" variant="contained" startIcon={<SaveIcon sx={{ fontSize: 16 }} />} onClick={submit} disabled={saving}>
              {saving ? 'Saving…' : isNew ? 'Create vehicle' : 'Save changes'}
            </Button>
          )}
        </>
      )}
    >
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', xl: '1.7fr 1fr' }, gap: { xs: 2, md: 2.4 } }}>
        <Stack spacing={{ xs: 2, md: 2.4 }}>
          <AdminCard title="Identity" subtitle="Core listing details shown across the website.">
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: 'repeat(3, 1fr)' }, gap: 2 }}>
              <TextField label="Make" required value={form.make} onChange={(event) => set({ make: event.target.value })} />
              <TextField label="Model" required value={form.model} onChange={(event) => set({ model: event.target.value })} />
              <TextField label="Year" type="number" required value={form.year} onChange={(event) => set({ year: event.target.value })} />
              <TextField select label="Category" value={form.category} onChange={(event) => set({ category: event.target.value })}>
                {VEHICLE_CATEGORIES.map((category) => <MenuItem key={category} value={category}>{category}</MenuItem>)}
              </TextField>
              <TextField select label="Condition" value={form.condition} onChange={(event) => set({ condition: event.target.value })}>
                {VEHICLE_CONDITIONS.map((condition) => <MenuItem key={condition} value={condition}>{titleize(condition)}</MenuItem>)}
              </TextField>
              <TextField select label="Branch" value={form.branchId} onChange={(event) => set({ branchId: event.target.value })}>
                <MenuItem value="">Unassigned</MenuItem>
                {branches.map((branch) => <MenuItem key={branch.id} value={branch.id}>{branch.name}</MenuItem>)}
              </TextField>
              <TextField label="VIN" value={form.vin} onChange={(event) => set({ vin: event.target.value })} />
              <TextField label="Plate" value={form.plate} onChange={(event) => set({ plate: event.target.value })} />
              <TextField label="Mileage (mi)" type="number" value={form.mileage} onChange={(event) => set({ mileage: event.target.value })} />
              <TextField label="Description" multiline minRows={2} value={form.description} onChange={(event) => set({ description: event.target.value })} sx={{ gridColumn: { sm: 'span 2', md: 'span 3' } }} />
            </Box>
          </AdminCard>

          <AdminCard title="Specifications">
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: 'repeat(3, 1fr)' }, gap: 2 }}>
              <TextField select label="Transmission" value={form.transmission} onChange={(event) => set({ transmission: event.target.value })}>
                {['Automatic', 'Manual', 'Dual-clutch', 'CVT', 'Single-speed'].map((option) => <MenuItem key={option} value={option}>{option}</MenuItem>)}
              </TextField>
              <TextField select label="Fuel" value={form.fuelType} onChange={(event) => set({ fuelType: event.target.value })}>
                {['Gasoline', 'Diesel', 'Electric', 'Hybrid', 'Plug-in Hybrid'].map((option) => <MenuItem key={option} value={option}>{option}</MenuItem>)}
              </TextField>
              <TextField label="Engine" value={form.engine} onChange={(event) => set({ engine: event.target.value })} />
              <TextField label="Seats" type="number" value={form.seats} onChange={(event) => set({ seats: event.target.value })} />
              <TextField label="Doors" type="number" value={form.doors} onChange={(event) => set({ doors: event.target.value })} />
              <TextField label="Horsepower" type="number" value={form.horsepower} onChange={(event) => set({ horsepower: event.target.value })} />
            </Box>
          </AdminCard>

          <AdminCard title="Pricing & availability">
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: 'repeat(3, 1fr)' }, gap: 2 }}>
              <TextField label="Rental / day (USD)" type="number" value={form.rentalPriceDaily} onChange={(event) => set({ rentalPriceDaily: event.target.value })} />
              <TextField label="Rental / week (USD)" type="number" value={form.rentalPriceWeekly} onChange={(event) => set({ rentalPriceWeekly: event.target.value })} />
              <TextField label="Rental / month (USD)" type="number" value={form.rentalPriceMonthly} onChange={(event) => set({ rentalPriceMonthly: event.target.value })} />
              <TextField label="Market price (USD)" type="number" value={form.marketPrice} onChange={(event) => set({ marketPrice: event.target.value })} />
              <TextField label="Sale price (USD)" type="number" value={form.salePrice} onChange={(event) => set({ salePrice: event.target.value })} />
              <TextField select label="Vehicle status" value={form.status} onChange={(event) => set({ status: event.target.value })}>
                {VEHICLE_STATUSES.map((status) => <MenuItem key={status} value={status}>{titleize(status)}</MenuItem>)}
              </TextField>
            </Box>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2.4} sx={{ mt: 2 }}>
              <FormControlLabel control={<Switch checked={form.availableForRent} onChange={(event) => set({ availableForRent: event.target.checked })} />} label={<Typography sx={{ fontSize: 12.5 }}>Available for rent</Typography>} />
              <FormControlLabel control={<Switch checked={form.availableForSale} onChange={(event) => set({ availableForSale: event.target.checked })} />} label={<Typography sx={{ fontSize: 12.5 }}>Available for sale</Typography>} />
              <FormControlLabel control={<Switch checked={form.isFeatured} onChange={(event) => set({ isFeatured: event.target.checked })} />} label={<Typography sx={{ fontSize: 12.5 }}>Featured on home</Typography>} />
            </Stack>
          </AdminCard>

          <AdminCard title="Features & media">
            <Stack spacing={2}>
              <TextField
                label="Features" multiline minRows={2} value={form.features}
                onChange={(event) => set({ features: event.target.value })}
                helperText="Comma separated — e.g. Adaptive cruise, Heated seats, 360° camera."
              />
              <TextField
                label="Image URLs" multiline minRows={3} value={form.images}
                onChange={(event) => set({ images: event.target.value })}
                helperText="One URL per line (or comma separated). The first image is used when no main image is set."
              />
              <TextField label="Main image URL" value={form.mainImage} onChange={(event) => set({ mainImage: event.target.value })} />
              {(previews.length > 0 || form.mainImage) && (
                <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(3, 1fr)', sm: 'repeat(5, 1fr)' }, gap: 1 }}>
                  {(form.mainImage ? [form.mainImage, ...previews.filter((src) => src !== form.mainImage)] : previews).slice(0, 10).map((src, index) => (
                    <Box key={`${src}-${index}`} sx={{ borderRadius: '8px', overflow: 'hidden', border: index === 0 ? '1px solid rgba(200,162,74,0.5)' : '1px solid rgba(200,162,74,0.14)' }}>
                      <SmartImage src={src} alt={`Preview ${index + 1}`} ratio="16/10" seed={index} />
                    </Box>
                  ))}
                </Box>
              )}
              {features.length > 0 && (
                <Stack direction="row" flexWrap="wrap" gap={0.8}>
                  {features.map((feature) => (
                    <Chip key={feature} size="small" label={feature} sx={{ bgcolor: 'rgba(200,162,74,0.08)', color: 'text.secondary', height: 22, fontSize: 10.5 }} />
                  ))}
                </Stack>
              )}
            </Stack>
          </AdminCard>
        </Stack>

        <Stack spacing={{ xs: 2, md: 2.4 }}>
          <AdminCard title="Snapshot">
            {!isNew && vehicle ? (
              <Stack spacing={1.4}>
                <Box sx={{ borderRadius: '10px', overflow: 'hidden' }}>
                  <SmartImage src={form.mainImage || previews[0]} alt={vehicleName(vehicle)} ratio="16/10" />
                </Box>
                <Stack direction="row" alignItems="center" justifyContent="space-between">
                  <StatusChip status={vehicle.status} />
                  <Typography sx={{ fontSize: 11.5, color: 'text.secondary' }}>{vehicle.branch_name || 'Unassigned'}</Typography>
                </Stack>
                <Divider sx={{ borderColor: 'rgba(200,162,74,0.1)' }} />
                <Stack direction="row" justifyContent="space-between">
                  <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>Rental / day</Typography>
                  <Typography sx={{ fontSize: 13, color: '#E6CD8A' }}>{vehicle.rental_price_daily ? money2(vehicle.rental_price_daily) : '—'}</Typography>
                </Stack>
                <Stack direction="row" justifyContent="space-between">
                  <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>Sale price</Typography>
                  <Typography sx={{ fontSize: 13, color: '#E6CD8A' }}>{vehicle.sale_price ? money2(vehicle.sale_price) : '—'}</Typography>
                </Stack>
                <Stack direction="row" justifyContent="space-between">
                  <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>Rentals completed</Typography>
                  <Typography sx={{ fontSize: 13 }}>{vehicle.rental_count || 0}</Typography>
                </Stack>
                <Stack direction="row" justifyContent="space-between">
                  <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>Rating</Typography>
                  <Typography sx={{ fontSize: 13 }}>{Number(vehicle.rating || 0).toFixed(1)} ★</Typography>
                </Stack>
                {detail?.listing && (
                  <>
                    <Divider sx={{ borderColor: 'rgba(200,162,74,0.1)' }} />
                    <Stack direction="row" justifyContent="space-between" alignItems="center">
                      <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>Sale listing</Typography>
                      <StatusChip status={detail.listing.status} />
                    </Stack>
                  </>
                )}
              </Stack>
            ) : (
              <Typography sx={{ fontSize: 12.5, color: 'text.secondary', lineHeight: 1.7 }}>
                New vehicles are created immediately and can be published for rent, sale or both. Pricing can be edited at any time.
              </Typography>
            )}
          </AdminCard>

          {!isNew && (
            <>
              <AdminCard
                title="Fleet history"
                action={can('fleet:manage') && (
                  <Button size="small" onClick={() => setHistoryOpen((value) => !value)} startIcon={<HistoryIcon sx={{ fontSize: 15 }} />}>
                    Log entry
                  </Button>
                )}
              >
                {historyOpen && (
                  <Box sx={{ mb: 2, p: 1.6, borderRadius: '10px', border: '1px solid rgba(200,162,74,0.16)' }}>
                    <Stack spacing={1.4}>
                      <TextField select label="Event" value={historyForm.event} onChange={(event) => setHistoryForm({ ...historyForm, event: event.target.value })}>
                        {HISTORY_EVENTS.map((event) => <MenuItem key={event} value={event}>{titleize(event)}</MenuItem>)}
                      </TextField>
                      <Stack direction="row" spacing={1.2}>
                        <TextField label="Mileage" type="number" value={historyForm.mileage} onChange={(event) => setHistoryForm({ ...historyForm, mileage: event.target.value })} />
                        <TextField label="Cost (USD)" type="number" value={historyForm.cost} onChange={(event) => setHistoryForm({ ...historyForm, cost: event.target.value })} />
                      </Stack>
                      <TextField label="Notes" multiline minRows={2} value={historyForm.notes} onChange={(event) => setHistoryForm({ ...historyForm, notes: event.target.value })} />
                      <Button size="small" variant="contained" onClick={addHistory} disabled={historySaving}>
                        {historySaving ? 'Saving…' : 'Add entry'}
                      </Button>
                    </Stack>
                  </Box>
                )}
                {detail?.history?.length ? (
                  <Stack spacing={1.2}>
                    {detail.history.map((entry) => (
                      <Box key={entry.id}>
                        <Stack direction="row" justifyContent="space-between" alignItems="center">
                          <Typography sx={{ fontSize: 12.3, fontWeight: 600 }}>{titleize(entry.event)}</Typography>
                          <Typography sx={{ fontSize: 10.5, color: 'text.secondary' }}>{dateShort(entry.created_at)}</Typography>
                        </Stack>
                        {entry.notes && <Typography sx={{ fontSize: 11.5, color: 'text.secondary' }}>{entry.notes}</Typography>}
                        <Typography sx={{ fontSize: 10.5, color: 'text.secondary' }}>
                          {entry.mileage ? `${Number(entry.mileage).toLocaleString()} mi` : ''}{entry.cost ? ` · ${money2(entry.cost)}` : ''}
                        </Typography>
                      </Box>
                    ))}
                  </Stack>
                ) : (
                  <Typography sx={{ fontSize: 12.2, color: 'text.secondary' }}>No history recorded yet.</Typography>
                )}
              </AdminCard>

              <AdminCard title="Reservations" subtitle="Most recent bookings for this vehicle">
                {detail?.reservations?.length ? (
                  <Stack spacing={1.2}>
                    {detail.reservations.map((reservation) => (
                      <Stack key={reservation.id} direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
                        <Box sx={{ minWidth: 0 }}>
                          <Typography sx={{ fontSize: 12.2, fontWeight: 600 }}>{reservation.reference}</Typography>
                          <Typography sx={{ fontSize: 10.5, color: 'text.secondary' }}>{reservation.full_name} · {dateShort(reservation.pickup_at)}</Typography>
                        </Box>
                        <StatusChip status={reservation.status} />
                      </Stack>
                    ))}
                  </Stack>
                ) : (
                  <Typography sx={{ fontSize: 12.2, color: 'text.secondary' }}>No reservations yet.</Typography>
                )}
              </AdminCard>
            </>
          )}
        </Stack>
      </Box>

      <ConfirmDialog
        open={archiveOpen}
        onClose={() => setArchiveOpen(false)}
        onConfirm={archive}
        title="Archive this vehicle?"
        text="It will disappear from public listings. History and reservations stay intact."
        confirmLabel="Archive"
        destructive
      />
    </AdminPage>
  );
}
