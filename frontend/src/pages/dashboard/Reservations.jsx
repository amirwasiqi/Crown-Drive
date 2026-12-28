import { useEffect, useMemo, useState } from 'react';
import {
  Box, Button, Chip, MenuItem, Skeleton, Stack, TextField, Typography,
} from '@mui/material';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import EventAvailableIcon from '@mui/icons-material/EventAvailable';
import { Link } from 'react-router-dom';
import DashPage from '../../components/dashboard/DashPage';
import { EmptyState, StatusChip, useDocumentTitle } from '../../components/ui/Common';
import SmartImage from '../../components/ui/SmartImage';
import { api, apiError } from '../../lib/api';
import { dateShort, money2, vehicleName } from '../../lib/format';
import { useToast } from '../../context/ToastContext';

const FILTERS = [
  ['', 'All reservations'],
  ['confirmed', 'Confirmed'],
  ['ready_for_pickup', 'Ready for pickup'],
  ['active', 'Active'],
  ['completed', 'Completed'],
  ['cancelled', 'Cancelled'],
  ['awaiting_payment', 'Awaiting payment'],
];

export default function DashboardReservations() {
  useDocumentTitle('My reservations');
  const toast = useToast();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    api.get('/rentals', { params: status ? { status } : {} })
      .then((res) => { if (active) setRows(res.data.data || []); })
      .catch((err) => toast.error(apiError(err, 'We could not load your reservations.')))
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [status, toast]);

  const counts = useMemo(() => rows.reduce((acc, r) => {
    acc[r.status] = (acc[r.status] || 0) + 1;
    return acc;
  }, {}), [rows]);

  return (
    <DashPage
      eyebrow="Rentals"
      title="My reservations"
      text="View, extend or cancel a booking, download the rental agreement and keep an eye on your upcoming drive."
      action={(
        <Stack direction="row" spacing={1.4} alignItems="center">
          <TextField select size="small" value={status} onChange={(e) => setStatus(e.target.value)} sx={{ minWidth: 190 }}>
            {FILTERS.map(([value, label]) => <MenuItem key={value || 'all'} value={value}>{label}</MenuItem>)}
          </TextField>
          <Button component={Link} to="/rentals" variant="contained">New booking</Button>
        </Stack>
      )}
    >
      {!loading && rows.length > 0 && (
        <Stack direction="row" spacing={1} flexWrap="wrap" sx={{ mb: 2.4 }}>
          {Object.entries(counts).map(([key, value]) => (
            <Chip key={key} size="small" label={`${value} ${key.replace(/_/g, ' ')}`} variant="outlined" sx={{ borderColor: 'rgba(200,162,74,0.22)' }} />
          ))}
        </Stack>
      )}

      {loading ? (
        <Stack spacing={1.6}>{[...Array(3)].map((_, i) => <Skeleton key={i} variant="rounded" height={150} sx={{ bgcolor: 'rgba(255,255,255,0.04)' }} />)}</Stack>
      ) : rows.length === 0 ? (
        <EmptyState
          icon={<EventAvailableIcon sx={{ fontSize: 44 }} />}
          title="No reservations here"
          text={status ? 'Nothing matches that status right now.' : 'When you book a car it will appear here with every detail.'}
          action={<Button component={Link} to="/rentals" variant="contained">Explore the fleet</Button>}
        />
      ) : (
        <Stack spacing={1.8}>
          {rows.map((r, i) => (
            <Box
              key={r.id}
              component={Link}
              to={`/dashboard/reservations/${r.reference}`}
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', sm: '190px 1fr auto' },
                gap: { xs: 2, sm: 2.6 },
                p: { xs: 2, md: 2.4 },
                borderRadius: '14px',
                border: '1px solid rgba(200,162,74,0.13)',
                bgcolor: '#0e0e0e',
                textDecoration: 'none',
                color: 'inherit',
                transition: 'border-color .25s ease, transform .25s ease',
                '&:hover': { borderColor: 'rgba(200,162,74,0.36)', transform: 'translateY(-2px)' },
              }}
            >
              <Box sx={{ borderRadius: '10px', overflow: 'hidden' }}>
                <SmartImage src={r.main_image} alt={vehicleName(r)} ratio="16/10" seed={i} />
              </Box>

              <Box sx={{ minWidth: 0 }}>
                <Stack direction="row" alignItems="center" spacing={1.2} flexWrap="wrap">
                  <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 23 }}>{vehicleName(r)}</Typography>
                  <StatusChip status={r.status} />
                </Stack>
                <Typography sx={{ fontSize: 11.5, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'text.secondary', mt: 0.4 }}>
                  {r.reference} · {r.days} {r.days === 1 ? 'day' : 'days'}
                </Typography>
                <Typography sx={{ fontSize: 12.5, color: 'text.secondary', mt: 1.1 }}>
                  {dateShort(r.pickup_at)} → {dateShort(r.return_at)}
                </Typography>
                {r.pickup_branch_name && (
                  <Typography sx={{ fontSize: 12, color: 'text.secondary', mt: 0.4 }}>Pickup: {r.pickup_branch_name}</Typography>
                )}
              </Box>

              <Stack alignItems={{ xs: 'flex-start', sm: 'flex-end' }} justifyContent="space-between" spacing={1}>
                <Box sx={{ textAlign: { sm: 'right' } }}>
                  <Typography sx={{ fontSize: 10.5, letterSpacing: '0.18em', textTransform: 'uppercase', color: 'text.secondary' }}>Total</Typography>
                  <Typography sx={{ fontSize: 19, fontWeight: 700, color: '#E6CD8A' }}>{money2(r.total)}</Typography>
                </Box>
                <Button size="small" endIcon={<ArrowForwardIcon sx={{ fontSize: 15 }} />} sx={{ fontSize: 11.5 }}>Details</Button>
              </Stack>
            </Box>
          ))}
        </Stack>
      )}
    </DashPage>
  );
}
