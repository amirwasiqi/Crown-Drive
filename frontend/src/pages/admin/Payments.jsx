import { useEffect, useRef, useState } from 'react';
import {
  Box, InputAdornment, MenuItem, Stack, TextField, Typography,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import PaymentsOutlinedIcon from '@mui/icons-material/PaymentsOutlined';
import ReplayOutlinedIcon from '@mui/icons-material/ReplayOutlined';
import HourglassEmptyOutlinedIcon from '@mui/icons-material/HourglassEmptyOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import AdminPage from '../../components/admin/AdminPage';
import useAdminList from '../../components/admin/useAdminList';
import { PAYMENT_STATUSES } from '../../components/admin/options';
import DataTable from '../../components/ui/DataTable';
import StatCard from '../../components/ui/StatCard';
import { StatusChip, useDocumentTitle } from '../../components/ui/Common';
import { dateTime, money2, titleize } from '../../lib/format';

const PROVIDERS = ['stripe', 'paypal', 'mock', 'cash'];

export default function AdminPayments() {
  useDocumentTitle('Payments');
  const list = useAdminList('/admin/payments', { initialParams: { status: '', provider: '', search: '' } });

  const [search, setSearch] = useState('');
  const firstRender = useRef(true);

  useEffect(() => {
    if (firstRender.current) { firstRender.current = false; return undefined; }
    const timer = setTimeout(() => list.update({ search }), 320);
    return () => clearTimeout(timer);
  }, [search, list.update]);

  const summary = list.summary || { paid: 0, refunded: 0, pending: 0, count: 0 };

  const columns = [
    {
      key: 'reference',
      label: 'Reference',
      render: (row) => (
        <Typography sx={{ fontSize: 12.2, fontFamily: 'monospace', fontWeight: 600 }}>{row.reference}</Typography>
      ),
    },
    {
      key: 'customer',
      label: 'Customer',
      render: (row) => (
        <Box>
          <Typography sx={{ fontSize: 12.2 }}>{row.customer_name || '—'}</Typography>
          <Typography sx={{ fontSize: 10.6, color: 'text.secondary' }}>{row.customer_email || 'No email'}</Typography>
        </Box>
      ),
    },
    {
      key: 'provider',
      label: 'Provider',
      render: (row) => <Typography sx={{ fontSize: 12, textTransform: 'capitalize' }}>{row.provider}</Typography>,
    },
    {
      key: 'purpose',
      label: 'Purpose',
      render: (row) => (
        <Box>
          <Typography sx={{ fontSize: 12, textTransform: 'capitalize' }}>{titleize(row.purpose)}</Typography>
          <Typography sx={{ fontSize: 10.4, color: 'text.secondary', textTransform: 'capitalize' }}>
            {titleize(row.related_type || '—')}
          </Typography>
        </Box>
      ),
    },
    {
      key: 'amount',
      label: 'Amount',
      align: 'right',
      render: (row) => (
        <Typography sx={{ fontSize: 12.6, color: '#E6CD8A', fontWeight: 600 }}>
          {money2(row.amount)} <Typography component="span" sx={{ fontSize: 10, color: 'text.secondary' }}>{row.currency}</Typography>
        </Typography>
      ),
    },
    { key: 'status', label: 'Status', render: (row) => <StatusChip status={row.status} /> },
    { key: 'created_at', label: 'Processed', render: (row) => <Typography sx={{ fontSize: 11.8 }}>{dateTime(row.created_at)}</Typography> },
  ];

  return (
    <AdminPage
      eyebrow="Commerce"
      title="Payments"
      text="Every charge across rentals, vehicle sales and shop orders — with provider references kept for reconciliation."
    >
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', lg: 'repeat(4, 1fr)' }, gap: 1.6, mb: 2.6 }}>
        <StatCard label="Paid" value={money2(summary.paid)} icon={<PaymentsOutlinedIcon />} accent />
        <StatCard label="Pending" value={money2(summary.pending)} icon={<HourglassEmptyOutlinedIcon />} />
        <StatCard label="Refunded" value={money2(summary.refunded)} icon={<ReplayOutlinedIcon />} />
        <StatCard label="Transactions" value={Number(summary.count || 0).toLocaleString()} icon={<ReceiptLongOutlinedIcon />} />
      </Box>

      <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.4} sx={{ mb: 2.2 }}>
        <TextField
          placeholder="Search reference, customer or email"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          sx={{ flex: 1, minWidth: 220 }}
          InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon sx={{ fontSize: 18, color: 'text.secondary' }} /></InputAdornment> }}
        />
        <TextField select label="Status" value={list.params.status} onChange={(event) => list.update({ status: event.target.value })} sx={{ minWidth: 170 }}>
          <MenuItem value="">All statuses</MenuItem>
          {PAYMENT_STATUSES.map((status) => <MenuItem key={status} value={status}>{titleize(status)}</MenuItem>)}
        </TextField>
        <TextField select label="Provider" value={list.params.provider} onChange={(event) => list.update({ provider: event.target.value })} sx={{ minWidth: 150 }}>
          <MenuItem value="">All providers</MenuItem>
          {PROVIDERS.map((provider) => <MenuItem key={provider} value={provider}>{titleize(provider)}</MenuItem>)}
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
        emptyTitle="No payments recorded"
        emptyText="Payments appear here as customers check out."
        minWidth={980}
      />
    </AdminPage>
  );
}
