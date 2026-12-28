import { Box, Stack, Typography } from '@mui/material';

/**
 * Framed panel used to group admin tables, forms and detail sections.
 */
export default function AdminCard({ title, subtitle, action, children, dense = false, sx }) {
  return (
    <Box
      sx={{
        borderRadius: '14px',
        border: '1px solid rgba(200,162,74,0.14)',
        bgcolor: '#0d0d0d',
        overflow: 'hidden',
        ...sx,
      }}
    >
      {(title || action) && (
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems={{ xs: 'flex-start', sm: 'center' }}
          spacing={1.5}
          sx={{ px: { xs: 2, md: 2.4 }, pt: 2, pb: subtitle ? 0.4 : 1.6, flexWrap: 'wrap' }}
        >
          <Box sx={{ minWidth: 0 }}>
            {title && (
              <Typography sx={{ fontFamily: '"Cormorant Garamond", Georgia, serif', fontSize: 23, lineHeight: 1.2 }}>
                {title}
              </Typography>
            )}
            {subtitle && (
              <Typography sx={{ fontSize: 11.5, color: 'text.secondary', mt: 0.3 }}>{subtitle}</Typography>
            )}
          </Box>
          {action}
        </Stack>
      )}
      <Box sx={{ p: dense ? 0 : { xs: 2, md: 2.4 }, pt: title ? { xs: 1.4, md: 1.6 } : undefined }}>
        {children}
      </Box>
    </Box>
  );
}
