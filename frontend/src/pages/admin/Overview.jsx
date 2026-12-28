import { useEffect, useState } from 'react';
import {
  Box, Button, Chip, Divider, IconButton, Skeleton, Stack, Typography,
} from '@mui/material';
import PaymentsOutlinedIcon from '@mui/icons-material/PaymentsOutlined';
import EventAvailableOutlinedIcon from '@mui/icons-material/EventAvailableOutlined';
import ShoppingBagOutlinedIcon from '@mui/icons-material/ShoppingBagOutlined';
import DirectionsCarOutlinedIcon from '@mui/icons-material/DirectionsCarOutlined';
import BadgeOutlinedIcon from '@mui/icons-material/BadgeOutlined';
import MarkunreadMailboxOutlinedIcon from '@mui/icons-material/MarkunreadMailboxOutlined';
import HourglassBottomOutlinedIcon from '@mui/icons-material/HourglassBottomOutlined';
import ContactMailOutlinedIcon from '@mui/icons-material/ContactMailOutlined';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import RefreshIcon from '@mui/icons-material/Refresh';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import { Link } from 'react-router-dom';
import {
  Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer,
  Tooltip as ChartTooltip, XAxis, YAxis,
} from 'recharts';
import AdminPage from '../../components/admin/AdminPage';
import StatCard from '../../components/ui/StatCard';
import SmartImage from '../../components/ui/SmartImage';
import { EmptyState, useDocumentTitle } from '../../components/ui/Common';
import { api, apiError } from '../../lib/api';
import { dateTime, money, money2, number, titleize, vehicleName } from '../../lib/format';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const PIE_COLORS = ['#C8A24A', '#E6CD8A', '#7FB77E', '#E0A458', '#D96C6C', '#6C8CD9', '#9A958A', '#B08B5A'];

function ChartFrame({ title, subtitle, action, height = 280, children }) {
  return (
    <Box sx={{ p: { xs: 2, md: 2.6 }, borderRadius: '14px', border: '1px solid rgba(200,162,74,0.14)', bgcolor: '#0d0d0d', height: '100%' }}>
      <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1.4} sx={{ mb: 2 }}>
        <Box>
          <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 24, lineHeight: 1.2 }}>{title}</Typography>
          {subtitle && <Typography sx={{ fontSize: 11.5, color: 'text.secondary', mt: 0.3 }}>{subtitle}</Typography>}
        </Box>
        {action}
      </Stack>
      <Box sx={{ height, width: '100%' }}>{children}</Box>
    </Box>
  );
}

function ChartTip({ active, payload, label, suffix = '' }) {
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
            {entry.name?.toLowerCase().includes('revenue') || entry.name?.toLowerCase().includes('income')
              ? money2(entry.value) : `${number(entry.value)}${suffix}`}
          </Typography>
        </Stack>
      ))}
    </Box>
  );
}

export default function AdminOverview() {
  useDocumentTitle('Management overview');
  const { user, can } = useAuth();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = (quiet = false) => {
    if (quiet) setRefreshing(true); else setLoading(true);
    api.get('/admin/overview')
      .then((res) => setData(res.data.data))
      .catch((err) => toast.error(apiError(err, 'We could not load the management overview.')))
      .finally(() => { setLoading(false); setRefreshing(false); });
  };

  useEffect(() => { load(); }, []);

  const kpis = data?.kpis || {};
  const chart = (data?.chart || []).map((c) => ({
    ...c,
    label: new Date(`${c.month}-01T00:00:00`).toLocaleDateString('en-US', { month: 'short' }),
    revenue: Number(c.revenue),
    reservations: Number(c.reservations),
  }));
  const statuses = (data?.statuses || []).map((s) => ({ ...s, name: titleize(s.status), value: Number(s.count) }));

  const pending = [
    { label: 'Driver documents', value: kpis.pending_documents, to: '/admin/drivers', icon: <BadgeOutlinedIcon />, accent: '#E0A458' },
    { label: 'Sales enquiries', value: kpis.pending_enquiries, to: '/admin/sales/enquiries', icon: <MarkunreadMailboxOutlinedIcon />, accent: '#6C8CD9' },
    { label: 'Awaiting payment', value: kpis.awaiting_payment, to: '/admin/reservations', icon: <HourglassBottomOutlinedIcon />, accent: '#D96C6C' },
    { label: 'Unread messages', value: kpis.contact_unread, to: '/admin/contact', icon: <ContactMailOutlinedIcon />, accent: '#7FB77E' },
  ];

  return (
    <AdminPage
      eyebrow={`${new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}`}
      title={`Good ${new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 18 ? 'afternoon' : 'evening'}, ${user?.full_name?.split(' ')[0] || 'there'}`}
      text="A live read on revenue, reservations, the fleet and everything waiting for your team."
      actions={(
        <>
          <Button size="small" variant="outlined" startIcon={<RefreshIcon sx={{ fontSize: 16 }} />} onClick={() => load(true)} disabled={refreshing || loading}>
            {refreshing ? 'Refreshing…' : 'Refresh'}
          </Button>
          <Button component={Link} to="/admin/reports" size="small" variant="contained">Revenue report</Button>
        </>
      )}
    >
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', lg: 'repeat(4, 1fr)' }, gap: { xs: 1.4, md: 2 } }}>
        {loading ? (
          [...Array(4)].map((_, i) => <Skeleton key={i} variant="rounded" height={130} sx={{ bgcolor: 'rgba(255,255,255,0.04)' }} />)
        ) : (
          <>
            <StatCard label="Revenue this month" value={money(kpis.revenue_month)} hint={`${money(kpis.revenue_total)} lifetime`} icon={<PaymentsOutlinedIcon />} accent />
            <StatCard label="Reservations" value={number(kpis.reservations_total)} hint={`${kpis.reservations_active ?? 0} active · ${kpis.reservations_upcoming ?? 0} upcoming`} icon={<EventAvailableOutlinedIcon />} delay={0.05} />
            <StatCard label="Shop revenue" value={money(kpis.order_revenue)} hint={`${number(kpis.orders_total)} orders placed`} icon={<ShoppingBagOutlinedIcon />} delay={0.1} />
            <StatCard label="Fleet" value={number(kpis.fleet_total)} hint={`${kpis.fleet_rental ?? 0} rental · ${kpis.fleet_sale ?? 0} for sale`} icon={<DirectionsCarOutlinedIcon />} delay={0.15} />
          </>
        )}
      </Box>

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', xl: 'repeat(4, 1fr)' }, gap: { xs: 1.4, md: 1.8 }, mt: { xs: 1.4, md: 2 } }}>
        {pending.map((item) => (
          <Box
            key={item.label} component={Link} to={item.to}
            sx={{
              p: 2, borderRadius: '12px', border: '1px solid rgba(200,162,74,0.12)', bgcolor: '#0c0c0c',
              textDecoration: 'none', color: 'inherit', display: 'flex', alignItems: 'center', gap: 1.6,
              transition: 'border-color .2s ease, transform .2s ease',
              '&:hover': { borderColor: 'rgba(200,162,74,0.36)', transform: 'translateY(-2px)' },
            }}
          >
            <Box sx={{ width: 36, height: 36, borderRadius: '9px', display: 'grid', placeItems: 'center', bgcolor: `${item.accent}18`, color: item.accent }}>
              {item.icon}
            </Box>
            <Box sx={{ flex: 1 }}>
              <Typography sx={{ fontSize: 10, letterSpacing: '0.16em', textTransform: 'uppercase', color: 'text.secondary' }}>{item.label}</Typography>
              <Typography sx={{ fontSize: 19, fontWeight: 700, color: Number(item.value) > 0 ? '#E6CD8A' : 'text.primary' }}>
                {loading ? <Skeleton width={36} sx={{ bgcolor: 'rgba(255,255,255,0.06)' }} /> : number(item.value)}
              </Typography>
            </Box>
            <ArrowForwardIcon sx={{ fontSize: 15, color: 'text.secondary', opacity: 0.6 }} />
          </Box>
        ))}
      </Box>

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', xl: '1.55fr 1fr' }, gap: { xs: 2, md: 2.4 }, mt: { xs: 2, md: 2.4 } }}>
        <ChartFrame
          title="Revenue & reservations"
          subtitle="Paid revenue and booking volume, last 12 months"
          action={<Chip size="small" icon={<TrendingUpIcon sx={{ fontSize: 14 }} />} label={`${money(kpis.revenue_month)} MTD`} sx={{ bgcolor: 'rgba(200,162,74,0.1)', color: '#E6CD8A' }} />}
        >
          {loading ? <Skeleton variant="rounded" height={280} sx={{ bgcolor: 'rgba(255,255,255,0.04)' }} /> : (
            <ResponsiveContainer>
              <AreaChart data={chart} margin={{ top: 6, right: 8, left: -8, bottom: 0 }}>
                <defs>
                  <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#C8A24A" stopOpacity={0.42} />
                    <stop offset="100%" stopColor="#C8A24A" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: '#9A958A', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#9A958A', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${Math.round(v / 1000)}k`} />
                <ChartTooltip content={<ChartTip />} />
                <Area type="monotone" dataKey="revenue" name="Revenue" stroke="#C8A24A" strokeWidth={2} fill="url(#revenueFill)" />
                <Area type="monotone" dataKey="reservations" name="Reservations" stroke="#7FB77E" strokeWidth={1.6} fill="transparent" strokeDasharray="4 4" />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </ChartFrame>

        <ChartFrame title="Reservation mix" subtitle="Every booking by current status">
          {loading ? <Skeleton variant="rounded" height={280} sx={{ bgcolor: 'rgba(255,255,255,0.04)' }} /> : statuses.length === 0 ? (
            <EmptyState title="No reservations yet" text="Bookings will be summarised here." />
          ) : (
            <ResponsiveContainer>
              <PieChart>
                <Pie data={statuses} dataKey="value" nameKey="name" innerRadius={58} outerRadius={92} paddingAngle={2} stroke="none">
                  {statuses.map((entry, index) => <Cell key={entry.status} fill={PIE_COLORS[index % PIE_COLORS.length]} />)}
                </Pie>
                <ChartTooltip content={<ChartTip />} />
              </PieChart>
            </ResponsiveContainer>
          )}
          <Stack direction="row" flexWrap="wrap" gap={1} sx={{ mt: -3 }}>
            {statuses.map((s, i) => (
              <Stack key={s.status} direction="row" spacing={0.6} alignItems="center">
                <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: PIE_COLORS[i % PIE_COLORS.length] }} />
                <Typography sx={{ fontSize: 10.5, color: 'text.secondary' }}>{s.name} · {s.value}</Typography>
              </Stack>
            ))}
          </Stack>
        </ChartFrame>
      </Box>

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1fr 1fr 1fr' }, gap: { xs: 2, md: 2.4 }, mt: { xs: 2, md: 2.4 } }}>
        <Box sx={{ p: 2.4, borderRadius: '14px', border: '1px solid rgba(200,162,74,0.14)', bgcolor: '#0d0d0d' }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.6 }}>
            <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 23 }}>Recent activity</Typography>
            <IconButton component={Link} to="/admin/audit" size="small" sx={{ color: 'text.secondary' }}><ArrowForwardIcon sx={{ fontSize: 16 }} /></IconButton>
          </Stack>
          {loading ? (
            <Stack spacing={1}>{[...Array(4)].map((_, i) => <Skeleton key={i} variant="rounded" height={38} sx={{ bgcolor: 'rgba(255,255,255,0.04)' }} />)}</Stack>
          ) : (data?.recent_activity?.length ? (
            <Stack spacing={1.1}>
              {data.recent_activity.map((a) => (
                <Box key={a.id}>
                  <Typography sx={{ fontSize: 12.3, lineHeight: 1.5 }}>
                    <Box component="span" sx={{ color: '#E6CD8A' }}>{a.actor_name || 'System'}</Box>
                    {' '}· {titleize(a.action)}
                  </Typography>
                  <Typography sx={{ fontSize: 10.5, color: 'text.secondary' }}>{dateTime(a.created_at)}</Typography>
                </Box>
              ))}
            </Stack>
          ) : <Typography sx={{ fontSize: 12.5, color: 'text.secondary' }}>No activity recorded yet.</Typography>)}
        </Box>

        <Box sx={{ p: 2.4, borderRadius: '14px', border: '1px solid rgba(200,162,74,0.14)', bgcolor: '#0d0d0d' }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.6 }}>
            <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 23 }}>Top vehicles</Typography>
            <IconButton component={Link} to="/admin/vehicles" size="small" sx={{ color: 'text.secondary' }}><ArrowForwardIcon sx={{ fontSize: 16 }} /></IconButton>
          </Stack>
          {loading ? (
            <Stack spacing={1.2}>{[...Array(4)].map((_, i) => <Skeleton key={i} variant="rounded" height={48} sx={{ bgcolor: 'rgba(255,255,255,0.04)' }} />)}</Stack>
          ) : (data?.top_vehicles?.length ? (
            <Stack spacing={1.2}>
              {data.top_vehicles.map((v, i) => (
                <Stack key={v.id} direction="row" spacing={1.2} alignItems="center">
                  <Box sx={{ width: 52, borderRadius: '6px', overflow: 'hidden', flexShrink: 0 }}>
                    <SmartImage src={v.main_image} alt={vehicleName(v)} ratio="16/10" seed={i} />
                  </Box>
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography noWrap sx={{ fontSize: 12.3, fontWeight: 600 }}>{vehicleName(v)}</Typography>
                    <Typography sx={{ fontSize: 10.5, color: 'text.secondary' }}>{v.rental_count || 0} rentals · {Number(v.rating || 0).toFixed(1)}★</Typography>
                  </Box>
                </Stack>
              ))}
            </Stack>
          ) : <Typography sx={{ fontSize: 12.5, color: 'text.secondary' }}>No fleet data yet.</Typography>)}
        </Box>

        <Box sx={{ p: 2.4, borderRadius: '14px', border: '1px solid rgba(200,162,74,0.14)', bgcolor: '#0d0d0d' }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.6 }}>
            <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 23 }}>Low stock</Typography>
            <IconButton component={Link} to="/admin/products" size="small" sx={{ color: 'text.secondary' }}><ArrowForwardIcon sx={{ fontSize: 16 }} /></IconButton>
          </Stack>
          {loading ? (
            <Stack spacing={1}>{[...Array(4)].map((_, i) => <Skeleton key={i} variant="rounded" height={38} sx={{ bgcolor: 'rgba(255,255,255,0.04)' }} />)}</Stack>
          ) : (data?.low_stock?.length ? (
            <Stack spacing={1}>
              {data.low_stock.map((p) => (
                <Stack key={p.id} direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
                  <Box sx={{ minWidth: 0 }}>
                    <Typography noWrap sx={{ fontSize: 12.3 }}>{p.name}</Typography>
                    <Typography sx={{ fontSize: 10.5, color: 'text.secondary' }}>{p.sku}</Typography>
                  </Box>
                  <Chip
                    size="small" label={`${p.stock} left`}
                    sx={{
                      bgcolor: p.stock === 0 ? 'rgba(217,108,108,0.15)' : 'rgba(224,164,88,0.14)',
                      color: p.stock === 0 ? 'error.main' : 'warning.main', height: 20, fontSize: 10,
                    }}
                  />
                </Stack>
              ))}
            </Stack>
          ) : <Typography sx={{ fontSize: 12.5, color: 'text.secondary' }}>Everything is well stocked.</Typography>)}
        </Box>
      </Box>

      <Divider sx={{ my: { xs: 2.6, md: 3 }, borderColor: 'rgba(200,162,74,0.1)' }} />
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} justifyContent="space-between">
        <Typography sx={{ fontSize: 11.5, color: 'text.secondary' }}>
          {can('users:read') ? `${number(kpis.customers_total)} customers · ${kpis.customers_new_month ?? 0} new this month` : 'Management workspace'}
        </Typography>
        <Stack direction="row" spacing={1}>
          <Button component={Link} to="/admin/reservations" size="small" variant="text">Reservations</Button>
          <Button component={Link} to="/admin/orders" size="small" variant="text">Orders</Button>
          <Button component={Link} to="/admin/payments" size="small" variant="text">Payments</Button>
        </Stack>
      </Stack>
    </AdminPage>
  );
}
