import { useState } from 'react';
import { Box, Button, Chip, Stack, Typography } from '@mui/material';
import AddShoppingCartIcon from '@mui/icons-material/AddShoppingCart';
import StarIcon from '@mui/icons-material/Star';
import { Link } from 'react-router-dom';
import SmartImage from './SmartImage';
import { imageFor, money2 } from '../../lib/format';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';
import { apiError } from '../../lib/api';

export default function ProductCard({ product }) {
  const { add, pendingProduct } = useCart();
  const toast = useToast();
  const [adding, setAdding] = useState(false);
  const image = imageFor(product) || (Array.isArray(product.images) ? product.images[0] : null);
  const outOfStock = Number(product.stock) <= 0;

  const handleAdd = async (event) => {
    event.preventDefault();
    event.stopPropagation();
    setAdding(true);
    try {
      await add(product.id, 1);
      toast.success(`${product.name} added to your cart`);
    } catch (err) {
      toast.error(apiError(err, 'Could not add that product'));
    } finally {
      setAdding(false);
    }
  };

  return (
    <Box
      component={Link}
      to={`/products/${product.slug}`}
      className="card-hover"
      sx={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        borderRadius: '14px',
        overflow: 'hidden',
        border: '1px solid rgba(200,162,74,0.12)',
        bgcolor: '#141414',
      }}
    >
      <Box sx={{ position: 'relative' }}>
        <SmartImage src={image} alt={product.name} seed={product.name?.length || 2} ratio="1/1" sx={{ background: '#101010' }} />
        {product.compare_at_price && Number(product.compare_at_price) > Number(product.price) && (
          <Chip size="small" label="Sale" sx={{ position: 'absolute', top: 10, left: 10, bgcolor: '#C8A24A', color: '#080808', fontWeight: 700, height: 23 }} />
        )}
        {outOfStock && <Chip size="small" label="Sold out" color="error" sx={{ position: 'absolute', top: 10, right: 10, height: 23 }} />}
      </Box>
      <Box sx={{ p: 2.2, display: 'flex', flexDirection: 'column', flex: 1 }}>
        <Typography sx={{ fontSize: 10, letterSpacing: '0.18em', textTransform: 'uppercase', color: 'text.secondary' }}>
          {product.category_name || 'Crown Drive'}
        </Typography>
        <Typography sx={{ fontWeight: 600, fontSize: 15, mt: 0.6, minHeight: 44 }}>{product.name}</Typography>
        <Stack direction="row" alignItems="center" spacing={0.5} sx={{ mt: 0.4 }}>
          <StarIcon sx={{ fontSize: 13, color: '#C8A24A' }} />
          <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>{Number(product.rating || 5).toFixed(1)}</Typography>
        </Stack>
        <Box sx={{ mt: 'auto', pt: 2, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
          <Box>
            <Typography sx={{ fontWeight: 700, fontSize: 18, color: '#E6CD8A' }}>{money2(product.price)}</Typography>
            {product.compare_at_price && Number(product.compare_at_price) > Number(product.price) && (
              <Typography sx={{ fontSize: 11, color: 'text.secondary', textDecoration: 'line-through' }}>{money2(product.compare_at_price)}</Typography>
            )}
          </Box>
          <Button
            onClick={handleAdd}
            disabled={outOfStock || adding || pendingProduct === product.id}
            size="small"
            variant="contained"
            sx={{ minWidth: 0, px: 1.6 }}
            aria-label={`Add ${product.name} to cart`}
          >
            <AddShoppingCartIcon sx={{ fontSize: 18 }} />
          </Button>
        </Box>
      </Box>
    </Box>
  );
}
