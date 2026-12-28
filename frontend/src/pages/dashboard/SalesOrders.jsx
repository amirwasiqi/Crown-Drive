import { useEffect, useState } from 'react';
import {
  Box, Button, Divider, Skeleton, Stack, Typography,
} from '@mui/material';
import DirectionsCarIcon from '@mui/icons-material/DirectionsCar';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import { Link } from 'react-router-dom';
import DashPage from '../../components/dashboard/DashPage';
import { EmptyState, StatusChip, useDocumentTitle } from '../../components/ui/Common';
import SmartImage from '../../components/ui/SmartImage';
import { api, apiError } from '../../lib/api';
import { dateShort, money2, vehicleName } from '../../lib/format';
import { useToast } from '../../context/ToastContext';

export default function DashboardSalesOrders() {
  useDocumentTitle('My vehicle orders');
  const toast = useToast();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api.get('/sales/orders')
      .then((res) => { if (active) setRows(res.data.data || []); })
      .catch((err) => toast.error(apiError(err, 'We could not load your vehicle orders.')))
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [toast]);

  return (
    <DashPage
      eyebrow="Vehicle purchases"
      title="My vehicle orders"
      text="A record of every car you have reserved or purchased through Crown Drive, with deposits and balances clearly shown."
      action={<Button component={Link} to="/sales" variant="contained">Browse for sale</Button>}
    >
      {loading ? (
        <Stack spacing={1.6}>{[...Array(2)].map((_, i) => <Skeleton key={i} variant="rounded" height={160} sx={{ bgcolor: 'rgba(255,255,255,0.04)' }} />)}</Stack>
      ) : rows.length === 0 ? (
        <EmptyState
          icon={<DirectionsCarIcon sx={{ fontSize: 44 }} />}
          title="No vehicle orders yet"
          text="When you reserve a car for purchase, its progress will be tracked here."
          action={<Button component={Link} to="/sales" variant="contained">See cars for sale</Button>}
        />
      ) : (
        <Stack spacing={1.8}>
          {rows.map((o, i) => (
            <Box
              key={o.id}
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', sm: '190px 1fr' },
                gap: { xs: 2, sm: 2.6 },
                p: { xs: 2, md: 2.4 },
                borderRadius: '14px', border: '1px solid rgba(200,162,74,0.13)', bgcolor: '#0e0e0e',
              }}
            >
              <Box sx={{ borderRadius: '10px', overflow: 'hidden' }}>
                <SmartImage src={o.main_image} alt={vehicleName(o)} ratio="16/10" seed={i} />
              </Box>
              <Box sx={{ minWidth: 0 }}>
                <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1.4} flexWrap="wrap">
                  <Box>
                    <Stack direction="row" spacing={1.2} alignItems="center" flexWrap="wrap">
                      <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 23 }}>{vehicleName(o)}</Typography>
                      <StatusChip status={o.status} />
                    </Stack>
                    <Typography sx={{ fontSize: 11.5, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'text.secondary', mt: 0.4 }}>
                      {o.reference} · {dateShort(o.created_at)}
                    </Typography>
                  </Box>
                  {o.vehicle_slug && (
                    <Button component={Link} to={`/vehicles/${o.vehicle_slug}?mode=sale`} size="small" endIcon={<ArrowForwardIcon sx={{ fontSize: 15 }} />}>
                      View car
                    </Button>
                  )}
                </Stack>

                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={{ xs: 1.4, sm: 3 }} sx={{ mt: 1.8 }}>
                  {[
                    ['Agreed price', money2(o.amount)],
                    ['Deposit', money2(o.deposit)],
                    ['Balance due', money2(o.balance_due)],
                    ['Payment', o.payment_status?.replace(/_/g, ' ')],
                  ].map(([label, value]) => (
                    <Box key={label}>
                      <Typography sx={{ fontSize: 10, letterSpacing: '0.16em', textTransform: 'uppercase', color: 'text.secondary' }}>{label}</Typography>
                      <Typography sx={{ fontSize: 14, fontWeight: 600, mt: 0.3, textTransform: label === 'Payment' ? 'capitalize' : 'none' }}>{value}</Typography>
                    </Box>
                  ))}
                </Stack>

                <Divider sx={{ my: 1.8, borderColor: 'rgba(200,162,74,0.1)' }} />
                <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>
                  {o.delivery_type === 'delivery' ? 'Home delivery requested.' : 'Branch collection.'} A sales specialist will contact you to arrange paperwork and handover.
                </Typography>
              </Box>
            </Box>
          ))}
        </Stack>
      )}
    </DashPage>
  );
}
