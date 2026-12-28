import { useEffect, useState } from 'react';
import {
  Box, Button, Divider, Skeleton, Stack, Typography,
} from '@mui/material';
import EventAvailableIcon from '@mui/icons-material/EventAvailable';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import PaymentsOutlinedIcon from '@mui/icons-material/PaymentsOutlined';
import ShoppingBagOutlinedIcon from '@mui/icons-material/ShoppingBagOutlined';
import DirectionsCarIcon from '@mui/icons-material/DirectionsCar';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import { Link } from 'react-router-dom';
import DashPage from '../../components/dashboard/DashPage';
import StatCard from '../../components/ui/StatCard';
import { EmptyState, StatusChip, useDocumentTitle } from '../../components/ui/Common';
import SmartImage from '../../components/ui/SmartImage';
import { api, apiError } from '../../lib/api';
import { dateShort, money, money2, vehicleName } from '../../lib/format';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';
import { useToast } from '../../context/ToastContext';

export default function DashboardOverview() {
  useDocumentTitle('Overview');
  const { user } = useAuth();
  const { stats: publicStats } = useSettings();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api.get('/account/dashboard')
      .then((res) => { if (active) setData(res.data.data); })
      .catch((err) => toast.error(apiError(err, 'We could not load your dashboard.')))
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [toast]);

  const stats = data?.stats || {};
  const first = user?.full_name?.split(' ')[0] || 'there';

  return (
    <DashPage
      eyebrow="Member workspace"
      title={`Welcome back, ${first}`}
      text="Everything about your rentals, orders and saved cars in one calm place."
      action={(
        <Button component={Link} to="/rentals" variant="contained" endIcon={<ArrowForwardIcon />}>
          Book a car
        </Button>
      )}
    >
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', lg: 'repeat(4, 1fr)' }, gap: { xs: 1.6, md: 2 } }}>
        {loading ? (
          [...Array(4)].map((_, i) => <Skeleton key={i} variant="rounded" height={132} sx={{ bgcolor: 'rgba(255,255,255,0.04)' }} />)
        ) : (
          <>
            <StatCard label="Upcoming" value={stats.upcoming_reservations ?? 0} hint="reservations" icon={<EventAvailableIcon />} accent />
            <StatCard label="Completed" value={stats.completed_rentals ?? 0} hint="rentals driven" icon={<DirectionsCarIcon />} delay={0.05} />
            <StatCard label="Orders" value={(stats.orders ?? 0) + (stats.vehicle_orders ?? 0)} hint="shop & vehicles" icon={<ShoppingBagOutlinedIcon />} delay={0.1} />
            <StatCard label="Total spend" value={money(stats.total_spend ?? 0)} hint="lifetime" icon={<PaymentsOutlinedIcon />} delay={0.15} />
          </>
        )}
      </Box>

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', xl: '1.35fr 1fr' }, gap: { xs: 3, md: 4 }, mt: { xs: 3.4, md: 4.4 } }}>
        <Box sx={{ p: { xs: 2.4, md: 3 }, borderRadius: '14px', border: '1px solid rgba(200,162,74,0.14)', bgcolor: '#0d0d0d' }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
            <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 25 }}>Recent reservations</Typography>
            <Button component={Link} to="/dashboard/reservations" size="small" endIcon={<ArrowForwardIcon sx={{ fontSize: 15 }} />} sx={{ fontSize: 11.5 }}>
              View all
            </Button>
          </Stack>
          {loading ? (
            <Stack spacing={1.4}>{[...Array(3)].map((_, i) => <Skeleton key={i} variant="rounded" height={82} sx={{ bgcolor: 'rgba(255,255,255,0.04)' }} />)}</Stack>
          ) : (data?.recent_reservations?.length ? (
            <Stack spacing={0}>
              {data.recent_reservations.map((r, i) => (
                <Box key={r.id}>
                  {i > 0 && <Divider sx={{ borderColor: 'rgba(200,162,74,0.08)' }} />}
                  <Stack
                    component={Link}
                    to={`/dashboard/reservations/${r.reference}`}
                    direction="row"
                    spacing={1.6}
                    alignItems="center"
                    sx={{ py: 1.4, textDecoration: 'none', color: 'inherit', '&:hover': { background: 'rgba(200,162,74,0.03)' } }}
                  >
                    <Box sx={{ width: 88, flexShrink: 0, borderRadius: '8px', overflow: 'hidden' }}>
                      <SmartImage src={r.main_image} alt={vehicleName(r)} ratio="16/10" seed={i} />
                    </Box>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography noWrap sx={{ fontSize: 13.5, fontWeight: 600 }}>{vehicleName(r)}</Typography>
                      <Typography noWrap sx={{ fontSize: 11.5, color: 'text.secondary', mt: 0.3 }}>
                        {r.reference} · {dateShort(r.pickup_at)} → {dateShort(r.return_at)}
                      </Typography>
                    </Box>
                    <Stack alignItems="flex-end" spacing={0.5}>
                      <StatusChip status={r.status} />
                      <Typography sx={{ fontSize: 12.5, fontWeight: 600 }}>{money2(r.total)}</Typography>
                    </Stack>
                  </Stack>
                </Box>
              ))}
            </Stack>
          ) : (
            <EmptyState
              title="No reservations yet"
              text="Your first extraordinary drive is one click away."
              action={<Button component={Link} to="/rentals" variant="contained" size="small">Browse the fleet</Button>}
            />
          ))}
        </Box>

        <Stack spacing={2.4}>
          <Box sx={{ p: { xs: 2.4, md: 3 }, borderRadius: '14px', border: '1px solid rgba(200,162,74,0.14)', bgcolor: '#0d0d0d' }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
              <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 25 }}>Latest orders</Typography>
              <Button component={Link} to="/dashboard/orders" size="small" sx={{ fontSize: 11.5 }}>View all</Button>
            </Stack>
            {loading ? (
              <Stack spacing={1.2}>{[...Array(2)].map((_, i) => <Skeleton key={i} variant="rounded" height={52} sx={{ bgcolor: 'rgba(255,255,255,0.04)' }} />)}</Stack>
            ) : (data?.recent_orders?.length ? (
              <Stack spacing={1}>
                {data.recent_orders.map((o) => (
                  <Stack
                    key={o.id} component={Link} to={`/dashboard/orders/${o.reference}`}
                    direction="row" justifyContent="space-between" alignItems="center" spacing={1}
                    sx={{ p: 1.2, borderRadius: '8px', textDecoration: 'none', color: 'inherit', '&:hover': { background: 'rgba(200,162,74,0.05)' } }}
                  >
                    <Box sx={{ minWidth: 0 }}>
                      <Typography noWrap sx={{ fontSize: 12.5, fontWeight: 600 }}>{o.reference}</Typography>
                      <Typography sx={{ fontSize: 11, color: 'text.secondary' }}>{dateShort(o.created_at)}</Typography>
                    </Box>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Typography sx={{ fontSize: 12.5 }}>{money2(o.total)}</Typography>
                      <StatusChip status={o.status} />
                    </Stack>
                  </Stack>
                ))}
              </Stack>
            ) : (
              <Typography sx={{ fontSize: 12.5, color: 'text.secondary', py: 2 }}>No shop orders yet.</Typography>
            ))}
          </Box>

          <Box sx={{ p: 2.4, borderRadius: '14px', border: '1px solid rgba(200,162,74,0.14)', bgcolor: 'linear-gradient(150deg, rgba(200,162,74,0.12), rgba(200,162,74,0.02)) #0c0c0c' }}>
            <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 24, mb: 0.6 }}>Your garage</Typography>
            <Typography sx={{ fontSize: 12.5, color: 'text.secondary', lineHeight: 1.7 }}>
              {stats.favorites ? `${stats.favorites} saved ${stats.favorites === 1 ? 'vehicle' : 'vehicles'} waiting for you.` : 'Save the cars you love for later.'}
            </Typography>
            <Stack direction="row" spacing={1.2} sx={{ mt: 2 }}>
              <Button component={Link} to="/dashboard/favorites" size="small" variant="outlined" startIcon={<FavoriteBorderIcon sx={{ fontSize: 16 }} />}>
                Open garage
              </Button>
              {stats.unread_notifications > 0 && (
                <Button component={Link} to="/dashboard/notifications" size="small" variant="text" sx={{ fontSize: 11.5 }}>
                  {stats.unread_notifications} new
                </Button>
              )}
            </Stack>
          </Box>

          <Box sx={{ p: 2.4, borderRadius: '14px', border: '1px dashed rgba(200,162,74,0.2)' }}>
            <Typography sx={{ fontSize: 10.5, letterSpacing: '0.18em', textTransform: 'uppercase', color: 'text.secondary' }}>Fleet at a glance</Typography>
            <Typography sx={{ fontSize: 12.5, color: 'text.secondary', mt: 0.8 }}>
              {publicStats?.vehicles ?? 100} vehicles · {publicStats?.branches ?? 6} branches across the US.
            </Typography>
          </Box>
        </Stack>
      </Box>
    </DashPage>
  );
}
