import { useEffect, useRef, useState } from 'react';
import {
  Box, Button, InputAdornment, MenuItem, Stack, TextField, Typography,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import { useNavigate } from 'react-router-dom';
import AdminPage from '../../components/admin/AdminPage';
import useAdminList from '../../components/admin/useAdminList';
import { RESERVATION_STATUSES } from '../../components/admin/options';
import DataTable from '../../components/ui/DataTable';
import { StatusChip, useDocumentTitle } from '../../components/ui/Common';
import { api } from '../../lib/api';
import { dateShort, money2, titleize, vehicleName } from '../../lib/format';

export default function AdminReservations() {
  useDocumentTitle('Reservations');
  const navigate = useNavigate();
  const list = useAdminList('/admin/reservations', { initialParams: { search: '', status: '', branch: '' } });

  const [search, setSearch] = useState('');
  const firstRender = useRef(true);
  const [branches, setBranches] = useState([]);

  useEffect(() => {
    api.get('/admin/branches').then((res) => setBranches(res.data.data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    if (firstRender.current) { firstRender.current = false; return undefined; }
    const timer = setTimeout(() => list.update({ search }), 320);
    return () => clearTimeout(timer);
  }, [search, list.update]);

  const columns = [
    {
      key: 'reference',
      label: 'Reference',
      render: (row) => (
        <Box>
          <Typography sx={{ fontSize: 12.4, fontWeight: 600, fontFamily: 'monospace' }}>{row.reference}</Typography>
          <Typography sx={{ fontSize: 10.6, color: 'text.secondary' }}>{dateShort(row.created_at)}</Typography>
        </Box>
      ),
    },
    {
      key: 'customer_name',
      label: 'Customer',
      render: (row) => (
        <Box>
          <Typography sx={{ fontSize: 12.4 }}>{row.customer_name}</Typography>
          <Typography sx={{ fontSize: 10.6, color: 'text.secondary' }}>{row.customer_email}</Typography>
        </Box>
      ),
    },
    {
      key: 'vehicle',
      label: 'Vehicle',
      render: (row) => (
        <Box>
          <Typography sx={{ fontSize: 12.2 }}>{vehicleName(row)}</Typography>
          <Typography sx={{ fontSize: 10.6, color: 'text.secondary' }}>{row.plate || 'No plate'}</Typography>
        </Box>
      ),
    },
    {
      key: 'dates',
      label: 'Pickup → return',
      render: (row) => (
        <Box>
          <Typography sx={{ fontSize: 12 }}>{dateShort(row.pickup_at)}</Typography>
          <Typography sx={{ fontSize: 10.6, color: 'text.secondary' }}>{dateShort(row.return_at)} · {row.days} days</Typography>
        </Box>
      ),
    },
    {
      key: 'total',
      label: 'Total',
      align: 'right',
      render: (row) => (
        <Box sx={{ textAlign: 'right' }}>
          <Typography sx={{ fontSize: 12.6, color: '#E6CD8A', fontWeight: 600 }}>{money2(row.total)}</Typography>
          {Number(row.balance_due) > 0 && (
            <Typography sx={{ fontSize: 10.4, color: 'warning.main' }}>{money2(row.balance_due)} due</Typography>
          )}
        </Box>
      ),
    },
    { key: 'status', label: 'Status', render: (row) => <StatusChip status={row.status} /> },
    { key: 'pickup_branch_name', label: 'Branch', render: (row) => <Typography sx={{ fontSize: 11.8 }}>{row.pickup_branch_name || '—'}</Typography> },
    {
      key: 'actions',
      label: '',
      align: 'right',
      render: (row) => (
        <Button
          size="small"
          endIcon={<ArrowForwardIcon sx={{ fontSize: 14 }} />}
          onClick={(event) => { event.stopPropagation(); navigate(`/admin/reservations/${row.id}`); }}
          sx={{ fontSize: 11.5 }}
        >
          Open
        </Button>
      ),
    },
  ];

  return (
    <AdminPage
      eyebrow="Operations"
      title="Reservations"
      text="Every rental booking with payment status, branch and the full operational timeline."
    >
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.4} sx={{ mb: 2.2 }}>
        <TextField
          placeholder="Search reference, customer or vehicle"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          sx={{ flex: 1, minWidth: 220 }}
          InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon sx={{ fontSize: 18, color: 'text.secondary' }} /></InputAdornment> }}
        />
        <TextField select label="Status" value={list.params.status} onChange={(event) => list.update({ status: event.target.value })} sx={{ minWidth: 180 }}>
          <MenuItem value="">All statuses</MenuItem>
          {RESERVATION_STATUSES.map((status) => <MenuItem key={status} value={status}>{titleize(status)}</MenuItem>)}
        </TextField>
        <TextField select label="Pickup branch" value={list.params.branch} onChange={(event) => list.update({ branch: event.target.value })} sx={{ minWidth: 180 }}>
          <MenuItem value="">All branches</MenuItem>
          {branches.map((branch) => <MenuItem key={branch.id} value={branch.id}>{branch.name}</MenuItem>)}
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
        onRowClick={(row) => navigate(`/admin/reservations/${row.id}`)}
        emptyTitle="No reservations match"
        emptyText="Adjust the filters to see more bookings."
        minWidth={1080}
      />
    </AdminPage>
  );
}
