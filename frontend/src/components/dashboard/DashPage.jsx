import { Box, Stack, Typography } from '@mui/material';

/**
 * Standard header for customer dashboard pages.
 */
export default function DashPage({ eyebrow, title, text, action, children }) {
  return (
    <Box>
      <Stack
        direction={{ xs: 'column', md: 'row' }}
        justifyContent="space-between"
        alignItems={{ xs: 'flex-start', md: 'flex-end' }}
        spacing={2}
        sx={{ mb: { xs: 3, md: 4 } }}
      >
        <Box>
          {eyebrow && <Typography className="eyebrow" sx={{ mb: 1 }}>{eyebrow}</Typography>}
          <Typography sx={{ fontFamily: '"Cormorant Garamond", Georgia, serif', fontSize: { xs: 30, md: 38 }, lineHeight: 1.05 }}>
            {title}
          </Typography>
          {text && <Typography sx={{ color: 'text.secondary', mt: 1, fontSize: 13.5, maxWidth: 660, lineHeight: 1.7 }}>{text}</Typography>}
        </Box>
        {action}
      </Stack>
      {children}
    </Box>
  );
}
