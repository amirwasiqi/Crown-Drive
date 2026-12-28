import { useEffect, useState } from 'react';
import {
  Box, Button, Chip, IconButton, MenuItem, Skeleton, Stack, TextField, Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined';
import AdminPage from '../../components/admin/AdminPage';
import AdminDialog from '../../components/admin/AdminDialog';
import { BRANCH_STATUSES } from '../../components/admin/options';
import { EmptyState, useDocumentTitle } from '../../components/ui/Common';
import { api, apiError } from '../../lib/api';
import { number, titleize } from '../../lib/format';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const emptyHours = () => [
  { day: 'Mon–Fri', open: '08:00', close: '20:00' },
  { day: 'Saturday', open: '09:00', close: '18:00' },
  { day: 'Sunday', open: '10:00', close: '16:00' },
];

const emptyForm = () => ({
  name: '', address: '', city: '', state: '', zip: '', phone: '', email: '', status: 'active',
  lat: '', lng: '', managerName: '', hours: emptyHours(), rentalPolicies: '', deliveryOptions: '',
});

function formFromBranch(branch) {
  return {
    name: branch.name || '',
    address: branch.address || '',
    city: branch.city || '',
    state: branch.state || '',
    zip: branch.zip || '',
    phone: branch.phone || '',
    email: branch.email || '',
    status: branch.status || 'active',
    lat: branch.lat ?? '',
    lng: branch.lng ?? '',
    managerName: branch.manager_name || '',
    hours: Array.isArray(branch.hours) && branch.hours.length ? branch.hours : emptyHours(),
    rentalPolicies: branch.rental_policies ? JSON.stringify(branch.rental_policies, null, 2) : '',
    deliveryOptions: branch.delivery_options ? JSON.stringify(branch.delivery_options, null, 2) : '',
  };
}

export default function AdminBranches() {
  useDocumentTitle('Branches');
  const { can } = useAuth();
  const toast = useToast();

  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm());
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    api.get('/admin/branches')
      .then((res) => setBranches(res.data.data || []))
      .catch((err) => toast.error(apiError(err, 'We could not load branches.')))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const openCreate = () => { setEditing('new'); setForm(emptyForm()); setOpen(true); };
  const openEdit = (branch) => { setEditing(branch); setForm(formFromBranch(branch)); setOpen(true); };

  const set = (patch) => setForm((prev) => ({ ...prev, ...patch }));

  const updateHour = (index, patch) => {
    setForm((prev) => ({
      ...prev,
      hours: prev.hours.map((entry, i) => (i === index ? { ...entry, ...patch } : entry)),
    }));
  };

  const submit = async () => {
    if (!form.name.trim() || !form.address.trim() || !form.city.trim() || !form.state.trim() || !form.zip.trim()) {
      toast.error('Name, address, city, state and ZIP are required.');
      return;
    }
    let rentalPolicies;
    let deliveryOptions;
    try {
      rentalPolicies = form.rentalPolicies.trim() ? JSON.parse(form.rentalPolicies) : {};
      deliveryOptions = form.deliveryOptions.trim() ? JSON.parse(form.deliveryOptions) : {};
    } catch {
      toast.error('Rental policies and delivery options must be valid JSON.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        address: form.address.trim(),
        city: form.city.trim(),
        state: form.state.trim(),
        zip: form.zip.trim(),
        phone: form.phone || '',
        email: form.email || '',
        status: form.status,
        lat: form.lat === '' ? null : Number(form.lat),
        lng: form.lng === '' ? null : Number(form.lng),
        managerName: form.managerName || '',
        hours: form.hours.filter((entry) => entry.day),
        rentalPolicies,
        deliveryOptions,
      };
      if (editing === 'new') {
        await api.post('/admin/branches', payload);
        toast.success('Branch created.');
      } else {
        await api.patch(`/admin/branches/${editing.id}`, payload);
        toast.success('Branch updated.');
      }
      setOpen(false);
      load();
    } catch (err) {
      toast.error(apiError(err, 'We could not save this branch.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminPage
      eyebrow="Fleet"
      title="Branches"
      text="Every Crown Drive location with its address, staffing, opening hours and delivery radius."
      actions={can('branches:write') && (
        <Button variant="contained" startIcon={<AddIcon sx={{ fontSize: 17 }} />} onClick={openCreate}>Add branch</Button>
      )}
    >
      {loading ? (
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr', xl: 'repeat(3, 1fr)' }, gap: 2 }}>
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} variant="rounded" height={210} sx={{ bgcolor: 'rgba(255,255,255,0.04)' }} />
          ))}
        </Box>
      ) : branches.length === 0 ? (
        <EmptyState title="No branches" text="Add your first location to start taking bookings." action={<Button variant="contained" onClick={openCreate}>Add branch</Button>} />
      ) : (
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr', xl: 'repeat(3, 1fr)' }, gap: 2 }}>
          {branches.map((branch) => (
            <Box
              key={branch.id}
              sx={{
                p: 2.2, borderRadius: '14px', border: '1px solid rgba(200,162,74,0.14)',
                background: 'linear-gradient(160deg,#121212,#0b0b0b)', display: 'flex', flexDirection: 'column', gap: 1.2,
              }}
            >
              <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1}>
                <Box sx={{ minWidth: 0 }}>
                  <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 22, lineHeight: 1.2 }}>{branch.name}</Typography>
                  <Stack direction="row" alignItems="center" spacing={0.4} sx={{ color: 'text.secondary', mt: 0.3 }}>
                    <PlaceOutlinedIcon sx={{ fontSize: 14 }} />
                    <Typography sx={{ fontSize: 11.5 }}>{branch.city}, {branch.state} {branch.zip}</Typography>
                  </Stack>
                </Box>
                <Chip
                  size="small"
                  label={titleize(branch.status)}
                  sx={{
                    height: 21, fontSize: 10, textTransform: 'capitalize',
                    bgcolor: branch.status === 'active' ? 'rgba(127,183,126,0.14)' : 'rgba(224,164,88,0.14)',
                    color: branch.status === 'active' ? '#7FB77E' : 'warning.main',
                  }}
                />
              </Stack>

              <Typography sx={{ fontSize: 11.8, color: 'text.secondary' }}>{branch.address}</Typography>
              <Typography sx={{ fontSize: 11.5, color: 'text.secondary' }}>{branch.phone || 'No phone'} · {branch.email || 'No email'}</Typography>
              {branch.manager_name && (
                <Typography sx={{ fontSize: 11.5, color: 'text.secondary' }}>Manager: {branch.manager_name}</Typography>
              )}

              <Stack direction="row" spacing={2.4} sx={{ mt: 0.6 }}>
                <Box>
                  <Typography sx={{ fontSize: 18, fontFamily: '"Cormorant Garamond", serif', color: '#E6CD8A' }}>{number(branch.vehicle_count)}</Typography>
                  <Typography sx={{ fontSize: 9.8, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'text.secondary' }}>Vehicles</Typography>
                </Box>
                <Box>
                  <Typography sx={{ fontSize: 18, fontFamily: '"Cormorant Garamond", serif', color: '#E6CD8A' }}>{number(branch.reservation_count)}</Typography>
                  <Typography sx={{ fontSize: 9.8, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'text.secondary' }}>Reservations</Typography>
                </Box>
                <Box>
                  <Typography sx={{ fontSize: 18, fontFamily: '"Cormorant Garamond", serif', color: '#E6CD8A' }}>{number(branch.staff_count)}</Typography>
                  <Typography sx={{ fontSize: 9.8, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'text.secondary' }}>Staff</Typography>
                </Box>
              </Stack>

              {can('branches:write') && (
                <Button size="small" startIcon={<EditOutlinedIcon sx={{ fontSize: 15 }} />} onClick={() => openEdit(branch)} sx={{ alignSelf: 'flex-start', mt: 0.6, px: 0 }}>
                  Edit branch
                </Button>
              )}
            </Box>
          ))}
        </Box>
      )}

      <AdminDialog
        open={open}
        onClose={() => setOpen(false)}
        maxWidth="md"
        title={editing === 'new' ? 'Add a branch' : `Edit ${editing?.name || 'branch'}`}
        subtitle="Hours, policies and delivery options are stored as structured data used by booking and checkout."
        actions={(
          <>
            <Button onClick={() => setOpen(false)} disabled={saving}>Cancel</Button>
            <Button variant="contained" onClick={submit} disabled={saving}>{saving ? 'Saving…' : 'Save branch'}</Button>
          </>
        )}
      >
        <Stack spacing={2}>
          <TextField label="Branch name" required value={form.name} onChange={(event) => set({ name: event.target.value })} />
          <TextField label="Street address" required value={form.address} onChange={(event) => set({ address: event.target.value })} />
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr 1fr' }, gap: 1.4 }}>
            <TextField label="City" required value={form.city} onChange={(event) => set({ city: event.target.value })} />
            <TextField label="State" required value={form.state} onChange={(event) => set({ state: event.target.value })} />
            <TextField label="ZIP" required value={form.zip} onChange={(event) => set({ zip: event.target.value })} />
          </Box>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1.4 }}>
            <TextField label="Phone" value={form.phone} onChange={(event) => set({ phone: event.target.value })} />
            <TextField label="Email" value={form.email} onChange={(event) => set({ email: event.target.value })} />
          </Box>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr 1fr' }, gap: 1.4 }}>
            <TextField select label="Status" value={form.status} onChange={(event) => set({ status: event.target.value })}>
              {BRANCH_STATUSES.map((status) => <MenuItem key={status} value={status}>{titleize(status)}</MenuItem>)}
            </TextField>
            <TextField label="Latitude" type="number" value={form.lat} onChange={(event) => set({ lat: event.target.value })} />
            <TextField label="Longitude" type="number" value={form.lng} onChange={(event) => set({ lng: event.target.value })} />
          </Box>
          <TextField label="Manager" value={form.managerName} onChange={(event) => set({ managerName: event.target.value })} />

          <Box>
            <Typography sx={{ fontSize: 11, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'text.secondary', mb: 1 }}>Opening hours</Typography>
            <Stack spacing={1}>
              {form.hours.map((entry, index) => (
                <Stack key={index} direction={{ xs: 'column', sm: 'row' }} spacing={1}>
                  <TextField size="small" label="Day(s)" value={entry.day} onChange={(event) => updateHour(index, { day: event.target.value })} fullWidth />
                  <TextField size="small" label="Open" value={entry.open} onChange={(event) => updateHour(index, { open: event.target.value })} sx={{ maxWidth: { sm: 120 } }} />
                  <TextField size="small" label="Close" value={entry.close} onChange={(event) => updateHour(index, { close: event.target.value })} sx={{ maxWidth: { sm: 120 } }} />
                  <IconButton
                    size="small"
                    onClick={() => set({ hours: form.hours.filter((_, i) => i !== index) })}
                    sx={{ color: 'text.secondary' }}
                  >
                    <DeleteOutlineIcon fontSize="small" />
                  </IconButton>
                </Stack>
              ))}
              <Button size="small" startIcon={<AddIcon sx={{ fontSize: 15 }} />} onClick={() => set({ hours: [...form.hours, { day: '', open: '08:00', close: '20:00' }] })} sx={{ alignSelf: 'flex-start' }}>
                Add hours
              </Button>
            </Stack>
          </Box>

          <TextField
            label="Rental policies (JSON)" multiline minRows={3} value={form.rentalPolicies}
            onChange={(event) => set({ rentalPolicies: event.target.value })}
            helperText='Example: {"minAge":21,"deposit":500,"mileagePerDay":200}'
          />
          <TextField
            label="Delivery options (JSON)" multiline minRows={2} value={form.deliveryOptions}
            onChange={(event) => set({ deliveryOptions: event.target.value })}
            helperText='Example: {"enabled":true,"fee":79,"radiusMiles":35}'
          />
        </Stack>
      </AdminDialog>
    </AdminPage>
  );
}
