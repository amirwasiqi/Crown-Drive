import { useEffect, useState } from 'react';
import {
  Box, Button, MenuItem, Skeleton, Stack, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography,
} from '@mui/material';
import DownloadOutlinedIcon from '@mui/icons-material/DownloadOutlined';
import PaymentsOutlinedIcon from '@mui/icons-material/PaymentsOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined';
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip as ChartTooltip, XAxis, YAxis,
} from 'recharts';
import AdminPage from '../../components/admin/AdminPage';
import AdminCard from '../../components/admin/AdminCard';
import StatCard from '../../components/ui/StatCard';
import { EmptyState, useDocumentTitle } from '../../components/ui/Common';
import { api, apiError } from '../../lib/api';
import { money, money2, number, titleize } from '../../lib/format';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const EXPORTS = [
  { resource: 'users', label: 'Users' },
  { resource: 'vehicles', label: 'Vehicles' },
  { resource: 'reservations', label: 'Reservations' },
  { resource: 'orders', label: 'Shop orders' },
  { resource: 'payments', label: 'Payments' },
  { resource: 'contacts', label: 'Contact messages' },
  { resource: 'sales-enquiries', label: 'Sales enquiries' },
  { resource: 'products', label: 'Products' },
];

function ChartFrame({ title, subtitle, children, height = 300 }) {
  return (
    <AdminCard title={title} subtitle={subtitle}>
      <Box sx={{ height, width: '100%' }}>{children}</Box>
    </AdminCard>
  );
}

function ChartTip({ active, payload, label, money: isMoney = true }) {
  if (!active || !payload?.length) return null;
  return (
    <Box sx={{ p: 1.4, borderRadius: '8px', bgcolor: '#111', border: '1px solid rgba(200,162,74,0.3)', minWidth: 150 }}>
      <Typography sx={{ fontSize: 10.5, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'text.secondary', mb: 0.6 }}>
        {label}
      </Typography>
      {payload.map((entry) => (
        <Stack key={entry.dataKey} direction="row" justifyContent="space-between" spacing={2.4}>
          <Typography sx={{ fontSize: 11.5, color: 'text.secondary' }}>{entry.name}</Typography>
          <Typography sx={{ fontSize: 12, color: '#E6CD8A', fontWeight: 600 }}>
            {isMoney ? money2(entry.value) : number(entry.value)}
          </Typography>
        </Stack>
      ))}
    </Box>
  );
}

export default function AdminReports() {
  useDocumentTitle('Reports');
  const { can } = useAuth();
  const toast = useToast();

  const [months, setMonths] = useState(12);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(null);

  const load = (range = months) => {
    setLoading(true);
    api.get('/admin/reports/revenue', { params: { months: range } })
      .then((res) => setData(res.data.data || {}))
      .catch((err) => toast.error(apiError(err, 'We could not load the revenue report.')))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(months); }, [months]);

  const download = async (resource) => {
    setDownloading(resource);
    try {
      const res = await api.get(`/admin/exports/${resource}.csv`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `crown-drive-${resource}-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30_000);
      toast.success(`${titleize(resource)} export downloaded.`);
    } catch (err) {
      toast.error(apiError(err, 'We could not generate this export.'));
    } finally {
      setDownloading(null);
    }
  };

  const series = data?.series || [];
  const byPurpose = data?.by_purpose || [];
  const byBranch = data?.by_branch || [];
  const totals = data?.totals || { gross: 0, payments: 0 };

  return (
    <AdminPage
      eyebrow="Platform"
      title="Reports"
      text="Revenue, expenses and branch performance over time, with one-click CSV exports for the books."
    >
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.4} sx={{ mb: 2.6, alignItems: { md: 'center' } }}>
        <TextFieldMonths months={months} onChange={setMonths} />
        <Box sx={{ flex: 1 }} />
        <Typography sx={{ fontSize: 11.5, color: 'text.secondary' }}>
          {series.length} months · {number(series.reduce((sum, row) => sum + Number(row.income || 0), 0))} USD income shown
        </Typography>
      </Stack>

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', lg: 'repeat(3, 1fr)' }, gap: 1.6, mb: 2.6 }}>
        <StatCard label="Gross revenue" value={money2(totals.gross)} hint={`${number(totals.payments)} settled payments`} icon={<PaymentsOutlinedIcon />} accent />
        <StatCard
          label="Average payment"
          value={money2(totals.payments ? totals.gross / totals.payments : 0)}
          icon={<ReceiptLongOutlinedIcon />}
        />
        <StatCard
          label="Top branch"
          value={byBranch[0]?.branch || '—'}
          hint={byBranch[0] ? money(byBranch[0].revenue) : 'No branch revenue yet'}
          icon={<StorefrontOutlinedIcon />}
        />
      </Box>

      {loading ? (
        <Skeleton variant="rounded" height={520} sx={{ bgcolor: 'rgba(255,255,255,0.04)' }} />
      ) : series.length === 0 ? (
        <EmptyState title="No financial data yet" text="Revenue reports populate as payments are recorded." />
      ) : (
        <Stack spacing={2.4}>
          <ChartFrame title="Income, expenses & refunds" subtitle="Monthly cash flow across rentals, sales and shop orders">
            <ResponsiveContainer>
              <AreaChart data={series} margin={{ top: 6, right: 10, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="incomeFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#C8A24A" stopOpacity={0.5} />
                    <stop offset="100%" stopColor="#C8A24A" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(200,162,74,0.08)" vertical={false} />
                <XAxis dataKey="month" tick={{ fill: '#9A958A', fontSize: 11 }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fill: '#9A958A', fontSize: 11 }} tickLine={false} axisLine={false} tickFormatter={(value) => `$${Math.round(value / 1000)}k`} />
                <ChartTooltip content={<ChartTip />} />
                <Area type="monotone" dataKey="income" name="Income" stroke="#C8A24A" strokeWidth={2} fill="url(#incomeFill)" />
                <Area type="monotone" dataKey="expense" name="Expenses" stroke="#D96C6C" strokeWidth={1.6} fill="transparent" strokeDasharray="4 3" />
                <Area type="monotone" dataKey="refunds" name="Refunds" stroke="#6C8CD9" strokeWidth={1.4} fill="transparent" />
              </AreaChart>
            </ResponsiveContainer>
          </ChartFrame>

          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1fr 1fr' }, gap: 2.4 }}>
            <ChartFrame title="Revenue by purpose" subtitle="Where the money comes from">
              <ResponsiveContainer>
                <BarChart data={byPurpose} margin={{ top: 6, right: 10, left: -12, bottom: 0 }}>
                  <CartesianGrid stroke="rgba(200,162,74,0.08)" vertical={false} />
                  <XAxis dataKey="purpose" tick={{ fill: '#9A958A', fontSize: 11 }} tickLine={false} axisLine={false} tickFormatter={(value) => titleize(value)} />
                  <YAxis tick={{ fill: '#9A958A', fontSize: 11 }} tickLine={false} axisLine={false} tickFormatter={(value) => `$${Math.round(value / 1000)}k`} />
                  <ChartTooltip content={<ChartTip />} />
                  <Bar dataKey="amount" name="Revenue" fill="#C8A24A" radius={[6, 6, 0, 0]} maxBarSize={54} />
                </BarChart>
              </ResponsiveContainer>
            </ChartFrame>

            <AdminCard title="Revenue by branch" subtitle="Confirmed, active and completed rentals" dense>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Branch</TableCell>
                    <TableCell align="right">Reservations</TableCell>
                    <TableCell align="right">Revenue</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {byBranch.length === 0 ? (
                    <TableRow><TableCell colSpan={3} sx={{ py: 4, textAlign: 'center', color: 'text.secondary', fontSize: 12 }}>No branch revenue yet.</TableCell></TableRow>
                  ) : byBranch.map((row) => (
                    <TableRow key={row.branch}>
                      <TableCell><Typography sx={{ fontSize: 12.5 }}>{row.branch}</Typography></TableCell>
                      <TableCell align="right"><Typography sx={{ fontSize: 12.5 }}>{number(row.reservations)}</Typography></TableCell>
                      <TableCell align="right"><Typography sx={{ fontSize: 12.5, color: '#E6CD8A', fontWeight: 600 }}>{money2(row.revenue)}</Typography></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </AdminCard>
          </Box>
        </Stack>
      )}

      {can('exports:manage') && (
        <AdminCard title="CSV exports" subtitle="Download a snapshot of any dataset for accounting or analysis." sx={{ mt: 2.6 }}>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, 1fr)' }, gap: 1.2 }}>
            {EXPORTS.map((item) => (
              <Button
                key={item.resource}
                variant="outlined"
                size="small"
                startIcon={<DownloadOutlinedIcon sx={{ fontSize: 15 }} />}
                onClick={() => download(item.resource)}
                disabled={downloading === item.resource}
                sx={{ justifyContent: 'flex-start', fontSize: 12 }}
              >
                {downloading === item.resource ? 'Preparing…' : item.label}
              </Button>
            ))}
          </Box>
        </AdminCard>
      )}
    </AdminPage>
  );
}

function TextFieldMonths({ months, onChange }) {
  return (
    <TextField
      select
      size="small"
      label="Range"
      value={months}
      onChange={(event) => onChange(Number(event.target.value))}
      sx={{ minWidth: 150 }}
    >
      {[3, 6, 12, 24, 36].map((value) => (
        <MenuItem key={value} value={value}>{value} months</MenuItem>
      ))}
    </TextField>
  );
}
