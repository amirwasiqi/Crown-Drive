import { useEffect, useState } from 'react';
import {
  Box, Button, MenuItem, Stack, TextField, Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import SwapHorizIcon from '@mui/icons-material/SwapHoriz';
import { Link } from 'react-router-dom';
import AdminPage from '../../components/admin/AdminPage';
import AdminDialog from '../../components/admin/AdminDialog';
import useAdminList from '../../components/admin/useAdminList';
import { TRANSFER_STATUSES } from '../../components/admin/options';
import DataTable from '../../components/ui/DataTable';
import { StatusChip, useDocumentTitle } from '../../components/ui/Common';
import { api, apiError } from '../../lib/api';
import { dateShort, titleize, vehicleName } from '../../lib/format';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const EMPTY = { vehicleId: '', toBranchId: '', notes: '' };

export default function AdminTransfers() {
  useDocumentTitle('Transfers & yard');
  const { can } = useAuth();
  const toast = useToast();
  const list = useAdminList('/admin/transfers');

  const [branches, setBranches] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [updating, setUpdating] = useState(null);

  useEffect(() => {
    api.get('/admin/branches').then((res) => setBranches(res.data.data || [])).catch(() => {});
    api.get('/admin/vehicles', { params: { limit: 100, mode: 'all' } })
      .then((res) => setVehicles(res.data.data || []))
      .catch(() => {});
  }, []);

  const create = async () => {
    if (!form.vehicleId || !form.toBranchId) {
      toast.error('Choose a vehicle and a destination branch.');
      return;
    }
    setSaving(true);
    try {
      await api.post('/admin/transfers', { vehicleId: form.vehicleId, toBranchId: form.toBranchId, notes: form.notes || undefined });
      toast.success('Transfer requested.');
      setOpen(false);
      setForm(EMPTY);
      list.reload();
    } catch (err) {
      toast.error(apiError(err, 'We could not create this transfer.'));
    } finally {
      setSaving(false);
    }
  };

  const changeStatus = async (row, status) => {
    setUpdating(row.id);
    try {
      await api.patch(`/admin/transfers/${row.id}`, { status });
      toast.success(`Transfer marked ${status.replace(/_/g, ' ')}.`);
      list.reload();
    } catch (err) {
      toast.error(apiError(err, 'We could not update this transfer.'));
    } finally {
      setUpdating(null);
    }
  };

  const columns = [
    {
      key: 'vehicle',
      label: 'Vehicle',
      render: (row) => (
        <Box>
          <Typography sx={{ fontSize: 12.8, fontWeight: 600 }}>{vehicleName(row)}</Typography>
          <Typography sx={{ fontSize: 10.8, color: 'text.secondary' }}>{row.plate || 'No plate'}</Typography>
        </Box>
      ),
    },
    {
      key: 'route',
      label: 'Route',
      render: (row) => (
        <Stack direction="row" spacing={0.8} alignItems="center">
          <Typography sx={{ fontSize: 12 }}>{row.from_branch || 'Unassigned'}</Typography>
          <SwapHorizIcon sx={{ fontSize: 15, color: 'gold' }} />
          <Typography sx={{ fontSize: 12, color: '#E6CD8A' }}>{row.to_branch || '—'}</Typography>
        </Stack>
      ),
    },
    { key: 'requested_by_name', label: 'Requested by', render: (row) => <Typography sx={{ fontSize: 12 }}>{row.requested_by_name || '—'}</Typography> },
    { key: 'created_at', label: 'Requested', render: (row) => <Typography sx={{ fontSize: 12 }}>{dateShort(row.created_at)}</Typography> },
    { key: 'status', label: 'Status', render: (row) => <StatusChip status={row.status} /> },
    {
      key: 'update',
      label: 'Update',
      align: 'right',
      render: (row) => (
        <TextField
          select
          size="small"
          value={row.status}
          disabled={updating === row.id || row.status === 'completed' || row.status === 'cancelled'}
          onChange={(event) => changeStatus(row, event.target.value)}
          sx={{ minWidth: 140 }}
        >
          {TRANSFER_STATUSES.map((status) => <MenuItem key={status} value={status}>{titleize(status)}</MenuItem>)}
        </TextField>
      ),
    },
  ];

  return (
    <AdminPage
      eyebrow="Fleet"
      title="Transfers & yard"
      text="Move cars between branches, approve requests and keep an audit trail of every hand-over."
      actions={can('fleet:manage') && (
        <Button variant="contained" startIcon={<AddIcon sx={{ fontSize: 17 }} />} onClick={() => { setForm(EMPTY); setOpen(true); }}>
          Request transfer
        </Button>
      )}
    >
      <DataTable
        columns={columns}
        rows={list.rows}
        loading={list.loading}
        total={list.rows.length}
        emptyTitle="No transfers yet"
        emptyText="Request a transfer to move a vehicle between branches."
        minWidth={980}
      />

      <AdminDialog
        open={open}
        onClose={() => setOpen(false)}
        title="Request a vehicle transfer"
        subtitle="The vehicle is moved when the transfer is marked completed."
        actions={(
          <>
            <Button onClick={() => setOpen(false)} disabled={saving}>Cancel</Button>
            <Button variant="contained" onClick={create} disabled={saving}>{saving ? 'Requesting…' : 'Request transfer'}</Button>
          </>
        )}
      >
        <Stack spacing={2}>
          <TextField select label="Vehicle" value={form.vehicleId} onChange={(event) => setForm({ ...form, vehicleId: event.target.value })}>
            {vehicles.map((vehicle) => (
              <MenuItem key={vehicle.id} value={vehicle.id}>
                {vehicleName(vehicle)} · {vehicle.plate || 'no plate'}{vehicle.branch_name ? ` · ${vehicle.branch_name}` : ''}
              </MenuItem>
            ))}
          </TextField>
          <TextField select label="Destination branch" value={form.toBranchId} onChange={(event) => setForm({ ...form, toBranchId: event.target.value })}>
            {branches.map((branch) => <MenuItem key={branch.id} value={branch.id}>{branch.name} · {branch.city}, {branch.state}</MenuItem>)}
          </TextField>
          <TextField label="Notes" multiline minRows={2} value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} />
          <Button component={Link} to="/admin/vehicles" size="small" variant="text" sx={{ alignSelf: 'flex-start' }}>
            Manage the fleet
          </Button>
        </Stack>
      </AdminDialog>
    </AdminPage>
  );
}
