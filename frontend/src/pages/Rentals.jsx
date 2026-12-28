import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Box, Button, Chip, Drawer, IconButton, InputAdornment, Pagination, Stack, TextField, Typography,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import TuneIcon from '@mui/icons-material/Tune';
import CloseIcon from '@mui/icons-material/Close';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import { useSearchParams } from 'react-router-dom';
import PageHero from '../components/layout/PageHero';
import { Section } from '../components/ui/Section';
import VehicleCard from '../components/ui/VehicleCard';
import VehicleFilters from '../components/vehicles/VehicleFilters';
import { EmptyState, LoadingBlock, useDocumentTitle } from '../components/ui/Common';
import { FadeIn } from '../components/reactbits';
import { publicApi } from '../lib/api';
import { dateShort } from '../lib/format';

const HERO = 'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1900&q=80';

const DEFAULTS = { search: '', category: '', transmission: '', fuel: '', seats: '', sort: 'newest', minPrice: '', maxPrice: '', branch: '', page: 1 };

export default function Rentals() {
  useDocumentTitle('Rentals');
  const [params] = useSearchParams();
  const [filters, setFilters] = useState({ ...DEFAULTS, branch: params.get('branch') || '' });
  const [searchInput, setSearchInput] = useState('');
  const [vehicles, setVehicles] = useState([]);
  const [meta, setMeta] = useState({ total: 0, pages: 1 });
  const [facets, setFacets] = useState(null);
  const [loading, setLoading] = useState(true);
  const [mobileFilters, setMobileFilters] = useState(false);

  const pickup = params.get('pickup') || '';
  const ret = params.get('return') || '';

  useEffect(() => {
    if (pickup || ret) {
      localStorage.setItem('autolux_dates', JSON.stringify({ pickup, return: ret, branch: params.get('branch') || '' }));
    }
  }, [pickup, ret, params]);

  useEffect(() => {
    publicApi.vehicleFilters().then((res) => setFacets(res.data.data)).catch(() => {});
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setFilters((f) => ({ ...f, search: searchInput, page: 1 })), 380);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const query = useMemo(() => {
    const q = { mode: 'rent', page: filters.page, limit: 12 };
    Object.entries(filters).forEach(([key, value]) => {
      if (key !== 'page' && value !== '' && value !== null && value !== undefined) q[key] = value;
    });
    return q;
  }, [filters]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await publicApi.vehicles(query);
      setVehicles(res.data.data || []);
      setMeta(res.data.meta || { total: 0, pages: 1 });
    } catch {
      setVehicles([]);
    } finally {
      setLoading(false);
    }
  }, [query]);

  useEffect(() => { load(); }, [load]);

  const reset = () => { setFilters(DEFAULTS); setSearchInput(''); };

  const activeCount = Object.entries(filters).filter(([k, v]) => !['page', 'sort', 'search', 'branch'].includes(k) && v !== '').length;

  return (
    <Box>
      <PageHero
        eyebrow="The rental collection"
        title="Rent the"
        accent="extraordinary"
        text="One hundred meticulously prepared vehicles across six US cities. Daily, weekly and monthly. Delivered to your door."
        image={HERO}
        crumbs={[{ label: 'Rentals' }]}
      >
        <Chip icon={<CalendarMonthIcon />} label={pickup && ret ? `${dateShort(pickup)} → ${dateShort(ret)}` : 'Flexible dates · free cancellation'} sx={{ bgcolor: 'rgba(200,162,74,0.12)', color: 'gold', border: '1px solid rgba(200,162,74,0.3)' }} />
      </PageHero>

      <Section>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '280px minmax(0, 1fr)' }, gap: { xs: 3, md: 4 }, alignItems: 'start' }}>
          <Box sx={{ display: { xs: 'none', md: 'block' } }}>
            <VehicleFilters value={filters} onChange={(f) => setFilters({ ...f, page: 1 })} filters={facets} onReset={reset} />
          </Box>

          <Box>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }} justifyContent="space-between" sx={{ mb: 3 }}>
              <TextField
                fullWidth
                size="small"
                placeholder="Search make, model or category…"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon sx={{ fontSize: 18, color: 'text.secondary' }} /></InputAdornment> }}
                sx={{ maxWidth: { sm: 420 } }}
              />
              <Stack direction="row" spacing={1.5} alignItems="center" sx={{ flexShrink: 0, justifyContent: 'space-between' }}>
                <Typography sx={{ fontSize: 13, color: 'text.secondary', whiteSpace: 'nowrap' }}>
                  {meta.total} vehicle{meta.total === 1 ? '' : 's'}
                </Typography>
                <Button
                  variant="outlined"
                  size="small"
                  startIcon={<TuneIcon />}
                  onClick={() => setMobileFilters(true)}
                  sx={{ display: { md: 'none' }, borderColor: 'rgba(200,162,74,0.3)' }}
                >
                  Filters {activeCount ? `(${activeCount})` : ''}
                </Button>
              </Stack>
            </Stack>

            {loading ? (
              <LoadingBlock height={420} />
            ) : vehicles.length ? (
              <>
                <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(3, minmax(0, 1fr))' }, gap: 2.4 }}>
                  {vehicles.map((vehicle, i) => (
                    <FadeIn key={vehicle.id} delay={(i % 6) * 0.04}>
                      <VehicleCard vehicle={vehicle} />
                    </FadeIn>
                  ))}
                </Box>
                {meta.pages > 1 && (
                  <Stack alignItems="center" sx={{ mt: 5 }}>
                    <Pagination
                      count={meta.pages}
                      page={filters.page}
                      onChange={(_, p) => { setFilters({ ...filters, page: p }); window.scrollTo({ top: 240, behavior: 'smooth' }); }}
                      color="primary"
                      shape="rounded"
                      sx={{ '& .MuiPaginationItem-root': { borderColor: 'rgba(200,162,74,0.2)' } }}
                    />
                  </Stack>
                )}
              </>
            ) : (
              <EmptyState
                title="No vehicles match those filters"
                text="Try widening your price range or clearing a filter — or speak to a specialist and we will source it."
                action={<Button variant="contained" onClick={reset}>Clear filters</Button>}
              />
            )}
          </Box>
        </Box>
      </Section>

      <Drawer
        anchor="bottom"
        open={mobileFilters}
        onClose={() => setMobileFilters(false)}
        PaperProps={{ sx: { bgcolor: '#0a0a0a', maxHeight: '88vh', borderTop: '1px solid rgba(200,162,74,0.24)', borderRadius: '18px 18px 0 0' } }}
      >
        <Box sx={{ p: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 22 }}>Refine your search</Typography>
          <IconButton onClick={() => setMobileFilters(false)}><CloseIcon /></IconButton>
        </Box>
        <Box sx={{ px: 2, pb: 3, overflowY: 'auto' }}>
          <VehicleFilters value={filters} onChange={(f) => setFilters({ ...f, page: 1 })} filters={facets} onReset={reset} />
          <Button fullWidth variant="contained" sx={{ mt: 2 }} onClick={() => setMobileFilters(false)}>Show {meta.total} vehicles</Button>
        </Box>
      </Drawer>
    </Box>
  );
}
