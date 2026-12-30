import { Box, Button, Chip, Stack, Typography } from '@mui/material';
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined';
import PhoneOutlinedIcon from '@mui/icons-material/PhoneOutlined';
import DirectionsCarOutlinedIcon from '@mui/icons-material/DirectionsCarOutlined';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import { Link } from 'react-router-dom';
import { branchImage, stateName } from '../../lib/branches';
import SmartImage from './SmartImage';

export default function BranchCard({ branch, index = 0 }) {
  const comingSoon = branch.status === 'coming_soon';
  const rentals = Number(branch.rental_fleet ?? 0);
  const location = [branch.state, branch.zip].filter(Boolean).join(' ');

  return (
    <Box
      component="article"
      sx={{
        borderRadius: '14px', overflow: 'hidden', bgcolor: '#111110',
        border: '1px solid', borderColor: 'divider', height: '100%',
        display: 'flex', flexDirection: 'column', transition: 'border-color .25s',
        '&:hover, &:focus-within': { borderColor: 'rgba(200,162,74,0.58)' },
        '@media (hover: hover)': { '&:hover img': { transform: 'scale(1.045)' } },
      }}
    >
      <Box sx={{
        position: 'relative', minHeight: 'clamp(165px, 14vw, 195px)', p: 2.5,
        display: 'flex', flexDirection: 'column', justifyContent: 'flex-end',
        isolation: 'isolate',
        '&::before': {
          content: '""', position: 'absolute', inset: 0, zIndex: -1,
          background: 'linear-gradient(180deg, transparent 20%, rgba(6,6,6,.55) 55%, rgba(6,6,6,.94) 100%)',
        },
      }}>
        <SmartImage src={branchImage(branch.slug)} alt="" seed={index} ratio="auto"
          sx={{ position: 'absolute', inset: 0, zIndex: -2 }} />
        <Chip
          size="small"
          icon={comingSoon ? undefined : <DirectionsCarOutlinedIcon />}
          label={comingSoon ? 'Coming soon' : `${rentals} ${rentals === 1 ? 'rental' : 'rentals'}`}
          sx={{
            alignSelf: 'flex-end', mt: -0.75, mr: -0.75, mb: 'auto', px: 0.4, height: 28,
            fontSize: 12, fontWeight: 500, borderRadius: '6px', bgcolor: 'rgba(9,9,9,.8)',
            border: '1px solid rgba(255,255,255,.15)', backdropFilter: 'blur(8px)',
            '& .MuiChip-icon': { fontSize: 16, color: 'primary.light' },
          }}
        />
        <Typography className="eyebrow" sx={{ mt: 2, mb: 0.5, '&&': { color: 'primary.light' }, textShadow: '0 1px 4px #000' }}>
          {stateName(branch.state)}
        </Typography>
        <Typography variant="h2" sx={{ fontSize: { xs: 32, md: 35 }, lineHeight: 1 }}>
          {branch.city}
        </Typography>
      </Box>
      <Stack spacing={1} sx={{
        p: 2.5, flex: 1, color: 'text.secondary', fontSize: 14,
        '& svg': { color: 'primary.main', fontSize: 18, flexShrink: 0 },
      }}>
        <Stack direction="row" spacing={1.25} alignItems="flex-start">
          <PlaceOutlinedIcon sx={{ mt: 0.25 }} />
          <Typography variant="inherit">{[branch.address, location].filter(Boolean).join(', ')}</Typography>
        </Stack>
        {branch.phone && (
          <Stack component="a" direction="row" spacing={1.25} alignItems="center"
            href={`tel:${branch.phone.replace(/[^+\d]/g, '')}`}
            sx={{ alignSelf: 'flex-start', '&:hover': { color: 'primary.light' } }}>
            <PhoneOutlinedIcon />
            <span dir="ltr">{branch.phone}</span>
          </Stack>
        )}
      </Stack>
      <Button
        component={Link}
        to={`/branches/${branch.slug}`}
        aria-label={`View branch in ${branch.city}`}
        endIcon={<ArrowForwardIcon className="flip-rtl" />}
        sx={{
          borderTop: '1px solid', borderColor: 'divider', borderRadius: 0, py: 1.6,
          justifyContent: 'space-between', color: 'primary.light', fontSize: 14,
          '&.Mui-focusVisible': { outlineOffset: -3 },
        }}
      >
        View branch
      </Button>
    </Box>
  );
}
