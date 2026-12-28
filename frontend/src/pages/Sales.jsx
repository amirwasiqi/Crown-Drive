import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Box, Button, Chip, Drawer, IconButton, InputAdornment, MenuItem, Pagination, Stack,
  TextField, Typography,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import TuneIcon from '@mui/icons-material/Tune';
import CloseIcon from '@mui/icons-material/Close';
import VerifiedIcon from '@mui/icons-material/Verified';
import PageHero from '../components/layout/PageHero';
import { Section } from '../components/ui/Section';
import VehicleCard from '../components/ui/VehicleCard';
import { EmptyState, LoadingBlock, useDocumentTitle } from '../components/ui/Common';
import { FadeIn, CountUp } from '../components/reactbits';
import { publicApi } from '../lib/api';
import { money } from '../lib/format';

const HERO = 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1900&q=80';

const CONDITIONS = [
  ['', 'All conditions'],
  ['new', 'New'],
  ['used', 'Pre-owned'],
  ['certified', 'Certified'],
];

const SORTS = [
  ['newest', 'Newest listings'],
  ['price_asc', 'Price · low to high'],
  ['price_desc', 'Price · high to low'],
  ['year_desc', 'Newest model year'],
  ['rating', 'Highest rated'],
];

export default function Sales() {
  useDocumentTitle('Vehicles for sale');
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ search: '', category: '', condition: '', minPrice: '', maxPrice: '', sort: 'newest' });
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [drawer, setDrawer] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: 9, sort: filters.sort };
      Object.entries(filters).forEach(([k, v]) => {
        if (v && k !== 'sort') params[k] = v;
      });
      const res = await publicApi.salesListings(params);
      setRows(res.data.data || []);
      setMeta(res.data.meta || { page: 1, pages: 1, total: 0 });
    } catch {
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [filters, page]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    const t = setTimeout(() => {
      setPage(1);
      setFilters((f) => ({ ...f, search }));
    }, 350);
    return () => clearTimeout(t);
  }, [search]);

  const setFilter = (patch) => { setPage(1); setFilters((f) => ({ ...f, ...patch })); };
  const reset = () => { setSearch(''); setPage(1); setFilters({ search: '', category: '', condition: '', minPrice: '', maxPrice: '', sort: 'newest' }); };

  const mapped = useMemo(() => rows.map((r) => ({
    ...r,
    id: r.vehicle_id,
    sale_price: r.price,
    market_price: r.market_price,
  })), [rows]);

  const activeCount = Object.entries(filters).filter(([k, v]) => v && k !== 'sort').length;

  const sidebar = (
    <Stack spacing={2.4}>
      <Stack direction="row" justifyContent="space-between" alignItems="center">
        <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 24 }}>Refine</Typography>
        <Button size="small" onClick={reset} sx={{ fontSize: 11, color: 'text.secondary' }}>Reset</Button>
      </Stack>
      <TextField select label="Condition" value={filters.condition} onChange={(e) => setFilter({ condition: e.target.value })} fullWidth>
        {CONDITIONS.map(([v, l]) => <MenuItem key={v} value={v}>{l}</MenuItem>)}
      </TextField>
      <TextField select label="Body style" value={filters.category} onChange={(e) => setFilter({ category: e.target.value })} fullWidth>
        <MenuItem value="">All body styles</MenuItem>
        {['Sedan', 'SUV', 'Coupe', 'Convertible', 'Sports Car', 'Luxury', 'Electric', 'Truck'].map((c) => <MenuItem key={c} value={c}>{c}</MenuItem>)}
      </TextField>
      <Stack direction="row" spacing={1.2}>
        <TextField label="Min $" type="number" value={filters.minPrice} onChange={(e) => setFilter({ minPrice: e.target.value })} fullWidth />
        <TextField label="Max $" type="number" value={filters.maxPrice} onChange={(e) => setFilter({ maxPrice: e.target.value })} fullWidth />
      </Stack>
      <TextField select label="Sort by" value={filters.sort} onChange={(e) => setFilter({ sort: e.target.value })} fullWidth>
        {SORTS.map(([v, l]) => <MenuItem key={v} value={v}>{l}</MenuItem>)}
      </TextField>
      <Box sx={{ p: 2, border: '1px solid rgba(200,162,74,0.16)', borderRadius: 2, bgcolor: 'rgba(200,162,74,0.04)' }}>
        <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.8 }}>
          <VerifiedIcon sx={{ color: 'gold', fontSize: 18 }} />
          <Typography sx={{ fontSize: 13, fontWeight: 600 }}>Crown Drive Certified</Typography>
        </Stack>
        <Typography sx={{ fontSize: 12, color: 'text.secondary', lineHeight: 1.7 }}>
          Every certified vehicle passes a 172-point inspection and includes a 12-month warranty.
        </Typography>
      </Box>
    </Stack>
  );

  return (
    <>
      <PageHero
        eyebrow="The sales collection"
        title="Own the"
        accent="exceptional"
        text="A hand-selected inventory of new, pre-owned and certified vehicles — each prepared to concours standard before delivery."
        image={HERO}
        crumbs={[{ label: 'For sale', to: '/sales' }]}
      >
        <Stack direction="row" spacing={{ xs: 3, md: 6 }} sx={{ mt: 2 }} flexWrap="wrap">
          {[['Vehicles available', meta.total], ['Inspected points', 172], ['Warranty months', 12]].map(([label, value]) => (
            <Box key={label}>
              <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 30, color: 'gold', lineHeight: 1 }}>
                <CountUp end={Number(value) || 0} />
              </Typography>
              <Typography sx={{ fontSize: 10.5, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'text.secondary', mt: 0.4 }}>{label}</Typography>
            </Box>
          ))}
        </Stack>
      </PageHero>

      <Section>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ mb: 4, alignItems: { md: 'center' }, justifyContent: 'space-between' }}>
          <TextField
            placeholder="Search by make or model…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            sx={{ width: { xs: '100%', md: 360 } }}
            InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon sx={{ fontSize: 18, color: 'text.secondary' }} /></InputAdornment> }}
          />
          <Stack direction="row" spacing={1.2} alignItems="center">
            <Typography sx={{ fontSize: 12.5, color: 'text.secondary' }}>{meta.total} vehicles</Typography>
            <Button variant="outlined" startIcon={<TuneIcon />} onClick={() => setDrawer(true)} sx={{ display: { md: 'none' } }}>
              Filters {activeCount ? `(${activeCount})` : ''}
            </Button>
            <TextField select size="small" value={filters.sort} onChange={(e) => setFilter({ sort: e.target.value })} sx={{ minWidth: 190, display: { xs: 'none', sm: 'block' } }}>
              {SORTS.map(([v, l]) => <MenuItem key={v} value={v}>{l}</MenuItem>)}
            </TextField>
          </Stack>
        </Stack>

        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '260px minmax(0, 1fr)' }, gap: { xs: 3, md: 4 }, alignItems: 'start' }}>
          <Box sx={{ display: { xs: 'none', md: 'block' }, position: 'sticky', top: 100, p: 2.4, border: '1px solid rgba(200,162,74,0.14)', borderRadius: '14px', bgcolor: '#101010' }}>
            {sidebar}
          </Box>
          <Box>
            {loading ? <LoadingBlock height={420} /> : mapped.length === 0 ? (
              <EmptyState title="No vehicles match those filters" text="Try widening your budget or clearing a filter — or speak with our sales team about a bespoke search." action={<Button variant="contained" onClick={reset}>Clear filters</Button>} />
            ) : (
              <>
                <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(3, minmax(0, 1fr))' }, gap: 2.4 }}>
                  {mapped.map((v, i) => (
                    <FadeIn key={v.id} delay={i * 0.04}>
                      <VehicleCard vehicle={v} mode="sale" />
                    </FadeIn>
                  ))}
                </Box>
                {meta.pages > 1 && (
                  <Stack alignItems="center" sx={{ mt: 5 }}>
                    <Pagination count={meta.pages} page={meta.page} onChange={(_, p) => { setPage(p); window.scrollTo({ top: 320, behavior: 'smooth' }); }} color="primary" />
                  </Stack>
                )}
              </>
            )}
          </Box>
        </Box>
      </Section>

      <Section sx={{ borderTop: '1px solid rgba(200,162,74,0.12)', bgcolor: '#0a0a0a' }}>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' }, gap: 3 }}>
          {[
            { title: 'Reserve from $500', text: 'Secure any vehicle with a 10% deposit. Balance due on collection or delivery.' },
            { title: 'Trade-in, valued fairly', text: 'Send us your current vehicle details and our team will prepare a written offer.' },
            { title: 'Nationwide delivery', text: `White-glove transport to any of our six branches or your driveway.`, hint: `From ${money(450)}` },
          ].map((item) => (
            <Box key={item.title} sx={{ p: 3, border: '1px solid rgba(200,162,74,0.14)', borderRadius: '14px', bgcolor: '#101010' }}>
              <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 25, mb: 1 }}>{item.title}</Typography>
              <Typography sx={{ fontSize: 13.5, color: 'text.secondary', lineHeight: 1.8 }}>{item.text}</Typography>
              {item.hint && <Chip label={item.hint} size="small" sx={{ mt: 2, color: 'gold', borderColor: 'rgba(200,162,74,0.4)' }} variant="outlined" />}
            </Box>
          ))}
        </Box>
      </Section>

      <Drawer anchor="bottom" open={drawer} onClose={() => setDrawer(false)} PaperProps={{ sx: { bgcolor: '#0b0b0b', p: 2.4, maxHeight: '85vh' } }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
          <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 24 }}>Filters</Typography>
          <IconButton onClick={() => setDrawer(false)}><CloseIcon /></IconButton>
        </Stack>
        {sidebar}
        <Button variant="contained" fullWidth sx={{ mt: 3 }} onClick={() => setDrawer(false)}>Show {meta.total} vehicles</Button>
      </Drawer>
    </>
  );
}
