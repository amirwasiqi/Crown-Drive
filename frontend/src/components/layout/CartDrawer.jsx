import {
  Box, Button, Divider, Drawer, IconButton, Stack, Typography, IconButton as QtyButton,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import ShoppingBagOutlinedIcon from '@mui/icons-material/ShoppingBagOutlined';
import { Link } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { money2 } from '../../lib/format';
import SmartImage from '../ui/SmartImage';
import { useToast } from '../../context/ToastContext';
import { apiError } from '../../lib/api';
import { EmptyState } from '../ui/Common';

export default function CartDrawer() {
  const { items, subtotal, count, drawerOpen, closeDrawer, update, remove, clear, loading } = useCart();
  const toast = useToast();

  const changeQty = async (item, qty) => {
    if (qty < 1) return;
    try { await update(item.product_id, qty); } catch (err) { toast.error(apiError(err)); }
  };

  const removeItem = async (item) => {
    try { await remove(item.product_id); toast.info('Removed from cart'); } catch (err) { toast.error(apiError(err)); }
  };

  return (
    <Drawer
      anchor="right"
      open={drawerOpen}
      onClose={closeDrawer}
      PaperProps={{ sx: { width: 'min(92vw, 420px)', bgcolor: '#0b0b0b', borderLeft: '1px solid rgba(200,162,74,0.18)' } }}
    >
      <Box sx={{ p: 2.6, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Stack direction="row" alignItems="center" spacing={1.2}>
          <ShoppingBagOutlinedIcon sx={{ color: 'gold' }} />
          <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 24 }}>Your cart</Typography>
          <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>({count})</Typography>
        </Stack>
        <IconButton onClick={closeDrawer}><CloseIcon /></IconButton>
      </Box>
      <Divider sx={{ borderColor: 'rgba(200,162,74,0.14)' }} />

      <Box sx={{ p: 2.4, flex: 1, overflowY: 'auto' }}>
        {!items.length ? (
          <EmptyState
            title="Your cart is empty"
            text="Explore the Crown Drive shop for premium care and accessories."
            action={<Button component={Link} to="/products" onClick={closeDrawer} variant="contained" fullWidth>Browse the shop</Button>}
            icon={<ShoppingBagOutlinedIcon sx={{ fontSize: 40 }} />}
          />
        ) : (
          <Stack spacing={2}>
            {items.map((item) => (
              <Box key={item.id} sx={{ display: 'flex', gap: 1.6, border: '1px solid rgba(200,162,74,0.1)', borderRadius: 2, p: 1.2 }}>
                <SmartImage src={item.image} alt={item.name} ratio="1/1" seed={item.name.length} sx={{ width: 76, flexShrink: 0, borderRadius: 1.5 }} />
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography component={Link} to={`/products/${item.slug}`} onClick={closeDrawer} sx={{ fontSize: 13.5, fontWeight: 600, display: 'block', '&:hover': { color: 'gold' } }}>
                    {item.name}
                  </Typography>
                  <Typography sx={{ fontSize: 11.5, color: 'text.secondary' }}>{item.category_name}</Typography>
                  <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mt: 1 }}>
                    <Stack direction="row" alignItems="center" sx={{ border: '1px solid rgba(200,162,74,0.24)', borderRadius: 1 }}>
                      <QtyButton size="small" onClick={() => changeQty(item, item.qty - 1)} disabled={item.qty <= 1} sx={{ p: 0.3 }}><RemoveIcon sx={{ fontSize: 14 }} /></QtyButton>
                      <Typography sx={{ px: 1, fontSize: 12.5, minWidth: 22, textAlign: 'center' }}>{item.qty}</Typography>
                      <QtyButton size="small" onClick={() => changeQty(item, item.qty + 1)} disabled={item.qty >= item.stock} sx={{ p: 0.3 }}><AddIcon sx={{ fontSize: 14 }} /></QtyButton>
                    </Stack>
                    <Typography sx={{ fontSize: 13.5, fontWeight: 600, color: 'gold' }}>{money2(item.line_total)}</Typography>
                  </Stack>
                </Box>
                <IconButton size="small" onClick={() => removeItem(item)} aria-label={`Remove ${item.name}`}><DeleteOutlineIcon sx={{ fontSize: 16 }} /></IconButton>
              </Box>
            ))}

            <Button size="small" color="inherit" onClick={async () => { await clear(); toast.info('Cart cleared'); }} sx={{ alignSelf: 'flex-end', color: 'text.secondary', fontSize: 11 }}>
              Clear cart
            </Button>
          </Stack>
        )}
      </Box>

      {items.length > 0 && (
        <Box sx={{ p: 2.6, borderTop: '1px solid rgba(200,162,74,0.18)', bgcolor: '#101010' }}>
          <Stack direction="row" justifyContent="space-between" sx={{ mb: 0.6 }}>
            <Typography sx={{ color: 'text.secondary', fontSize: 13 }}>Subtotal</Typography>
            <Typography sx={{ fontWeight: 700, fontSize: 18, color: 'gold' }}>{money2(subtotal)}</Typography>
          </Stack>
          <Typography sx={{ fontSize: 11.5, color: 'text.secondary', mb: 2 }}>Taxes and shipping calculated at checkout.</Typography>
          <Button component={Link} to="/checkout" onClick={closeDrawer} variant="contained" fullWidth disabled={loading}>
            Checkout
          </Button>
          <Button component={Link} to="/cart" onClick={closeDrawer} variant="text" fullWidth sx={{ mt: 0.8 }}>View full cart</Button>
        </Box>
      )}
    </Drawer>
  );
}
