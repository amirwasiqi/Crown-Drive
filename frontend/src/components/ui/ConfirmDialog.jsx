import { useState } from 'react';
import {
  Button, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, Typography,
} from '@mui/material';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';

export default function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title = 'Are you sure?',
  text,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  loading = false,
  children,
}) {
  const [busy, setBusy] = useState(false);

  const handleConfirm = async () => {
    setBusy(true);
    try {
      await onConfirm?.();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onClose={busy || loading ? undefined : onClose} maxWidth="xs" fullWidth>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1.4, fontFamily: '"Cormorant Garamond", serif', fontSize: 26 }}>
        {destructive && <WarningAmberIcon sx={{ color: '#D96C6C' }} />}
        {title}
      </DialogTitle>
      <DialogContent>
        {text && <Typography sx={{ color: 'text.secondary', fontSize: 14, lineHeight: 1.7 }}>{text}</Typography>}
        {children}
      </DialogContent>
      <DialogActions sx={{ p: 2.4 }}>
        <Button onClick={onClose} disabled={busy || loading}>{cancelLabel}</Button>
        <Button
          onClick={handleConfirm}
          variant="contained"
          color={destructive ? 'error' : 'primary'}
          disabled={busy || loading}
        >
          {busy || loading ? <CircularProgress size={18} sx={{ color: destructive ? '#fff' : '#080808' }} /> : confirmLabel}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
