import { useState } from 'react';
import { Box, Button, Chip, Divider, Stack, Typography, IconButton, Tooltip } from '@mui/material';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import FavoriteIcon from '@mui/icons-material/Favorite';
import ArrowOutwardIcon from '@mui/icons-material/ArrowOutward';
import SettingsIcon from '@mui/icons-material/Settings';
import LocalGasStationIcon from '@mui/icons-material/LocalGasStation';
import EventSeatIcon from '@mui/icons-material/EventSeat';
import StarIcon from '@mui/icons-material/Star';
import { Link, useNavigate } from 'react-router-dom';
import SmartImage from './SmartImage';
import { imageFor, money, vehicleName } from '../../lib/format';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import api from '../../lib/api';
import { TiltedCard } from '../reactbits';

export default function VehicleCard({ vehicle, mode = 'rent', favorite = false, onFavoriteChange, compact = false }) {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [isFav, setIsFav] = useState(favorite);

  const price = mode === 'sale' ? vehicle.sale_price ?? vehicle.price : vehicle.rental_price_daily;
  const detailPath = `/vehicles/${vehicle.slug}${mode === 'sale' ? '?mode=sale' : ''}`;

  const toggleFav = async (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (!user) {
      toast.info('Sign in to save favourites');
      navigate('/login', { state: { from: detailPath } });
      return;
    }
    try {
      if (isFav) {
        await api.delete(`/account/favorites/${vehicle.id}`);
        setIsFav(false);
        onFavoriteChange?.(false);
      } else {
        await api.post(`/account/favorites/${vehicle.id}`);
        setIsFav(true);
        onFavoriteChange?.(true);
        toast.success('Saved to your garage');
      }
    } catch {
      toast.error('Could not update favourites');
    }
  };

  return (
    <TiltedCard max={3} sx={{ height: '100%', minWidth: 0 }}>
      <Box
        className="card-hover"
        component={Link}
        to={detailPath}
        sx={{
          display: 'block',
          background: '#141414',
          border: '1px solid rgba(200,162,74,0.12)',
          borderRadius: '14px',
          overflow: 'hidden',
          textDecoration: 'none',
          height: '100%',
        }}
      >
        <Box sx={{ position: 'relative' }}>
          <SmartImage src={imageFor(vehicle)} alt={vehicleName(vehicle)} seed={vehicle.id?.length || 1} ratio={compact ? '16/11' : '16/10'} imgSx={{ '&:hover': {} }} />
          <Box sx={{ position: 'absolute', top: 12, left: 12, display: 'flex', gap: 1 }}>
            {vehicle.is_featured && <Chip size="small" label="Featured" sx={{ bgcolor: 'rgba(200,162,74,0.92)', color: '#080808', fontWeight: 700, height: 24 }} />}
            {vehicle.availability === false && <Chip size="small" label="Booked" color="error" sx={{ height: 24 }} />}
          </Box>
          <Tooltip title={isFav ? 'Remove from favourites' : 'Save to favourites'}>
            <IconButton
              onClick={toggleFav}
              size="small"
              sx={{ position: 'absolute', top: 10, right: 10, bgcolor: 'rgba(7,7,7,0.55)', backdropFilter: 'blur(8px)', '&:hover': { bgcolor: 'rgba(7,7,7,0.8)' } }}
            >
              {isFav ? <FavoriteIcon fontSize="small" sx={{ color: '#C8A24A' }} /> : <FavoriteBorderIcon fontSize="small" />}
            </IconButton>
          </Tooltip>
        </Box>

        <Box sx={{ p: 2.4 }}>
          <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1}>
            <Box sx={{ minWidth: 0 }}>
              <Typography sx={{ fontSize: 10.5, letterSpacing: '0.22em', textTransform: 'uppercase', color: 'text.secondary' }}>
                {vehicle.category}
              </Typography>
              <Typography sx={{ fontFamily: '"Cormorant Garamond", Georgia, serif', fontSize: 22, fontWeight: 600, mt: 0.4, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {vehicleName(vehicle)}
              </Typography>
            </Box>
            <Stack direction="row" alignItems="center" spacing={0.4} sx={{ mt: 0.4 }}>
              <StarIcon sx={{ fontSize: 14, color: '#C8A24A' }} />
              <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>{Number(vehicle.rating || 5).toFixed(1)}</Typography>
            </Stack>
          </Stack>

          <Stack direction="row" useFlexGap spacing={1.4} sx={{ mt: 1.6, color: 'text.secondary', flexWrap: 'wrap' }}>
            <Stack direction="row" spacing={0.5} alignItems="center">
              <EventSeatIcon sx={{ fontSize: 14 }} /><Typography sx={{ fontSize: 12 }}>{vehicle.seats} seats</Typography>
            </Stack>
            <Stack direction="row" spacing={0.5} alignItems="center">
              <SettingsIcon sx={{ fontSize: 14 }} /><Typography sx={{ fontSize: 12 }}>{vehicle.transmission}</Typography>
            </Stack>
            <Stack direction="row" spacing={0.5} alignItems="center">
              <LocalGasStationIcon sx={{ fontSize: 14 }} /><Typography sx={{ fontSize: 12 }}>{vehicle.fuel_type}</Typography>
            </Stack>
          </Stack>

          <Divider sx={{ my: 2, borderColor: 'rgba(200,162,74,0.12)' }} />

          <Stack direction="row" alignItems="flex-end" gap={1} flexWrap="wrap" justifyContent="space-between">
            <Box>
              {mode === 'sale' && vehicle.market_price && Number(vehicle.market_price) > Number(price) ? (
                <Typography sx={{ fontSize: 12, color: 'text.secondary', textDecoration: 'line-through' }}>{money(vehicle.market_price)}</Typography>
              ) : null}
              <Typography sx={{ fontFamily: '"Cormorant Garamond", Georgia, serif', fontSize: 25, fontWeight: 700, color: '#E6CD8A', lineHeight: 1 }}>
                {money(price)}
              </Typography>
              <Typography sx={{ fontSize: 11, color: 'text.secondary', mt: 0.4 }}>{mode === 'sale' ? 'Sale price' : 'per day'}</Typography>
            </Box>
            <Button
              size="small"
              variant="outlined"
              endIcon={<ArrowOutwardIcon sx={{ fontSize: 15 }} />}
              sx={{ borderColor: 'rgba(200,162,74,0.35)', fontSize: 12 }}
            >
              {mode === 'sale' ? 'View' : 'Book'}
            </Button>
          </Stack>
        </Box>
      </Box>
    </TiltedCard>
  );
}
