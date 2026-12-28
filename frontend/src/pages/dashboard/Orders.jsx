import { useEffect, useState } from 'react';
import {
  Box, Button, MenuItem, Skeleton, Stack, TextField, Typography,
} from '@mui/material';
import ShoppingBagOutlinedIcon from '@mui/icons-material/ShoppingBagOutlined';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import { Link } from 'react-router-dom';
import DashPage from '../../components/dashboard/DashPage';
import { EmptyState, StatusChip, useDocumentTitle } from '../../components/ui/Common';
import { api, apiError } from '../../lib/api';
import { dateShort, money2 } from '../../lib/format';
import { useToast } from '../../context/ToastContext';

const FILTERS = [
  ['', 'All orders'],
  ['pending', 'Pending'],
  ['paid', 'Paid'],
  ['processing', 'Processing'],
  ['shipped', 'Shipped'],
  ['ready_for_pickup', 'Ready for pickup'],
  ['completed', 'Completed'],
  ['cancelled', 'Cancelled'],
];

export default function DashboardOrders() {
  useDocumentTitle('My orders');
  const toast = useToast();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    api.get('/orders')
      .then((res) => { if (active) setRows(res.data.data || []); })
      .catch((err) => toast.error(apiError(err, 'We could not load your orders.')))
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [toast]);

  const visible = filter ? rows.filter((o) => o.status === filter) : rows;

  return (
    <DashPage
      eyebrow="Shop"
      title="My orders"
      text="Track deliveries, review what you bought and download receipts for every Crown Drive shop order."
      action={(
        <Stack direction="row" spacing={1.4}>
          <TextField select size="small" value={filter} onChange={(e) => setFilter(e.target.value)} sx={{ minWidth: 170 }}>
            {FILTERS.map(([value, label]) => <MenuItem key={value || 'all'} value={value}>{label}</MenuItem>)}
          </TextField>
          <Button component={Link} to="/products" variant="contained">Shop now</Button>
        </Stack>
      )}
    >
      {loading ? (
        <Stack spacing={1.6}>{[...Array(3)].map((_, i) => <Skeleton key={i} variant="rounded" height={112} sx={{ bgcolor: 'rgba(255,255,255,0.04)' }} />)}</Stack>
      ) : visible.length === 0 ? (
        <EmptyState
          icon={<ShoppingBagOutlinedIcon sx={{ fontSize: 44 }} />}
          title="No orders to show"
          text={filter ? 'No orders match that status.' : 'Browse the shop for parts, accessories and care essentials.'}
          action={<Button component={Link} to="/products" variant="contained">Explore the shop</Button>}
        />
      ) : (
        <Stack spacing={1.6}>
          {visible.map((o) => (
            <Box
              key={o.id}
              component={Link}
              to={`/dashboard/orders/${o.reference}`}
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', sm: '1fr auto' },
                gap: 2, alignItems: 'center',
                p: 2.4, borderRadius: '14px', border: '1px solid rgba(200,162,74,0.13)', bgcolor: '#0e0e0e',
                textDecoration: 'none', color: 'inherit',
                transition: 'border-color .25s ease, transform .25s ease',
                '&:hover': { borderColor: 'rgba(200,162,74,0.36)', transform: 'translateY(-2px)' },
              }}
            >
              <Box sx={{ minWidth: 0 }}>
                <Stack direction="row" spacing={1.2} alignItems="center" flexWrap="wrap">
                  <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 22 }}>{o.reference}</Typography>
                  <StatusChip status={o.status} />
                  {o.payment_status && o.payment_status !== o.status && (
                    <Typography sx={{ fontSize: 10.5, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'text.secondary' }}>
                      Payment: {o.payment_status.replace(/_/g, ' ')}
                    </Typography>
                  )}
                </Stack>
                <Typography sx={{ fontSize: 12.5, color: 'text.secondary', mt: 0.7 }}>
                  {dateShort(o.created_at)} · {o.item_count ?? 0} {o.item_count === 1 ? 'item' : 'items'} · {o.delivery_type === 'pickup' ? 'Branch pickup' : 'Delivery'}
                </Typography>
              </Box>
              <Stack direction="row" spacing={2} alignItems="center" justifyContent={{ xs: 'space-between', sm: 'flex-end' }}>
                <Box sx={{ textAlign: 'right' }}>
                  <Typography sx={{ fontSize: 10.5, letterSpacing: '0.18em', textTransform: 'uppercase', color: 'text.secondary' }}>Total</Typography>
                  <Typography sx={{ fontSize: 19, fontWeight: 700, color: '#E6CD8A' }}>{money2(o.total)}</Typography>
                </Box>
                <Button size="small" endIcon={<ArrowForwardIcon sx={{ fontSize: 15 }} />}>Details</Button>
              </Stack>
            </Box>
          ))}
        </Stack>
      )}
    </DashPage>
  );
}
