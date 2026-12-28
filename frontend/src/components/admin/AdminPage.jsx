import { Box, Stack, Typography } from '@mui/material';

/**
 * Consistent page header for the management workspace.
 */
export default function AdminPage({ eyebrow, title, text, actions, children }) {
  return (
    <Box>
      <Stack
        direction={{ xs: 'column', lg: 'row' }}
        justifyContent="space-between"
        alignItems={{ xs: 'flex-start', lg: 'flex-end' }}
        spacing={2}
        sx={{ mb: { xs: 2.6, md: 3.4 } }}
      >
        <Box sx={{ minWidth: 0 }}>
          {eyebrow && (
            <Typography sx={{ fontSize: 9.5, letterSpacing: '0.22em', textTransform: 'uppercase', color: 'gold', mb: 0.8 }}>
              {eyebrow}
            </Typography>
          )}
          <Typography sx={{ fontFamily: '"Cormorant Garamond", Georgia, serif', fontSize: { xs: 28, md: 36 }, lineHeight: 1.05 }}>
            {title}
          </Typography>
          {text && (
            <Typography sx={{ color: 'text.secondary', mt: 0.9, fontSize: 13, maxWidth: 720, lineHeight: 1.7 }}>
              {text}
            </Typography>
          )}
        </Box>
        {actions && <Stack direction="row" spacing={1.2} flexWrap="wrap" alignItems="center">{actions}</Stack>}
      </Stack>
      {children}
    </Box>
  );
}
