import { useEffect, useMemo, useState } from 'react';
import {
  Box, Breadcrumbs, Button, Chip, CircularProgress, Link as MuiLink, Stack, Typography,
} from '@mui/material';
import AddShoppingCartIcon from '@mui/icons-material/AddShoppingCart';
import RemoveIcon from '@mui/icons-material/Remove';
import AddIcon from '@mui/icons-material/Add';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import CachedIcon from '@mui/icons-material/Cached';
import ShieldIcon from '@mui/icons-material/Shield';
import StarIcon from '@mui/icons-material/Star';
import NavigateNextIcon from '@mui/icons-material/NavigateNext';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Section, SectionHeading } from '../components/ui/Section';
import SmartImage from '../components/ui/SmartImage';
import ProductCard from '../components/ui/ProductCard';
import { LoadingBlock, useDocumentTitle } from '../components/ui/Common';
import { FadeIn } from '../components/reactbits';
import { publicApi, apiError } from '../lib/api';
import { imageFor, money2 } from '../lib/format';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';

export default function ProductDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { add } = useCart();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [qty, setQty] = useState(1);
  const [activeImage, setActiveImage] = useState(0);
  const [adding, setAdding] = useState(false);
  const [tab, setTab] = useState('description');

  useDocumentTitle(data?.product?.name || 'Product');

  useEffect(() => {
    let live = true;
    setLoading(true);
    setNotFound(false);
    setActiveImage(0);
    setQty(1);
    publicApi.product(slug)
      .then((res) => { if (live) setData(res.data.data); })
      .catch(() => { if (live) setNotFound(true); })
      .finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [slug]);

  const product = data?.product;
  const images = useMemo(() => {
    if (!product) return [];
    const list = Array.isArray(product.images) ? product.images : [];
    return list.length ? list : [imageFor(product)].filter(Boolean);
  }, [product]);

  const specs = useMemo(() => {
    const s = product?.specs;
    if (!s || typeof s !== 'object') return [];
    return Object.entries(s);
  }, [product]);

  const handleAdd = async () => {
    if (!product) return;
    setAdding(true);
    try {
      await add(product.id, qty);
      toast.success(`${qty} × ${product.name} added to your cart`);
    } catch (err) {
      toast.error(apiError(err));
    } finally {
      setAdding(false);
    }
  };

  const buyNow = async () => {
    if (!product) return;
    try {
      await add(product.id, qty);
      navigate('/checkout');
    } catch (err) {
      toast.error(apiError(err));
    }
  };

  if (loading) return <Section><LoadingBlock height={480} /></Section>;

  if (notFound || !product) {
    return (
      <Section>
        <Stack spacing={2} alignItems="center" sx={{ py: 10, textAlign: 'center' }}>
          <Typography variant="h2" sx={{ fontSize: 40 }}>Product not found</Typography>
          <Typography sx={{ color: 'text.secondary' }}>This item may have been retired from the shop.</Typography>
          <Button component={Link} to="/products" variant="contained">Back to the shop</Button>
        </Stack>
      </Section>
    );
  }

  const outOfStock = Number(product.stock) <= 0;
  const discount = product.compare_at_price && Number(product.compare_at_price) > Number(product.price)
    ? Math.round((1 - Number(product.price) / Number(product.compare_at_price)) * 100)
    : 0;

  return (
    <Section>
      <Breadcrumbs separator={<NavigateNextIcon sx={{ fontSize: 15 }} />} sx={{ mb: 3, fontSize: 12.5 }}>
        <MuiLink component={Link} to="/" underline="hover" color="inherit">Home</MuiLink>
        <MuiLink component={Link} to="/products" underline="hover" color="inherit">Shop</MuiLink>
        {product.category_name && (
          <MuiLink component={Link} to={`/products?category=${product.category_slug}`} underline="hover" color="inherit">{product.category_name}</MuiLink>
        )}
        <Typography sx={{ fontSize: 12.5, color: 'text.secondary' }}>{product.name}</Typography>
      </Breadcrumbs>

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1.1fr 1fr' }, gap: { xs: 3, md: 6 } }}>
        <Box>
          <Box sx={{ borderRadius: '16px', overflow: 'hidden', border: '1px solid rgba(200,162,74,0.16)' }}>
            <SmartImage src={images[activeImage]} alt={product.name} ratio="4/3" seed={product.name.length} imgSx={{ transition: 'transform .6s' }} />
          </Box>
          {images.length > 1 && (
            <Stack direction="row" spacing={1.2} sx={{ mt: 1.4, overflowX: 'auto', pb: 0.5 }}>
              {images.map((src, i) => (
                <Box
                  key={`${src}-${i}`}
                  onClick={() => setActiveImage(i)}
                  sx={{
                    width: 86, height: 66, flexShrink: 0, borderRadius: 1.5, overflow: 'hidden', cursor: 'pointer',
                    border: `1px solid ${i === activeImage ? 'rgba(200,162,74,0.7)' : 'rgba(200,162,74,0.14)'}`,
                    opacity: i === activeImage ? 1 : 0.65,
                  }}
                >
                  <SmartImage src={src} ratio="4/3" seed={i} />
                </Box>
              ))}
            </Stack>
          )}
        </Box>

        <Box>
          <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
            {product.category_name && <Chip size="small" label={product.category_name} variant="outlined" sx={{ borderColor: 'rgba(200,162,74,0.35)' }} />}
            {product.featured && <Chip size="small" label="Best seller" sx={{ bgcolor: 'rgba(200,162,74,0.9)', color: '#080808' }} />}
          </Stack>
          <Typography variant="h1" sx={{ fontSize: { xs: 36, md: 46 }, lineHeight: 1.1 }}>{product.name}</Typography>
          <Stack direction="row" spacing={1.2} alignItems="center" sx={{ mt: 1.2 }}>
            <Stack direction="row" spacing={0.3}>
              {[0, 1, 2, 3, 4].map((i) => (
                <StarIcon key={i} sx={{ fontSize: 16, color: Number(product.rating || 5) > i ? '#C8A24A' : 'rgba(200,162,74,0.25)' }} />
              ))}
            </Stack>
            <Typography sx={{ fontSize: 12.5, color: 'text.secondary' }}>{Number(product.rating || 5).toFixed(1)} · {product.sku}</Typography>
          </Stack>

          <Stack direction="row" spacing={1.6} alignItems="baseline" sx={{ mt: 2.6 }}>
            <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 44, fontWeight: 700, color: 'gold', lineHeight: 1 }}>{money2(product.price)}</Typography>
            {discount > 0 && (
              <>
                <Typography sx={{ color: 'text.secondary', textDecoration: 'line-through', fontSize: 17 }}>{money2(product.compare_at_price)}</Typography>
                <Chip size="small" label={`−${discount}%`} color="success" />
              </>
            )}
          </Stack>
          <Typography sx={{ mt: 0.6, fontSize: 12.5, color: outOfStock ? 'error.main' : 'success.main' }}>
            {outOfStock ? 'Currently out of stock' : `${product.stock} in stock — ready to ship`}
          </Typography>

          <Typography sx={{ mt: 2.4, color: 'text.secondary', fontSize: 14.5, lineHeight: 1.85 }}>
            {product.description || 'A considered addition to any garage, chosen by the Crown Drive workshop for quality and longevity.'}
          </Typography>

          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.6} sx={{ mt: 3.4 }}>
            <Stack direction="row" alignItems="center" sx={{ border: '1px solid rgba(200,162,74,0.3)', borderRadius: 1, height: 44 }}>
              <Button size="small" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1} sx={{ minWidth: 40 }}><RemoveIcon fontSize="small" /></Button>
              <Typography sx={{ minWidth: 34, textAlign: 'center', fontSize: 14 }}>{qty}</Typography>
              <Button size="small" onClick={() => setQty((q) => Math.min(Number(product.stock) || 1, q + 1))} disabled={qty >= Number(product.stock)} sx={{ minWidth: 40 }}><AddIcon fontSize="small" /></Button>
            </Stack>
            <Button variant="contained" size="large" startIcon={<AddShoppingCartIcon />} onClick={handleAdd} disabled={outOfStock || adding} sx={{ flex: 1, height: 44 }}>
              {adding ? <CircularProgress size={18} sx={{ color: '#080808' }} /> : 'Add to cart'}
            </Button>
          </Stack>
          <Button variant="outlined" fullWidth size="large" onClick={buyNow} disabled={outOfStock} sx={{ mt: 1.4, height: 44 }}>
            Buy it now
          </Button>

          <Stack spacing={1.2} sx={{ mt: 3 }}>
            {[
              [<LocalShippingIcon key="s" sx={{ fontSize: 18 }} />, 'Free standard shipping on orders over $150'],
              [<CachedIcon key="r" sx={{ fontSize: 18 }} />, '30-day returns on unopened products'],
              [<ShieldIcon key="p" sx={{ fontSize: 18 }} />, 'Secure checkout · Stripe, PayPal or Apple Pay'],
            ].map(([icon, text]) => (
              <Stack key={text} direction="row" spacing={1.2} alignItems="center" sx={{ color: 'text.secondary' }}>
                <Box sx={{ color: 'gold', display: 'flex' }}>{icon}</Box>
                <Typography sx={{ fontSize: 12.5 }}>{text}</Typography>
              </Stack>
            ))}
          </Stack>
        </Box>
      </Box>

      <Box sx={{ mt: { xs: 6, md: 9 } }}>
        <Stack direction="row" spacing={3} sx={{ borderBottom: '1px solid rgba(200,162,74,0.16)', mb: 3 }}>
          {[['description', 'Description'], ['specs', 'Specifications'], ['shipping', 'Shipping & returns']].map(([key, label]) => (
            <Button key={key} onClick={() => setTab(key)} sx={{ pb: 1.2, borderRadius: 0, color: tab === key ? 'gold' : 'text.secondary', borderBottom: tab === key ? '2px solid #C8A24A' : '2px solid transparent' }}>
              {label}
            </Button>
          ))}
        </Stack>
        {tab === 'description' && (
          <Typography sx={{ color: 'text.secondary', fontSize: 14.5, lineHeight: 1.9, maxWidth: 780 }}>
            {product.description || 'No further description is available for this product yet. Contact our team for details.'}
          </Typography>
        )}
        {tab === 'specs' && (
          specs.length ? (
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1.4, maxWidth: 860 }}>
              {specs.map(([key, value]) => (
                <Stack key={key} direction="row" justifyContent="space-between" sx={{ p: 1.6, border: '1px solid rgba(200,162,74,0.12)', borderRadius: 1.5 }}>
                  <Typography sx={{ fontSize: 13, color: 'text.secondary', textTransform: 'capitalize' }}>{key.replace(/[_-]/g, ' ')}</Typography>
                  <Typography sx={{ fontSize: 13, fontWeight: 500 }}>{String(value)}</Typography>
                </Stack>
              ))}
            </Box>
          ) : <Typography sx={{ color: 'text.secondary', fontSize: 14 }}>No specifications listed.</Typography>
        )}
        {tab === 'shipping' && (
          <Stack spacing={1.6} sx={{ maxWidth: 780 }}>
            {[
              'Standard shipping is $12 and free for orders above $150. Orders ship within one business day from our fulfilment partner.',
              'Expedited shipping is available at checkout for in-stock items. Delivery estimates are shown before payment.',
              'Unopened products may be returned within 30 days of delivery for a full refund. Return shipping is complimentary on defective items.',
              'For damaged deliveries, contact support within 48 hours with photographs and we will replace the item immediately.',
            ].map((text) => (
              <Typography key={text} sx={{ color: 'text.secondary', fontSize: 14, lineHeight: 1.85 }}>• {text}</Typography>
            ))}
          </Stack>
        )}
      </Box>

      {data?.related?.length > 0 && (
        <Box sx={{ mt: { xs: 8, md: 11 } }}>
          <SectionHeading eyebrow="Complete the set" title="You may also like" />
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' }, gap: 2.2 }}>
            {data.related.map((p, i) => (
              <FadeIn key={p.id} delay={i * 0.04}><ProductCard product={p} /></FadeIn>
            ))}
          </Box>
        </Box>
      )}
    </Section>
  );
}
