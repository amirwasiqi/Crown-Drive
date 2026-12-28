import { Box, Button, Divider, IconButton, Stack, Typography } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import LockIcon from '@mui/icons-material/Lock';
import ShoppingBagOutlinedIcon from '@mui/icons-material/ShoppingBagOutlined';
import { Link } from 'react-router-dom';
import { Section } from '../components/ui/Section';
import { EmptyState, PageHeader, PriceRow, useDocumentTitle } from '../components/ui/Common';
import SmartImage from '../components/ui/SmartImage';
import { money2 } from '../lib/format';
import { useCart } from '../context/CartContext';
import { useSettings } from '../context/SettingsContext';
import { useToast } from '../context/ToastContext';
import { apiError } from '../lib/api';

export default function Cart() {
  useDocumentTitle('Your cart');
  const { items, subtotal, count, update, remove, clear, loading } = useCart();
  const { settings } = useSettings();
  const toast = useToast();
  const shop = settings.shop || {};
  const threshold = Number(shop.freeShippingThreshold ?? 150);
  const standardShipping = Number(shop.standardShipping ?? 12);
  const taxRate = Number(shop.taxRate ?? 0.0825);
  const shipping = subtotal >= threshold || subtotal === 0 ? 0 : standardShipping;
  const tax = Math.round(subtotal * taxRate * 100) / 100;
  const total = subtotal + shipping + tax;

  const changeQty = async (item, qty) => {
    if (qty < 1 || qty > item.stock) return;
    try { await update(item.product_id, qty); } catch (err) { toast.error(apiError(err)); }
  };

  return (
    <Section>
      <PageHeader
        eyebrow="Your selection"
        title="Shopping cart"
        text={`${count} ${count === 1 ? 'item' : 'items'} reserved for you.`}
        action={<Button component={Link} to="/products" variant="outlined">Continue shopping</Button>}
      />

      {items.length === 0 ? (
        <EmptyState
          title="Your cart is empty"
          text="Discover detailing essentials, accessories and gifts from the Crown Drive workshop."
          icon={<ShoppingBagOutlinedIcon sx={{ fontSize: 44 }} />}
          action={<Button component={Link} to="/products" variant="contained" size="large">Browse the shop</Button>}
        />
      ) : (
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1fr 380px' }, gap: 4, alignItems: 'start' }}>
          <Box sx={{ border: '1px solid rgba(200,162,74,0.14)', borderRadius: '14px', overflow: 'hidden', bgcolor: '#0e0e0e' }}>
            {items.map((item, index) => (
              <Box key={item.id} sx={{ p: { xs: 2, md: 2.6 }, borderBottom: index === items.length - 1 ? 'none' : '1px solid rgba(200,162,74,0.1)' }}>
                <Stack direction="row" spacing={{ xs: 1.6, md: 2.4 }}>
                  <SmartImage src={item.image} alt={item.name} ratio="1/1" seed={item.name.length} sx={{ width: { xs: 84, md: 110 }, flexShrink: 0, borderRadius: 2 }} />
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Stack direction="row" justifyContent="space-between" spacing={2}>
                      <Box sx={{ minWidth: 0 }}>
                        <Typography component={Link} to={`/products/${item.slug}`} sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: { xs: 20, md: 24 }, lineHeight: 1.2, '&:hover': { color: 'gold' } }}>
                          {item.name}
                        </Typography>
                        <Typography sx={{ fontSize: 11.5, color: 'text.secondary', mt: 0.3 }}>{item.category_name || 'Crown Drive collection'} · {money2(item.unit_price)} each</Typography>
                      </Box>
                      <IconButton size="small" onClick={async () => { try { await remove(item.product_id); toast.info('Removed from cart'); } catch (err) { toast.error(apiError(err)); } }} aria-label="Remove">
                        <DeleteOutlineIcon fontSize="small" />
                      </IconButton>
                    </Stack>
                    <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} spacing={1.5} sx={{ mt: 2 }}>
                      <Stack direction="row" alignItems="center" sx={{ border: '1px solid rgba(200,162,74,0.26)', borderRadius: 1, width: 'fit-content' }}>
                        <IconButton size="small" disabled={item.qty <= 1 || loading} onClick={() => changeQty(item, item.qty - 1)}><RemoveIcon sx={{ fontSize: 15 }} /></IconButton>
                        <Typography sx={{ px: 1.4, fontSize: 13, minWidth: 30, textAlign: 'center' }}>{item.qty}</Typography>
                        <IconButton size="small" disabled={item.qty >= item.stock || loading} onClick={() => changeQty(item, item.qty + 1)}><AddIcon sx={{ fontSize: 15 }} /></IconButton>
                      </Stack>
                      <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 24, fontWeight: 700, color: 'gold' }}>{money2(item.line_total)}</Typography>
                    </Stack>
                  </Box>
                </Stack>
              </Box>
            ))}
            <Box sx={{ p: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center', bgcolor: '#101010' }}>
              <Button size="small" onClick={async () => { try { await clear(); toast.info('Cart cleared'); } catch (err) { toast.error(apiError(err)); } }} sx={{ color: 'text.secondary', fontSize: 11.5 }}>Clear cart</Button>
              <Button component={Link} to="/products" size="small" sx={{ fontSize: 12 }}>Keep shopping</Button>
            </Box>
          </Box>

          <Box sx={{ border: '1px solid rgba(200,162,74,0.16)', borderRadius: '14px', p: { xs: 2.4, md: 3 }, bgcolor: '#101010', position: { lg: 'sticky' }, top: 100 }}>
            <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 27, mb: 2 }}>Order summary</Typography>
            <Divider sx={{ borderColor: 'rgba(200,162,74,0.12)', mb: 1.4 }} />
            <PriceRow label={`Subtotal (${count} items)`} value={money2(subtotal)} />
            <PriceRow label="Shipping" value={shipping === 0 ? 'Complimentary' : money2(shipping)} />
            <PriceRow label={`Estimated tax (${(taxRate * 100).toFixed(2)}%)`} value={money2(tax)} />
            <Divider sx={{ borderColor: 'rgba(200,162,74,0.12)', my: 1.4 }} />
            <PriceRow label="Total" value={money2(total)} strong accent />
            {subtotal < threshold && (
              <Typography sx={{ fontSize: 12, color: 'text.secondary', mt: 1.4, lineHeight: 1.7 }}>
                Add {money2(threshold - subtotal)} more for complimentary shipping.
              </Typography>
            )}
            <Button component={Link} to="/checkout" variant="contained" size="large" fullWidth endIcon={<ArrowForwardIcon />} sx={{ mt: 2.4 }}>
              Proceed to checkout
            </Button>
            <Stack direction="row" spacing={0.8} alignItems="center" justifyContent="center" sx={{ mt: 1.8, color: 'text.secondary' }}>
              <LockIcon sx={{ fontSize: 14 }} />
              <Typography sx={{ fontSize: 11.5 }}>Secure encrypted checkout</Typography>
            </Stack>
            <Typography sx={{ fontSize: 11, color: 'text.secondary', mt: 1.4, textAlign: 'center' }}>
              Taxes and shipping are confirmed at checkout. Coupons applied on the next step.
            </Typography>
          </Box>
        </Box>
      )}
    </Section>
  );
}
