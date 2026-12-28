import { useEffect, useRef, useState } from 'react';
import {
  Box, Button, Chip, InputAdornment, MenuItem, Stack, TextField, Typography,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import AddIcon from '@mui/icons-material/Add';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import ArchiveOutlinedIcon from '@mui/icons-material/ArchiveOutlined';
import { Link, useNavigate } from 'react-router-dom';
import AdminPage from '../../components/admin/AdminPage';
import useAdminList from '../../components/admin/useAdminList';
import { VEHICLE_CATEGORIES, VEHICLE_STATUSES } from '../../components/admin/options';
import DataTable from '../../components/ui/DataTable';
import SmartImage from '../../components/ui/SmartImage';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import { StatusChip, useDocumentTitle } from '../../components/ui/Common';
import { api, apiError } from '../../lib/api';
import { money, titleize, vehicleName } from '../../lib/format';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function AdminVehicles() {
  useDocumentTitle('Fleet');
  const { can } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const list = useAdminList('/admin/vehicles', {
    initialParams: { search: '', status: '', mode: 'all', branch: '', category: '' },
  });

  const [search, setSearch] = useState('');
  const firstRender = useRef(true);
  const [branches, setBranches] = useState([]);
  const [archiveTarget, setArchiveTarget] = useState(null);

  useEffect(() => {
    api.get('/admin/branches')
      .then((res) => setBranches(res.data.data || []))
      .catch(() => { /* branch filter optional */ });
  }, []);

  useEffect(() => {
    if (firstRender.current) { firstRender.current = false; return undefined; }
    const timer = setTimeout(() => list.update({ search }), 320);
    return () => clearTimeout(timer);
  }, [search, list.update]);

  const archive = async () => {
    if (!archiveTarget) return;
    try {
      await api.delete(`/admin/vehicles/${archiveTarget.id}`);
      toast.success(`${vehicleName(archiveTarget)} archived.`);
      setArchiveTarget(null);
      list.reload();
    } catch (err) {
      toast.error(apiError(err, 'We could not archive this vehicle.'));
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
            <Typography sx={{ fontSize: 10.8, color: 'text.secondary' }}>
              {row.plate || 'No plate'}{row.vin ? ` · ${row.vin.slice(-6)}` : ''}
            </Typography>
          </Box>
        </Stack>
      ),
    },
    { key: 'category', label: 'Category', render: (row) => <Typography sx={{ fontSize: 12 }}>{row.category}</Typography> },
    { key: 'branch_name', label: 'Branch', render: (row) => <Typography sx={{ fontSize: 12 }}>{row.branch_name || 'Unassigned'}</Typography> },
    {
      key: 'rental_price_daily',
      label: 'Rental / day',
      align: 'right',
      render: (row) => (
        <Typography sx={{ fontSize: 12, color: row.rental_price_daily ? '#E6CD8A' : 'text.secondary' }}>
          {row.rental_price_daily ? money(row.rental_price_daily) : '—'}
        </Typography>
      ),
    },
    {
      key: 'sale_price',
      label: 'Sale price',
      align: 'right',
      render: (row) => (
        <Typography sx={{ fontSize: 12, color: row.sale_price ? '#E6CD8A' : 'text.secondary' }}>
          {row.sale_price ? money(row.sale_price) : '—'}
        </Typography>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (row) => (
        <Stack spacing={0.5} alignItems="flex-start">
          <StatusChip status={row.status} />
          <Stack direction="row" spacing={0.6}>
            {row.available_for_rent && <Chip size="small" label="Rent" sx={{ height: 18, fontSize: 9.5, bgcolor: 'rgba(127,183,126,0.14)', color: '#7FB77E' }} />}
            {row.available_for_sale && <Chip size="small" label="Sale" sx={{ height: 18, fontSize: 9.5, bgcolor: 'rgba(108,140,217,0.16)', color: '#8FA8E8' }} />}
            {row.is_featured && <Chip size="small" label="Featured" sx={{ height: 18, fontSize: 9.5, bgcolor: 'rgba(200,162,74,0.16)', color: '#E6CD8A' }} />}
          </Stack>
        </Stack>
      ),
    },
    {
      key: 'actions',
      label: '',
      align: 'right',
      render: (row) => (
        <Stack direction="row" spacing={0.4} justifyContent="flex-end" onClick={(event) => event.stopPropagation()}>
          <Button
            size="small"
            component={Link}
            to={`/admin/vehicles/${row.id}`}
            startIcon={<EditOutlinedIcon sx={{ fontSize: 14 }} />}
            sx={{ fontSize: 11.5, minWidth: 0 }}
          >
            Edit
          </Button>
          {can('vehicles:archive') && row.status !== 'archived' && (
            <Button
              size="small"
              color="error"
              startIcon={<ArchiveOutlinedIcon sx={{ fontSize: 14 }} />}
              onClick={() => setArchiveTarget(row)}
              sx={{ fontSize: 11.5, minWidth: 0 }}
            >
              Archive
            </Button>
          )}
        </Stack>
      ),
    },
  ];

  return (
    <AdminPage
      eyebrow="Fleet"
      title="Vehicles"
      text="Every car in the group: availability, pricing, branch placement and condition."
      actions={can('vehicles:write') && (
        <Button component={Link} to="/admin/vehicles/new" variant="contained" startIcon={<AddIcon sx={{ fontSize: 17 }} />}>
          Add vehicle
        </Button>
      )}
    >
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.4} sx={{ mb: 2.2, flexWrap: 'wrap' }}>
        <TextField
          placeholder="Search make, model, plate or VIN"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          sx={{ flex: 1, minWidth: 220 }}
          InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon sx={{ fontSize: 18, color: 'text.secondary' }} /></InputAdornment> }}
        />
        <TextField select label="Listing" value={list.params.mode} onChange={(event) => list.update({ mode: event.target.value })} sx={{ minWidth: 130 }}>
          <MenuItem value="all">All</MenuItem>
          <MenuItem value="rent">For rent</MenuItem>
          <MenuItem value="sale">For sale</MenuItem>
        </TextField>
        <TextField select label="Status" value={list.params.status} onChange={(event) => list.update({ status: event.target.value })} sx={{ minWidth: 150 }}>
          <MenuItem value="">All statuses</MenuItem>
          {VEHICLE_STATUSES.map((status) => <MenuItem key={status} value={status}>{titleize(status)}</MenuItem>)}
        </TextField>
        <TextField select label="Category" value={list.params.category} onChange={(event) => list.update({ category: event.target.value })} sx={{ minWidth: 140 }}>
          <MenuItem value="">All categories</MenuItem>
          {VEHICLE_CATEGORIES.map((category) => <MenuItem key={category} value={category}>{category}</MenuItem>)}
        </TextField>
        <TextField select label="Branch" value={list.params.branch} onChange={(event) => list.update({ branch: event.target.value })} sx={{ minWidth: 170 }}>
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
        onRowClick={(row) => navigate(`/admin/vehicles/${row.id}`)}
        emptyTitle="No vehicles match"
        emptyText="Adjust the filters or add a vehicle to the fleet."
        minWidth={1020}
      />

      <ConfirmDialog
        open={Boolean(archiveTarget)}
        onClose={() => setArchiveTarget(null)}
        onConfirm={archive}
        title="Archive this vehicle?"
        text={archiveTarget ? `${vehicleName(archiveTarget)} will be hidden from rentals and sales. Its records and history are kept.` : ''}
        confirmLabel="Archive vehicle"
        destructive
      />
    </AdminPage>
  );
}
