import { useCallback, useEffect, useState } from 'react';
import {
  Box, Button, Chip, InputAdornment, MenuItem, Pagination, Stack, TextField, Typography,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';
import CachedIcon from '@mui/icons-material/Cached';
import PageHero from '../components/layout/PageHero';
import { Section, SectionHeading } from '../components/ui/Section';
import ProductCard from '../components/ui/ProductCard';
import { EmptyState, LoadingBlock, useDocumentTitle } from '../components/ui/Common';
import { FadeIn } from '../components/reactbits';
import { publicApi } from '../lib/api';
import { money2 } from '../lib/format';

const HERO = 'https://images.unsplash.com/photo-1507136566006-cfc505b114fc?auto=format&fit=crop&w=1900&q=80';

const SORTS = [
  ['newest', 'Newest'],
  ['price_asc', 'Price · low to high'],
  ['price_desc', 'Price · high to low'],
  ['rating', 'Top rated'],
  ['name', 'Name A–Z'],
];

export default function Products() {
  useDocumentTitle('Shop');
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [meta, setMeta] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [category, setCategory] = useState('');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);

  useEffect(() => {
    publicApi.categories().then((r) => setCategories(r.data.data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(search), 350);
    return () => clearTimeout(t);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: 12, sort };
      if (debounced) params.search = debounced;
      if (category) params.category = category;
      const res = await publicApi.products(params);
      setProducts(res.data.data || []);
      setMeta(res.data.meta || { page: 1, pages: 1, total: 0 });
    } catch {
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, [page, sort, category, debounced]);

  useEffect(() => { load(); }, [load]);

  return (
    <>
      <PageHero
        eyebrow="The shop"
        title="Care for every"
        accent="detail"
        text="Detailing essentials, cabin accessories and premium gifts — curated by our workshop, delivered nationwide."
        image={HERO}
        height={{ xs: 320, md: 380 }}
        crumbs={[{ label: 'Shop', to: '/products' }]}
      >
        <Stack direction="row" spacing={{ xs: 2, md: 4 }} flexWrap="wrap" sx={{ mt: 2 }}>
          {[
            { icon: <LocalShippingIcon fontSize="small" />, label: 'Free shipping over $150' },
            { icon: <CachedIcon fontSize="small" />, label: '30-day returns' },
            { icon: <VerifiedUserIcon fontSize="small" />, label: 'Genuine brands only' },
          ].map((item) => (
            <Stack key={item.label} direction="row" spacing={0.8} alignItems="center" sx={{ color: 'text.secondary' }}>
              <Box sx={{ color: 'gold', display: 'flex' }}>{item.icon}</Box>
              <Typography sx={{ fontSize: 11.5 }}>{item.label}</Typography>
            </Stack>
          ))}
        </Stack>
      </PageHero>

      <Section>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.2, mb: 3.4 }}>
          <Chip
            label="All products"
            onClick={() => { setCategory(''); setPage(1); }}
            variant={!category ? 'filled' : 'outlined'}
            sx={{ borderColor: 'rgba(200,162,74,0.35)' }}
          />
          {categories.map((c) => (
            <Chip
              key={c.id}
              label={`${c.name}${c.product_count ? ` · ${c.product_count}` : ''}`}
              onClick={() => { setCategory(c.slug); setPage(1); }}
              variant={category === c.slug ? 'filled' : 'outlined'}
              sx={{ borderColor: 'rgba(200,162,74,0.35)' }}
            />
          ))}
        </Box>

        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.6} justifyContent="space-between" sx={{ mb: 3 }}>
          <TextField
            placeholder="Search the shop…"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            sx={{ width: { xs: '100%', sm: 340 } }}
            InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon sx={{ fontSize: 18, color: 'text.secondary' }} /></InputAdornment> }}
          />
          <Stack direction="row" spacing={1.5} alignItems="center" sx={{ flexShrink: 0, justifyContent: 'space-between', flexWrap: 'wrap' }}>
            <Typography sx={{ fontSize: 12.5, color: 'text.secondary' }}>{meta.total} products</Typography>
            <TextField select size="small" value={sort} onChange={(e) => { setSort(e.target.value); setPage(1); }} sx={{ minWidth: 170 }}>
              {SORTS.map(([v, l]) => <MenuItem key={v} value={v}>{l}</MenuItem>)}
            </TextField>
          </Stack>
        </Stack>

        {loading ? <LoadingBlock height={420} /> : products.length === 0 ? (
          <EmptyState title="No products found" text="Try a different search or browse another collection." action={<Button variant="contained" onClick={() => { setSearch(''); setCategory(''); }}>Show everything</Button>} />
        ) : (
          <>
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(auto-fit, minmax(min(100%, 170px), 1fr))', sm: 'repeat(3, minmax(0, 1fr))', lg: 'repeat(4, minmax(0, 1fr))' }, gap: { xs: 1.6, md: 2.4 } }}>
              {products.map((p, i) => (
                <FadeIn key={p.id} delay={i * 0.03}>
                  <ProductCard product={p} />
                </FadeIn>
              ))}
            </Box>
            {meta.pages > 1 && (
              <Stack alignItems="center" sx={{ mt: 5 }}>
                <Pagination count={meta.pages} page={meta.page} onChange={(_, p) => { setPage(p); window.scrollTo({ top: 280, behavior: 'smooth' }); }} color="primary" />
              </Stack>
            )}
          </>
        )}
      </Section>

      <Section sx={{ borderTop: '1px solid rgba(200,162,74,0.12)', bgcolor: '#0a0a0a' }}>
        <SectionHeading
          eyebrow="Why shop with us"
          title="Considered, not cluttered"
          text="We stock a short list of products we would use on our own cars — nothing else."
        />
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' }, gap: 3 }}>
          {[
            ['Complimentary shipping', `Orders above ${money2(150)} ship free across the continental US.`, '01'],
            ['Workshop tested', 'Every product is used by our own detailers before it reaches the shelf.', '02'],
            ['Easy returns', 'Unopened products can be returned within 30 days, no questions asked.', '03'],
          ].map(([title, text, n]) => (
            <Box key={title} sx={{ p: 3, border: '1px solid rgba(200,162,74,0.14)', borderRadius: '14px', bgcolor: '#101010' }}>
              <Typography sx={{ fontSize: 11, letterSpacing: '0.2em', color: 'gold' }}>{n}</Typography>
              <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 25, mt: 1, mb: 0.8 }}>{title}</Typography>
              <Typography sx={{ fontSize: 13.5, color: 'text.secondary', lineHeight: 1.8 }}>{text}</Typography>
            </Box>
          ))}
        </Box>
      </Section>
    </>
  );
}
