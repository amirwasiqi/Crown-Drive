import { useEffect, useRef, useState } from 'react';
import {
  Box, Button, InputAdornment, MenuItem, Stack, TextField, Typography,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import { useNavigate } from 'react-router-dom';
import AdminPage from '../../components/admin/AdminPage';
import useAdminList from '../../components/admin/useAdminList';
import { ORDER_STATUSES } from '../../components/admin/options';
import DataTable from '../../components/ui/DataTable';
import { StatusChip, useDocumentTitle } from '../../components/ui/Common';
import { dateShort, money2, titleize } from '../../lib/format';

export default function AdminOrders() {
  useDocumentTitle('Shop orders');
  const navigate = useNavigate();
  const list = useAdminList('/admin/orders', { initialParams: { search: '', status: '' } });

  const [search, setSearch] = useState('');
  const firstRender = useRef(true);

  useEffect(() => {
    if (firstRender.current) { firstRender.current = false; return undefined; }
    const timer = setTimeout(() => list.update({ search }), 320);
    return () => clearTimeout(timer);
  }, [search, list.update]);

  const columns = [
    {
      key: 'reference',
      label: 'Order',
      render: (row) => (
        <Box>
          <Typography sx={{ fontSize: 12.4, fontWeight: 600, fontFamily: 'monospace' }}>{row.reference}</Typography>
          <Typography sx={{ fontSize: 10.6, color: 'text.secondary' }}>{dateShort(row.created_at)} · {row.item_count || 0} items</Typography>
        </Box>
      ),
    },
    {
      key: 'customer_name',
      label: 'Customer',
      render: (row) => (
        <Box>
          <Typography sx={{ fontSize: 12.2 }}>{row.customer_name}</Typography>
          <Typography sx={{ fontSize: 10.6, color: 'text.secondary' }}>{row.customer_email}</Typography>
        </Box>
      ),
    },
    {
      key: 'total',
      label: 'Total',
      align: 'right',
      render: (row) => (
        <Typography sx={{ fontSize: 12.6, color: '#E6CD8A', fontWeight: 600 }}>{money2(row.total)}</Typography>
      ),
    },
    { key: 'payment_status', label: 'Payment', render: (row) => <StatusChip status={row.payment_status} /> },
    { key: 'status', label: 'Status', render: (row) => <StatusChip status={row.status} /> },
    { key: 'tracking_number', label: 'Tracking', render: (row) => <Typography sx={{ fontSize: 11.5, color: 'text.secondary' }}>{row.tracking_number || '—'}</Typography> },
    {
      key: 'actions',
      label: '',
      align: 'right',
      render: (row) => (
        <Button
          size="small"
          endIcon={<ArrowForwardIcon sx={{ fontSize: 14 }} />}
          onClick={(event) => { event.stopPropagation(); navigate(`/admin/orders/${row.id}`); }}
          sx={{ fontSize: 11.5 }}
        >
          Open
        </Button>
      ),
    },
  ];

  return (
    <AdminPage
      eyebrow="Commerce"
      title="Shop orders"
      text="Product orders, fulfilment status and payment state in one operating queue."
    >
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.4} sx={{ mb: 2.2 }}>
        <TextField
          placeholder="Search reference, customer or email"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          sx={{ flex: 1, minWidth: 220 }}
          InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon sx={{ fontSize: 18, color: 'text.secondary' }} /></InputAdornment> }}
        />
        <TextField select label="Status" value={list.params.status} onChange={(event) => list.update({ status: event.target.value })} sx={{ minWidth: 180 }}>
          <MenuItem value="">All statuses</MenuItem>
          {ORDER_STATUSES.map((status) => <MenuItem key={status} value={status}>{titleize(status)}</MenuItem>)}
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
        onRowClick={(row) => navigate(`/admin/orders/${row.id}`)}
        emptyTitle="No shop orders"
        emptyText="Orders appear here as customers check out."
        minWidth={940}
      />
    </AdminPage>
  );
}
