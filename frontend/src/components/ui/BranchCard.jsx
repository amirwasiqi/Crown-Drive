import { Box, Button, Chip, Stack, Typography } from '@mui/material';
import PlaceIcon from '@mui/icons-material/Place';
import PhoneIcon from '@mui/icons-material/Phone';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import { Link } from 'react-router-dom';
import SmartImage from './SmartImage';

const BRANCH_IMAGES = [
  'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1449824913935-59a10b8d2000?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1444723121867-7a241cacace9?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1519501025264-65ba15a82390?auto=format&fit=crop&w=1200&q=80',
];

export default function BranchCard({ branch, index = 0 }) {
  return (
    <Box
      className="card-hover"
      sx={{
        borderRadius: '14px',
        overflow: 'hidden',
        background: '#131313',
        border: '1px solid rgba(200,162,74,0.12)',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <Box sx={{ position: 'relative' }}>
        <SmartImage src={BRANCH_IMAGES[index % BRANCH_IMAGES.length]} alt={branch.name} seed={index} ratio="16/9" />
        <Chip
          size="small"
          label={branch.status === 'coming_soon' ? 'Coming soon' : `${branch.rental_fleet ?? 0} rentals`}
          sx={{ position: 'absolute', top: 12, left: 12, bgcolor: 'rgba(7,7,7,0.7)', backdropFilter: 'blur(8px)', height: 24 }}
        />
      </Box>
      <Box sx={{ p: 2.6, display: 'flex', flexDirection: 'column', flex: 1 }}>
        <Typography sx={{ fontFamily: '"Cormorant Garamond", Georgia, serif', fontSize: 24, fontWeight: 600 }}>
          {branch.city}
        </Typography>
        <Typography sx={{ fontSize: 12, letterSpacing: '0.16em', textTransform: 'uppercase', color: 'gold', mt: 0.3 }}>
          {branch.state}
        </Typography>
        <Stack direction="row" spacing={1} alignItems="flex-start" sx={{ mt: 1.6, color: 'text.secondary' }}>
          <PlaceIcon sx={{ fontSize: 15, mt: 0.2 }} />
          <Typography sx={{ fontSize: 13, lineHeight: 1.6 }}>{branch.address}</Typography>
        </Stack>
        {branch.phone && (
          <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 1, color: 'text.secondary' }}>
            <PhoneIcon sx={{ fontSize: 15 }} />
            <Typography sx={{ fontSize: 13 }}>{branch.phone}</Typography>
          </Stack>
        )}
        <Box sx={{ mt: 'auto', pt: 2.2 }}>
          <Button
            component={Link}
            to={`/branches/${branch.slug}`}
            endIcon={<ArrowForwardIcon sx={{ fontSize: 16 }} />}
            fullWidth
            variant="outlined"
            size="small"
            sx={{ borderColor: 'rgba(200,162,74,0.3)' }}
          >
            View branch
          </Button>
        </Box>
      </Box>
    </Box>
  );
}
