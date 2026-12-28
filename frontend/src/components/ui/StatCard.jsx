import { Box, Stack, Typography } from '@mui/material';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import { FadeIn } from '../reactbits';

export default function StatCard({ label, value, hint, icon, accent = false, delta, delay = 0 }) {
  return (
    <FadeIn delay={delay}>
      <Box
        sx={{
          p: { xs: 2.2, md: 2.6 },
          height: '100%',
          borderRadius: '14px',
          border: '1px solid rgba(200,162,74,0.14)',
          background: accent
            ? 'linear-gradient(150deg, rgba(200,162,74,0.16), rgba(200,162,74,0.03) 60%), #101010'
            : 'linear-gradient(160deg, #121212, #0b0b0b)',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1.5}>
          <Typography sx={{ fontSize: 10.5, letterSpacing: '0.2em', textTransform: 'uppercase', color: 'text.secondary' }}>
            {label}
          </Typography>
          {icon && <Box sx={{ color: accent ? 'gold' : 'rgba(200,162,74,0.7)', '& svg': { fontSize: 20 } }}>{icon}</Box>}
        </Stack>
        <Typography
          sx={{
            fontFamily: '"Cormorant Garamond", Georgia, serif',
            fontSize: { xs: 30, md: 36 },
            fontWeight: 700,
            lineHeight: 1.1,
            mt: 1.4,
            color: accent ? '#E6CD8A' : 'cream',
          }}
        >
          {value}
        </Typography>
        <Stack direction="row" alignItems="center" spacing={0.6} sx={{ mt: 0.8 }}>
          {delta && (
            <Stack direction="row" alignItems="center" spacing={0.2} sx={{ color: 'success.main' }}>
              <TrendingUpIcon sx={{ fontSize: 14 }} />
              <Typography sx={{ fontSize: 11.5, fontWeight: 600 }}>{delta}</Typography>
            </Stack>
          )}
          {hint && <Typography sx={{ fontSize: 11.5, color: 'text.secondary' }}>{hint}</Typography>}
        </Stack>
      </Box>
    </FadeIn>
  );
}
