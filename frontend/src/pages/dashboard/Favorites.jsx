import { useEffect, useState } from 'react';
import { Box, Button, Skeleton, Stack, Typography } from '@mui/material';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import { Link } from 'react-router-dom';
import DashPage from '../../components/dashboard/DashPage';
import { EmptyState, useDocumentTitle } from '../../components/ui/Common';
import VehicleCard from '../../components/ui/VehicleCard';
import { api, apiError } from '../../lib/api';
import { useToast } from '../../context/ToastContext';

export default function DashboardFavorites() {
  useDocumentTitle('Saved vehicles');
  const toast = useToast();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    api.get('/account/favorites')
      .then((res) => setRows(res.data.data || []))
      .catch((err) => toast.error(apiError(err, 'We could not load your saved cars.')))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const removeLocal = (id) => setRows((list) => list.filter((v) => v.id !== id));

  return (
    <DashPage
      eyebrow="Your garage"
      title="Saved vehicles"
      text="The cars you have your eye on — compare, book or make an enquiry whenever the moment is right."
      action={<Button component={Link} to="/rentals" variant="contained">Find more cars</Button>}
    >
      {loading ? (
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', xl: 'repeat(3, 1fr)' }, gap: 2 }}>
          {[...Array(3)].map((_, i) => <Skeleton key={i} variant="rounded" height={330} sx={{ bgcolor: 'rgba(255,255,255,0.04)' }} />)}
        </Box>
      ) : rows.length === 0 ? (
        <EmptyState
          icon={<FavoriteBorderIcon sx={{ fontSize: 44 }} />}
          title="Your garage is empty"
          text="Tap the heart on any vehicle to save it here for later."
          action={<Button component={Link} to="/rentals" variant="contained">Explore the fleet</Button>}
        />
      ) : (
        <>
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2.2 }}>
            <Typography sx={{ fontSize: 12.5, color: 'text.secondary' }}>
              {rows.length} saved {rows.length === 1 ? 'vehicle' : 'vehicles'}
            </Typography>
          </Stack>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', xl: 'repeat(3, 1fr)' }, gap: { xs: 2, md: 2.4 } }}>
            {rows.map((vehicle) => (
              <VehicleCard
                key={vehicle.id}
                vehicle={{ ...vehicle, availability: undefined }}
                mode="rent"
                favorite
                onFavoriteChange={(isFav) => { if (!isFav) removeLocal(vehicle.id); }}
              />
            ))}
          </Box>
        </>
      )}
    </DashPage>
  );
}
