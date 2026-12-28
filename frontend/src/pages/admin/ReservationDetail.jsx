import { useEffect, useState } from 'react';
import {
  Box, Button, Divider, MenuItem, Skeleton, Stack, TextField, Typography,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import SaveIcon from '@mui/icons-material/Save';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import AssignmentTurnedInIcon from '@mui/icons-material/AssignmentTurnedIn';
import { Link, useParams } from 'react-router-dom';
import AdminPage from '../../components/admin/AdminPage';
import AdminCard from '../../components/admin/AdminCard';
import AdminDialog from '../../components/admin/AdminDialog';
import { RESERVATION_STATUSES } from '../../components/admin/options';
import SmartImage from '../../components/ui/SmartImage';
import { EmptyState, PriceRow, StatusChip, useDocumentTitle } from '../../components/ui/Common';
import { api, apiError } from '../../lib/api';
import { dateShort, dateTime, money2, titleize, toInputDateTime, vehicleName } from '../../lib/format';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function AdminReservationDetail() {
  const { id } = useParams();
  useDocumentTitle('Reservation detail');
  const { can } = useAuth();
  const toast = useToast();

  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ status: '', adminNotes: '', pickupAt: '', returnAt: '' });
  const [inspectionOpen, setInspectionOpen] = useState(false);
  const [inspection, setInspection] = useState({ type: 'pickup', mileage: '', fuelLevel: '100', notes: '' });
  const [inspectionSaving, setInspectionSaving] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const load = (quiet = false) => {
    if (!quiet) setLoading(true);
    api.get(`/admin/reservations/${id}`)
      .then((res) => {
        const payload = res.data.data;
        setDetail(payload);
        const reservation = payload.reservation || {};
        setForm({
          status: reservation.status || 'requested',
          adminNotes: reservation.admin_notes || '',
          pickupAt: toInputDateTime(reservation.pickup_at),
          returnAt: toInputDateTime(reservation.return_at),
        });
      })
      .catch((err) => toast.error(apiError(err, 'We could not load this reservation.')))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [id]);

  const save = async () => {
    setSaving(true);
    try {
      const payload = {
        status: form.status,
        adminNotes: form.adminNotes,
      };
      if (form.pickupAt) payload.pickupAt = new Date(form.pickupAt).toISOString();
      if (form.returnAt) payload.returnAt = new Date(form.returnAt).toISOString();
      const res = await api.patch(`/admin/reservations/${id}`, payload);
      setDetail((prev) => ({ ...prev, reservation: { ...prev.reservation, ...res.data.data.reservation } }));
      toast.success('Reservation updated.');
    } catch (err) {
      toast.error(apiError(err, 'We could not update this reservation.'));
    } finally {
      setSaving(false);
    }
  };

  const addInspection = async () => {
    if (inspection.mileage === '') {
      toast.error('Enter the odometer reading.');
      return;
    }
    setInspectionSaving(true);
    try {
      await api.post(`/admin/reservations/${id}/inspections`, {
        type: inspection.type,
        mileage: Number(inspection.mileage),
        fuelLevel: Number(inspection.fuelLevel) || 0,
        damage: [],
        notes: inspection.notes || undefined,
      });
      toast.success(`${titleize(inspection.type)} inspection recorded.`);
      setInspectionOpen(false);
      setInspection({ type: 'pickup', mileage: '', fuelLevel: '100', notes: '' });
      load(true);
    } catch (err) {
      toast.error(apiError(err, 'We could not record this inspection.'));
    } finally {
      setInspectionSaving(false);
    }
  };

  const downloadContract = async () => {
    setDownloading(true);
    try {
      const res = await api.get(`/admin/reservations/${id}/contract.pdf`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `${detail?.reservation?.reference || 'rental'}.pdf`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30_000);
    } catch (err) {
      toast.error(apiError(err, 'We could not generate the contract PDF.'));
    } finally {
      setDownloading(false);
    }
  };

  if (loading) {
    return (
      <AdminPage eyebrow="Operations" title="Reservation" actions={<Button component={Link} to="/admin/reservations" startIcon={<ArrowBackIcon />}>Back</Button>}>
        <Skeleton variant="rounded" height={520} sx={{ bgcolor: 'rgba(255,255,255,0.04)' }} />
      </AdminPage>
    );
  }

  if (!detail?.reservation) {
    return (
      <AdminPage eyebrow="Operations" title="Reservation">
        <EmptyState title="Reservation not found" text="It may have been removed." action={<Button component={Link} to="/admin/reservations" variant="contained">Back to reservations</Button>} />
      </AdminPage>
    );
  }

  const r = detail.reservation;
  const driver = detail.driver;

  return (
    <AdminPage
      eyebrow={`Reservation ${r.reference}`}
      title={vehicleName(r)}
      text={`${r.customer_name} · ${r.pickup_branch_name || 'Unassigned branch'} · ${r.days} rental days`}
      actions={(
        <>
          <Button component={Link} to="/admin/reservations" size="small" variant="text" startIcon={<ArrowBackIcon sx={{ fontSize: 16 }} />}>Reservations</Button>
          {can('contracts:manage') && (
            <Button size="small" variant="outlined" startIcon={<PictureAsPdfIcon sx={{ fontSize: 16 }} />} onClick={downloadContract} disabled={downloading}>
              {downloading ? 'Preparing…' : 'Contract PDF'}
            </Button>
          )}
          {can('inspections:manage') && (
            <Button size="small" variant="outlined" startIcon={<AssignmentTurnedInIcon sx={{ fontSize: 16 }} />} onClick={() => setInspectionOpen(true)}>
              Add inspection
            </Button>
          )}
          {can('reservations:write') && (
            <Button size="small" variant="contained" startIcon={<SaveIcon sx={{ fontSize: 16 }} />} onClick={save} disabled={saving}>
              {saving ? 'Saving…' : 'Save'}
            </Button>
          )}
        </>
      )}
    >
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', xl: '1.6fr 1fr' }, gap: { xs: 2, md: 2.4 } }}>
        <Stack spacing={{ xs: 2, md: 2.4 }}>
          <AdminCard
            title="Operational status"
            subtitle="Changing status notifies the customer and updates vehicle availability."
          >
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
              <TextField select label="Reservation status" value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })} disabled={!can('reservations:write')}>
                {RESERVATION_STATUSES.map((status) => <MenuItem key={status} value={status}>{titleize(status)}</MenuItem>)}
              </TextField>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <StatusChip status={r.status} />
              </Box>
              <TextField
                label="Pickup" type="datetime-local" value={form.pickupAt}
                onChange={(event) => setForm({ ...form, pickupAt: event.target.value })}
                InputLabelProps={{ shrink: true }} disabled={!can('reservations:write')}
              />
              <TextField
                label="Return" type="datetime-local" value={form.returnAt}
                onChange={(event) => setForm({ ...form, returnAt: event.target.value })}
                InputLabelProps={{ shrink: true }} disabled={!can('reservations:write')}
              />
              <TextField
                label="Internal notes" multiline minRows={2} value={form.adminNotes}
                onChange={(event) => setForm({ ...form, adminNotes: event.target.value })}
                helperText="Visible to staff only."
                sx={{ gridColumn: { sm: 'span 2' } }} disabled={!can('reservations:write')}
              />
            </Box>
            {r.cancellation_reason && (
              <Typography sx={{ fontSize: 12, color: 'error.main', mt: 1.6 }}>
                Cancellation reason: {r.cancellation_reason}
              </Typography>
            )}
          </AdminCard>

          <AdminCard title="Customer & delivery">
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: { xs: 1.4, sm: 2.4 } }}>
              <Box>
                <Typography sx={{ fontSize: 10.5, letterSpacing: '0.16em', textTransform: 'uppercase', color: 'text.secondary' }}>Customer</Typography>
                <Typography sx={{ fontSize: 13.5, fontWeight: 600, mt: 0.4 }}>{r.customer_name}</Typography>
                <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>{r.customer_email}</Typography>
                <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>{r.customer_phone || 'No phone'}</Typography>
              </Box>
              <Box>
                <Typography sx={{ fontSize: 10.5, letterSpacing: '0.16em', textTransform: 'uppercase', color: 'text.secondary' }}>Fulfilment</Typography>
                <Typography sx={{ fontSize: 12.4, mt: 0.4 }}>{titleize(r.delivery_type || 'pickup')}</Typography>
                <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>Pickup: {r.pickup_branch_name || '—'}</Typography>
                <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>Return: {r.return_branch_name || r.pickup_branch_name || '—'}</Typography>
                {r.delivery_address && (
                  <Typography sx={{ fontSize: 11.5, color: 'text.secondary', mt: 0.4 }}>
                    {typeof r.delivery_address === 'object'
                      ? Object.values(r.delivery_address).filter(Boolean).join(', ')
                      : r.delivery_address}
                  </Typography>
                )}
              </Box>
            </Box>
            {r.notes && (
              <Box sx={{ mt: 2, p: 1.4, borderRadius: '8px', bgcolor: 'rgba(255,255,255,0.02)', border: '1px solid rgba(200,162,74,0.1)' }}>
                <Typography sx={{ fontSize: 10.5, letterSpacing: '0.16em', textTransform: 'uppercase', color: 'text.secondary' }}>Customer notes</Typography>
                <Typography sx={{ fontSize: 12.2, mt: 0.4, whiteSpace: 'pre-wrap' }}>{r.notes}</Typography>
              </Box>
            )}
          </AdminCard>

          <AdminCard title="Pricing">
            <PriceRow label={`Rental subtotal (${r.days} days)`} value={money2(r.subtotal)} />
            {Number(r.extras_total) > 0 && <PriceRow label="Extras" value={money2(r.extras_total)} />}
            {Number(r.insurance_total) > 0 && <PriceRow label="Insurance" value={money2(r.insurance_total)} />}
            {Number(r.delivery_fee) > 0 && <PriceRow label="Delivery" value={money2(r.delivery_fee)} />}
            {Number(r.discount) > 0 && <PriceRow label="Discount" value={`− ${money2(r.discount)}`} />}
            <PriceRow label="Tax" value={money2(r.tax)} />
            <Divider sx={{ borderColor: 'rgba(200,162,74,0.1)', my: 0.6 }} />
            <PriceRow label="Total" value={money2(r.total)} strong accent />
            <PriceRow label="Deposit" value={money2(r.deposit)} />
            <PriceRow label="Amount paid" value={money2(r.amount_paid)} />
            <PriceRow label="Balance due" value={money2(r.balance_due)} strong />
            {r.pricing?.daily_rate && (
              <Typography sx={{ fontSize: 10.8, color: 'text.secondary', mt: 1 }}>
                Daily rate {money2(r.pricing.daily_rate)} · created {dateTime(r.created_at)}
              </Typography>
            )}
          </AdminCard>
        </Stack>

        <Stack spacing={{ xs: 2, md: 2.4 }}>
          <AdminCard title="Vehicle">
            <Box sx={{ borderRadius: '10px', overflow: 'hidden', mb: 1.4 }}>
              <SmartImage src={r.main_image} alt={vehicleName(r)} ratio="16/10" />
            </Box>
            <Typography sx={{ fontSize: 15, fontWeight: 600 }}>{vehicleName(r)}</Typography>
            <Typography sx={{ fontSize: 11.5, color: 'text.secondary' }}>{r.plate || 'No plate'}</Typography>
            {r.vehicle_slug && (
              <Button component={Link} to={`/vehicles/${r.vehicle_slug}`} size="small" sx={{ mt: 1, px: 0 }}>View public listing</Button>
            )}
          </AdminCard>

          <AdminCard title="Driver">
            {driver ? (
              <Stack spacing={0.6}>
                <Stack direction="row" justifyContent="space-between" alignItems="center">
                  <Typography sx={{ fontSize: 13, fontWeight: 600 }}>{driver.full_name}</Typography>
                  <StatusChip status={driver.status} />
                </Stack>
                <Typography sx={{ fontSize: 11.5, color: 'text.secondary' }}>{driver.email}</Typography>
                <Typography sx={{ fontSize: 11.5, color: 'text.secondary' }}>Licence: {driver.license_number || '—'}</Typography>
                <Typography sx={{ fontSize: 11.5, color: 'text.secondary' }}>Region: {driver.license_region || '—'}</Typography>
                <Typography sx={{ fontSize: 11.5, color: 'text.secondary' }}>
                  Expires: {driver.license_expires_at ? dateShort(driver.license_expires_at) : '—'}
                </Typography>
                <Button component={Link} to="/admin/drivers" size="small" sx={{ alignSelf: 'flex-start', mt: 0.6, px: 0 }}>
                  Open verification
                </Button>
              </Stack>
            ) : (
              <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>
                No driver profile on file. Collect licence details at pickup.
              </Typography>
            )}
          </AdminCard>

          <AdminCard title="Payments">
            {detail.payments?.length ? (
              <Stack spacing={1.1} divider={<Divider sx={{ borderColor: 'rgba(200,162,74,0.08)' }} />}>
                {detail.payments.map((payment) => (
                  <Stack key={payment.id} direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
                    <Box sx={{ minWidth: 0 }}>
                      <Typography sx={{ fontSize: 12, fontFamily: 'monospace' }}>{payment.reference}</Typography>
                      <Typography sx={{ fontSize: 10.5, color: 'text.secondary' }}>{titleize(payment.purpose)} · {titleize(payment.provider)}</Typography>
                    </Box>
                    <Stack alignItems="flex-end" spacing={0.2}>
                      <StatusChip status={payment.status} />
                      <Typography sx={{ fontSize: 11.5, color: '#E6CD8A' }}>{money2(payment.amount)}</Typography>
                    </Stack>
                  </Stack>
                ))}
              </Stack>
            ) : <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>No payments recorded.</Typography>}
          </AdminCard>

          <AdminCard title="Inspections">
            {detail.inspections?.length ? (
              <Stack spacing={1.2}>
                {detail.inspections.map((item) => (
                  <Box key={item.id}>
                    <Stack direction="row" justifyContent="space-between">
                      <Typography sx={{ fontSize: 12.3, fontWeight: 600, textTransform: 'capitalize' }}>{item.type}</Typography>
                      <Typography sx={{ fontSize: 10.6, color: 'text.secondary' }}>{dateTime(item.created_at)}</Typography>
                    </Stack>
                    <Typography sx={{ fontSize: 11.5, color: 'text.secondary' }}>
                      {Number(item.mileage).toLocaleString()} mi · fuel {item.fuel_level}%
                    </Typography>
                    {item.notes && <Typography sx={{ fontSize: 11.5, color: 'text.secondary' }}>{item.notes}</Typography>}
                  </Box>
                ))}
              </Stack>
            ) : <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>No inspections yet.</Typography>}
          </AdminCard>

          <AdminCard title="Contract">
            {detail.contracts?.length ? (
              <Stack spacing={1}>
                {detail.contracts.map((contract) => (
                  <Box key={contract.id}>
                    <Typography sx={{ fontSize: 12.3, fontWeight: 600 }}>{contract.number}</Typography>
                    <Typography sx={{ fontSize: 10.8, color: 'text.secondary' }}>
                      Terms {contract.terms_version} · {contract.status} · {dateShort(contract.created_at)}
                    </Typography>
                  </Box>
                ))}
              </Stack>
            ) : (
              <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>
                No contract generated yet. Use “Contract PDF” to create one on demand.
              </Typography>
            )}
          </AdminCard>
        </Stack>
      </Box>

      <AdminDialog
        open={inspectionOpen}
        onClose={() => setInspectionOpen(false)}
        title="Record an inspection"
        subtitle="A pickup inspection starts the rental. A return inspection completes it."
        actions={(
          <>
            <Button onClick={() => setInspectionOpen(false)} disabled={inspectionSaving}>Cancel</Button>
            <Button variant="contained" onClick={addInspection} disabled={inspectionSaving}>
              {inspectionSaving ? 'Recording…' : 'Record inspection'}
            </Button>
          </>
        )}
      >
        <Stack spacing={2}>
          <TextField select label="Type" value={inspection.type} onChange={(event) => setInspection({ ...inspection, type: event.target.value })}>
            <MenuItem value="pickup">Pickup</MenuItem>
            <MenuItem value="return">Return</MenuItem>
          </TextField>
          <Stack direction="row" spacing={1.4}>
            <TextField label="Odometer (mi)" type="number" value={inspection.mileage} onChange={(event) => setInspection({ ...inspection, mileage: event.target.value })} fullWidth />
            <TextField label="Fuel level (%)" type="number" value={inspection.fuelLevel} onChange={(event) => setInspection({ ...inspection, fuelLevel: event.target.value })} fullWidth />
          </Stack>
          <TextField label="Notes / damage summary" multiline minRows={2} value={inspection.notes} onChange={(event) => setInspection({ ...inspection, notes: event.target.value })} />
        </Stack>
      </AdminDialog>
    </AdminPage>
  );
}
