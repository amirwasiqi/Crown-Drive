import { useEffect, useRef, useState } from 'react';
import {
  Box, Button, InputAdornment, MenuItem, Stack, TextField, Typography,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import AddIcon from '@mui/icons-material/Add';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import { Link } from 'react-router-dom';
import AdminPage from '../../components/admin/AdminPage';
import AdminDialog from '../../components/admin/AdminDialog';
import useAdminList from '../../components/admin/useAdminList';
import { LISTING_STATUSES, VEHICLE_CONDITIONS } from '../../components/admin/options';
import DataTable from '../../components/ui/DataTable';
import SmartImage from '../../components/ui/SmartImage';
import { StatusChip, useDocumentTitle } from '../../components/ui/Common';
import { api, apiError } from '../../lib/api';
import { dateShort, money2, titleize, vehicleName } from '../../lib/format';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const emptyForm = () => ({ vehicleId: '', price: '', marketPrice: '', condition: 'new', description: '', status: 'active' });

export default function AdminSalesListings() {
  useDocumentTitle('Sales listings');
  const { can } = useAuth();
  const toast = useToast();
  const list = useAdminList('/admin/sales/listings', { initialParams: { search: '', status: '' } });

  const [search, setSearch] = useState('');
  const firstRender = useRef(true);
  const [vehicles, setVehicles] = useState([]);
  const [target, setTarget] = useState(null);
  const [form, setForm] = useState(emptyForm());
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/admin/vehicles', { params: { limit: 100, mode: 'all' } })
      .then((res) => setVehicles(res.data.data || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (firstRender.current) { firstRender.current = false; return undefined; }
    const timer = setTimeout(() => list.update({ search }), 320);
    return () => clearTimeout(timer);
  }, [search, list.update]);

  const openCreate = () => {
    setTarget('new');
    setForm(emptyForm());
  };

  const openEdit = (row) => {
    setTarget(row);
    setForm({
      vehicleId: row.vehicle_id,
      price: row.price ?? '',
      marketPrice: row.market_price ?? '',
      condition: row.condition || 'new',
      description: row.description || '',
      status: row.status || 'active',
    });
  };

  const submit = async () => {
    if (!form.price || Number(form.price) <= 0) {
      toast.error('Enter a positive asking price.');
      return;
    }
    if (target === 'new' && !form.vehicleId) {
      toast.error('Choose a vehicle to list.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        price: Number(form.price),
        marketPrice: form.marketPrice === '' ? null : Number(form.marketPrice),
        condition: form.condition,
        description: form.description || undefined,
        status: form.status,
      };
      if (target === 'new') {
        await api.post('/admin/sales/listings', { ...payload, vehicleId: form.vehicleId });
        toast.success('Vehicle listed for sale.');
      } else {
        await api.patch(`/admin/sales/listings/${target.id}`, payload);
        toast.success('Listing updated.');
      }
      setTarget(null);
      list.reload();
    } catch (err) {
      toast.error(apiError(err, 'We could not save this listing.'));
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    {
      key: 'vehicle',
      label: 'Vehicle',
      render: (row) => (
        <Stack direction="row" spacing={1.4} alignItems="center">
          <Box sx={{ width: 58, borderRadius: '7px', overflow: 'hidden', flexShrink: 0 }}>
            <SmartImage src={row.main_image} alt={vehicleName(row)} ratio="16/10" seed={row.make?.length || 0} />
          </Box>
          <Box sx={{ minWidth: 0 }}>
            <Typography noWrap sx={{ fontSize: 13, fontWeight: 600 }}>{vehicleName(row)}</Typography>
            <Typography sx={{ fontSize: 10.7, color: 'text.secondary' }}>{row.category} · {row.branch_name || 'Unassigned'}</Typography>
          </Box>
        </Stack>
      ),
    },
    { key: 'condition', label: 'Condition', render: (row) => <Typography sx={{ fontSize: 12, textTransform: 'capitalize' }}>{row.condition}</Typography> },
    {
      key: 'price',
      label: 'Asking price',
      align: 'right',
      render: (row) => (
        <Box sx={{ textAlign: 'right' }}>
          <Typography sx={{ fontSize: 12.6, color: '#E6CD8A', fontWeight: 600 }}>{money2(row.price)}</Typography>
          {row.market_price && <Typography sx={{ fontSize: 10.4, color: 'text.secondary' }}>market {money2(row.market_price)}</Typography>}
        </Box>
      ),
    },
    { key: 'status', label: 'Status', render: (row) => <StatusChip status={row.status} /> },
    { key: 'updated_at', label: 'Updated', render: (row) => <Typography sx={{ fontSize: 12 }}>{dateShort(row.updated_at)}</Typography> },
    {
      key: 'actions',
      label: '',
      align: 'right',
      render: (row) => (
        <Stack direction="row" spacing={0.4} justifyContent="flex-end" onClick={(event) => event.stopPropagation()}>
          {can('sales:write') && (
            <Button size="small" startIcon={<EditOutlinedIcon sx={{ fontSize: 14 }} />} onClick={() => openEdit(row)} sx={{ fontSize: 11.5 }}>
              Edit
            </Button>
          )}
          <Button size="small" component={Link} to={`/admin/vehicles/${row.vehicle_id}`} sx={{ fontSize: 11.5 }}>
            Vehicle
          </Button>
        </Stack>
      ),
    },
  ];

  return (
    <AdminPage
      eyebrow="Sales"
      title="Listings"
      text="The vehicles currently offered for sale, their asking prices and showroom status."
      actions={can('sales:write') && (
        <Button variant="contained" startIcon={<AddIcon sx={{ fontSize: 17 }} />} onClick={openCreate}>List a vehicle</Button>
      )}
    >
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.4} sx={{ mb: 2.2 }}>
        <TextField
          placeholder="Search make or model"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          sx={{ flex: 1, minWidth: 220 }}
          InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon sx={{ fontSize: 18, color: 'text.secondary' }} /></InputAdornment> }}
        />
        <TextField select label="Status" value={list.params.status} onChange={(event) => list.update({ status: event.target.value })} sx={{ minWidth: 160 }}>
          <MenuItem value="">All statuses</MenuItem>
          {LISTING_STATUSES.map((status) => <MenuItem key={status} value={status}>{titleize(status)}</MenuItem>)}
        </TextField>
      </Stack>

      <DataTable
        columns={columns}
        rows={list.rows}
        loading={list.loading}
        page={list.meta.page}
        pages={list.meta.pages}
        total={list.meta.total}
        onPageChange={list.setPage}
        onRowClick={can('sales:write') ? openEdit : undefined}
        emptyTitle="No sale listings"
        emptyText="List a vehicle to make it available in the sales showroom."
        minWidth={900}
      />

      <AdminDialog
        open={Boolean(target)}
        onClose={() => setTarget(null)}
        title={target === 'new' ? 'List a vehicle for sale' : 'Edit listing'}
        subtitle="Pricing changes are reflected on the public sales page immediately."
        actions={(
          <>
            <Button onClick={() => setTarget(null)} disabled={saving}>Cancel</Button>
            <Button variant="contained" onClick={submit} disabled={saving}>{saving ? 'Saving…' : 'Save listing'}</Button>
          </>
        )}
      >
        <Stack spacing={2}>
          {target === 'new' && (
            <TextField select label="Vehicle" value={form.vehicleId} onChange={(event) => setForm({ ...form, vehicleId: event.target.value })}>
              {vehicles.map((vehicle) => (
                <MenuItem key={vehicle.id} value={vehicle.id}>{vehicleName(vehicle)} · {vehicle.plate || 'no plate'}</MenuItem>
              ))}
            </TextField>
          )}
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.4}>
            <TextField label="Asking price (USD)" type="number" value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} fullWidth />
            <TextField label="Market price (USD)" type="number" value={form.marketPrice} onChange={(event) => setForm({ ...form, marketPrice: event.target.value })} fullWidth />
          </Stack>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.4}>
            <TextField select label="Condition" value={form.condition} onChange={(event) => setForm({ ...form, condition: event.target.value })} fullWidth>
              {VEHICLE_CONDITIONS.map((condition) => <MenuItem key={condition} value={condition}>{titleize(condition)}</MenuItem>)}
            </TextField>
            <TextField select label="Status" value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })} fullWidth>
              {LISTING_STATUSES.map((status) => <MenuItem key={status} value={status}>{titleize(status)}</MenuItem>)}
            </TextField>
          </Stack>
          <TextField label="Description" multiline minRows={3} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} />
        </Stack>
      </AdminDialog>
    </AdminPage>
  );
}
