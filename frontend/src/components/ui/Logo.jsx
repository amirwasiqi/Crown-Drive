import { Box, Typography } from '@mui/material';
import { Link } from 'react-router-dom';

export default function Logo({ size = 'md', to = '/', light = false }) {
  const scale = size === 'lg' ? 1.35 : size === 'sm' ? 0.82 : 1;
  return (
    <Box
      component={Link}
      to={to}
      sx={{ display: 'inline-flex', alignItems: 'center', gap: 1.4, textDecoration: 'none' }}
    >
      <Box
        sx={{
          width: 34 * scale,
          height: 34 * scale,
          borderRadius: '9px',
          display: 'grid',
          placeItems: 'center',
          background: 'linear-gradient(135deg,#E6CD8A,#C8A24A 55%,#9C7C2E)',
          boxShadow: '0 6px 22px rgba(200,162,74,0.28)',
          flexShrink: 0,
        }}
      >
        <svg viewBox="0 0 40 40" width={22 * scale} height={22 * scale} aria-hidden>
          <path d="M6 30 L15 10 L20 10 L29 30 L23.5 30 L21.6 25 L13.4 25 L11.5 30 Z" fill="#080808" />
          <path d="M15.2 20.7 L17.5 14.6 L19.8 20.7 Z" fill="#C8A24A" />
          <rect x="27.5" y="10" width="4.5" height="20" rx="1" fill="#080808" />
        </svg>
      </Box>
      <Box sx={{ lineHeight: 1 }}>
        <Typography
          sx={{
            fontFamily: '"Cormorant Garamond", Georgia, serif',
            fontWeight: 700,
            fontSize: 24 * scale,
            letterSpacing: '0.04em',
            color: light ? '#080808' : 'cream',
          }}
        >
          Auto<span className="gold-text">Lux</span>
        </Typography>
        <Typography sx={{ fontSize: 8.5 * scale, letterSpacing: '0.34em', color: 'text.secondary', textTransform: 'uppercase', mt: 0.4 }}>
          Premium automotive
        </Typography>
      </Box>
    </Box>
  );
}
