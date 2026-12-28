import { Box, Button, Chip, CircularProgress, Stack, Typography } from '@mui/material';
import InboxIcon from '@mui/icons-material/Inbox';
import { useEffect } from 'react';
import { statusColor, titleize } from '../../lib/format';

export function PageLoader({ label = 'Preparing your experience…' }) {
  return (
    <Box sx={{ minHeight: '55vh', display: 'grid', placeItems: 'center', gap: 2 }}>
      <Stack alignItems="center" spacing={2}>
        <CircularProgress size={34} thickness={2.5} sx={{ color: 'gold' }} />
        <Typography sx={{ color: 'text.secondary', fontSize: 13, letterSpacing: '0.18em', textTransform: 'uppercase' }}>{label}</Typography>
      </Stack>
    </Box>
  );
}

export function LoadingBlock({ height = 200 }) {
  return <Box sx={{ height, display: 'grid', placeItems: 'center' }}><CircularProgress size={26} thickness={2.5} sx={{ color: 'gold' }} /></Box>;
}

export function EmptyState({ title = 'Nothing here yet', text, action, icon }) {
  return (
    <Box sx={{ py: 8, px: 3, textAlign: 'center', border: '1px dashed rgba(200,162,74,0.24)', borderRadius: '14px', bgcolor: 'rgba(255,255,255,0.01)' }}>
      <Box sx={{ color: 'gold', mb: 1.5 }}>{icon || <InboxIcon sx={{ fontSize: 40 }} />}</Box>
      <Typography sx={{ fontFamily: '"Cormorant Garamond", Georgia, serif', fontSize: 26 }}>{title}</Typography>
      {text && <Typography sx={{ color: 'text.secondary', mt: 1, maxWidth: 440, mx: 'auto', fontSize: 14 }}>{text}</Typography>}
      {action && <Box sx={{ mt: 3 }}>{action}</Box>}
    </Box>
  );
}

export function StatusChip({ status, size = 'small' }) {
  if (!status) return null;
  return (
    <Chip
      size={size}
      label={titleize(status)}
      color={statusColor(status)}
      variant={['default', 'info'].includes(statusColor(status)) ? 'outlined' : 'filled'}
      sx={{ fontWeight: 600, fontSize: 11, letterSpacing: '0.02em' }}
    />
  );
}

export function PageHeader({ eyebrow, title, text, action }) {
  return (
    <Box sx={{ mb: 4, display: 'flex', alignItems: { md: 'flex-end' }, justifyContent: 'space-between', flexDirection: { xs: 'column', md: 'row' }, gap: 2 }}>
      <Box>
        {eyebrow && <Typography className="eyebrow" sx={{ mb: 1 }}>{eyebrow}</Typography>}
        <Typography variant="h1" sx={{ fontSize: { xs: 34, md: 44 }, lineHeight: 1.05 }}>{title}</Typography>
        {text && <Typography sx={{ color: 'text.secondary', mt: 1.2, fontSize: 14.5, maxWidth: 680 }}>{text}</Typography>}
      </Box>
      {action}
    </Box>
  );
}

export function PriceRow({ label, value, strong = false, accent = false }) {
  return (
    <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ py: 0.7 }}>
      <Typography sx={{ fontSize: strong ? 15 : 13.5, color: strong ? 'text.primary' : 'text.secondary', fontWeight: strong ? 600 : 400 }}>{label}</Typography>
      <Typography sx={{ fontSize: strong ? 18 : 13.5, fontWeight: strong ? 700 : 500, color: accent ? 'gold' : 'text.primary' }}>{value}</Typography>
    </Stack>
  );
}

export function useDocumentTitle(title) {
  useEffect(() => {
    const suffix = 'Crown Drive';
    document.title = title ? `${title} · ${suffix}` : `${suffix} — Drive the Extraordinary`;
    return () => { document.title = `${suffix} — Drive the Extraordinary`; };
  }, [title]);
}

export function PrimaryLink({ to, children, ...rest }) {
  return (
    <Button component="a" href={to} variant="contained" {...rest}>{children}</Button>
  );
}
