import {
  Box, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, Typography,
} from '@mui/material';

/**
 * Shared modal shell for admin create / edit flows.
 */
export default function AdminDialog({
  open, onClose, title, subtitle, maxWidth = 'sm', actions, children, loading = false,
}) {
  return (
    <Dialog open={open} onClose={loading ? undefined : onClose} maxWidth={maxWidth} fullWidth>
      <DialogTitle sx={{ pb: 1 }}>
        <Typography sx={{ fontFamily: '"Cormorant Garamond", Georgia, serif', fontSize: 27, lineHeight: 1.15 }}>
          {title}
        </Typography>
        {subtitle && (
          <Typography sx={{ fontSize: 12, color: 'text.secondary', mt: 0.5 }}>{subtitle}</Typography>
        )}
      </DialogTitle>
      <DialogContent sx={{ pt: 1.5 }}>
        <Box sx={{ py: 1 }}>{children}</Box>
      </DialogContent>
      {actions && <DialogActions sx={{ px: 3, pb: 2.4, pt: 1 }}>{actions}</DialogActions>}
      {loading && (
        <Box sx={{ display: 'grid', placeItems: 'center', pb: 2 }}>
          <CircularProgress size={22} sx={{ color: 'gold' }} />
        </Box>
      )}
    </Dialog>
  );
}
