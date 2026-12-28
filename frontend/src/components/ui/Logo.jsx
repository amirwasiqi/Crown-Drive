import { Box, Typography } from '@mui/material';
import { Link } from 'react-router-dom';

export default function Logo({ size = 'md', to = '/', light = false }) {
  const scale = size === 'lg' ? 1.35 : size === 'sm' ? 0.82 : 1;
  return (
    <Box
      component={Link}
      to={to}
      aria-label="Crown Drive home"
      dir="ltr"
      sx={{
        display: 'inline-flex', alignItems: 'center', gap: 1, flexShrink: 0,
        whiteSpace: 'nowrap', textDecoration: 'none', color: light ? '#080808' : 'text.primary',
        fontSize: { xs: 22 * scale, sm: 26 * scale },
      }}
    >
      <svg viewBox="0 0 48 48" width="1.55em" height="1.55em" aria-hidden="true">
        <path fill="#e6cd8a" d="m5 13 12 8 7-13 7 13 12-8-6 19H26l-2-11-2 11H11z" />
        <path fill="#c8a24a" d="M12 35h24v3H12z" />
      </svg>
      <Typography component="span" sx={{ fontFamily: '"Cormorant Garamond", Georgia, serif', fontSize: 'inherit', fontWeight: 700, lineHeight: 1.1 }}>
        Crown <span className="gold-text">Drive</span>
      </Typography>
    </Box>
  );
}
