import { useEffect, useRef, useState } from 'react';
import {
  Box, Button, InputAdornment, MenuItem, Stack, TextField, Typography,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import AdminPage from '../../components/admin/AdminPage';
import AdminDialog from '../../components/admin/AdminDialog';
import useAdminList from '../../components/admin/useAdminList';
import { SALES_ORDER_STATUSES, SALES_PAYMENT_STATUSES } from '../../components/admin/options';
import DataTable from '../../components/ui/DataTable';
import SmartImage from '../../components/ui/SmartImage';
import { StatusChip, useDocumentTitle } from '../../components/ui/Common';
import { api, apiError } from '../../lib/api';
import { dateShort, money2, titleize, vehicleName } from '../../lib/format';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function AdminSalesOrders() {
  useDocumentTitle('Vehicle orders');
  const { can } = useAuth();
  const toast = useToast();
  const list = useAdminList('/admin/sales/orders', { initialParams: { search: '', status: '' } });

  const [search, setSearch] = useState('');
  const firstRender = useRef(true);
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState({ status: 'pending', paymentStatus: 'unpaid' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (firstRender.current) { firstRender.current = false; return undefined; }
    const timer = setTimeout(() => list.update({ search }), 320);
    return () => clearTimeout(timer);
  }, [search, list.update]);

  const open = (row) => {
    setSelected(row);
    setForm({ status: row.status || 'pending', paymentStatus: row.payment_status || 'unpaid' });
  };

  const save = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      await api.patch(`/admin/sales/orders/${selected.id}`, form);
      toast.success('Sales order updated.');
      setSelected(null);
      list.reload();
    } catch (err) {
      toast.error(apiError(err, 'We could not update this order.'));
    } finally {
      setSaving(false);
    }
  };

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
      label: 'Buyer',
      render: (row) => (
        <Box>
          <Typography sx={{ fontSize: 12.2 }}>{row.customer_name}</Typography>
          <Typography sx={{ fontSize: 10.6, color: 'text.secondary' }}>{row.customer_email}</Typography>
        </Box>
      ),
    },
    {
      key: 'vehicle',
      label: 'Vehicle',
      render: (row) => (
        <Stack direction="row" spacing={1.1} alignItems="center">
          <Box sx={{ width: 46, borderRadius: '6px', overflow: 'hidden', flexShrink: 0 }}>
            <SmartImage src={row.main_image} alt={vehicleName(row)} ratio="16/10" seed={row.make?.length || 0} />
          </Box>
          <Typography sx={{ fontSize: 12 }}>{vehicleName(row)}</Typography>
        </Stack>
      ),
    },
    {
      key: 'amount',
      label: 'Amount',
      align: 'right',
      render: (row) => (
        <Box sx={{ textAlign: 'right' }}>
          <Typography sx={{ fontSize: 12.6, color: '#E6CD8A', fontWeight: 600 }}>{money2(row.amount)}</Typography>
          {Number(row.balance_due) > 0 && <Typography sx={{ fontSize: 10.4, color: 'warning.main' }}>{money2(row.balance_due)} balance</Typography>}
        </Box>
      ),
    },
    { key: 'payment_status', label: 'Payment', render: (row) => <StatusChip status={row.payment_status} /> },
    { key: 'status', label: 'Status', render: (row) => <StatusChip status={row.status} /> },
    {
      key: 'actions',
      label: '',
      align: 'right',
      render: (row) => <Button size="small" onClick={(event) => { event.stopPropagation(); open(row); }}>Manage</Button>,
    },
  ];

  return (
    <AdminPage
      eyebrow="Sales"
      title="Vehicle orders"
      text="Purchase agreements for showroom vehicles, including balances and delivery status."
    >
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.4} sx={{ mb: 2.2 }}>
        <TextField
          placeholder="Search reference, buyer or email"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          sx={{ flex: 1, minWidth: 220 }}
          InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon sx={{ fontSize: 18, color: 'text.secondary' }} /></InputAdornment> }}
        />
        <TextField select label="Status" value={list.params.status} onChange={(event) => list.update({ status: event.target.value })} sx={{ minWidth: 180 }}>
          <MenuItem value="">All statuses</MenuItem>
          {SALES_ORDER_STATUSES.map((status) => <MenuItem key={status} value={status}>{titleize(status)}</MenuItem>)}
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
        onRowClick={open}
        emptyTitle="No vehicle orders"
        emptyText="Orders appear when a customer reserves a vehicle for purchase."
        minWidth={980}
      />

      <AdminDialog
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `Order ${selected.reference}` : 'Sales order'}
        subtitle={selected ? `${selected.customer_name} · ${vehicleName(selected)}` : ''}
        actions={(
          <>
            <Button onClick={() => setSelected(null)} disabled={saving}>Close</Button>
            {can('sales:manage') && (
              <Button variant="contained" onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save order'}</Button>
            )}
          </>
        )}
      >
        {selected && (
          <Stack spacing={2}>
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1.4 }}>
              <Box>
                <Typography sx={{ fontSize: 10.5, letterSpacing: '0.16em', textTransform: 'uppercase', color: 'text.secondary' }}>Buyer</Typography>
                <Typography sx={{ fontSize: 13 }}>{selected.customer_name}</Typography>
                <Typography sx={{ fontSize: 11.5, color: 'text.secondary' }}>{selected.customer_email}</Typography>
              </Box>
              <Box>
                <Typography sx={{ fontSize: 10.5, letterSpacing: '0.16em', textTransform: 'uppercase', color: 'text.secondary' }}>Financials</Typography>
                <Typography sx={{ fontSize: 13 }}>{money2(selected.amount)}</Typography>
                <Typography sx={{ fontSize: 11.5, color: 'text.secondary' }}>Deposit {money2(selected.deposit)} · balance {money2(selected.balance_due)}</Typography>
              </Box>
            </Box>
            <TextField select label="Order status" value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>
              {SALES_ORDER_STATUSES.map((status) => <MenuItem key={status} value={status}>{titleize(status)}</MenuItem>)}
            </TextField>
            <TextField select label="Payment status" value={form.paymentStatus} onChange={(event) => setForm({ ...form, paymentStatus: event.target.value })}>
              {SALES_PAYMENT_STATUSES.map((status) => <MenuItem key={status} value={status}>{titleize(status)}</MenuItem>)}
            </TextField>
            <Typography sx={{ fontSize: 11.5, color: 'text.secondary' }}>
              Marking the order delivered or completed also moves the vehicle to “sold” and archives its public listing.
            </Typography>
          </Stack>
        )}
      </AdminDialog>
    </AdminPage>
  );
}
