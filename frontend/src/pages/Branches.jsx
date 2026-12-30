import { useEffect, useRef, useState } from 'react';
import { Box, Breadcrumbs, Button, IconButton, InputAdornment, OutlinedInput, Stack, Typography } from '@mui/material';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import CloseIcon from '@mui/icons-material/Close';
import DirectionsCarOutlinedIcon from '@mui/icons-material/DirectionsCarOutlined';
import NavigateNextIcon from '@mui/icons-material/NavigateNext';
import PhoneOutlinedIcon from '@mui/icons-material/PhoneOutlined';
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined';
import SearchIcon from '@mui/icons-material/Search';
import SearchOffIcon from '@mui/icons-material/SearchOff';
import { Link } from 'react-router-dom';
import branchMap from '../assets/branch-map.svg';
import BranchCard from '../components/ui/BranchCard';
import { EmptyState, LoadingBlock, useDocumentTitle } from '../components/ui/Common';
import { useSettings } from '../context/SettingsContext';
import { publicApi } from '../lib/api';
import { stateName } from '../lib/branches';

function DirectoryHeader() {
  return (
    <Box component="header" sx={{
      position: 'relative', overflow: 'hidden', bgcolor: '#0e0e0c', borderBottom: '1px solid', borderColor: 'divider',
      '&::before': {
        content: '""', position: 'absolute', insetBlock: 0, insetInlineEnd: 0,
        width: { xs: 580, sm: 730, md: 'min(76vw, 1260px)' },
        background: `url(${branchMap}) center / cover no-repeat`,
        transform: { xs: 'translateX(23%)', sm: 'translateX(13%)', md: 'none' },
        maskImage: { xs: 'linear-gradient(90deg, transparent 44%, black 63%)', md: 'linear-gradient(90deg, transparent, black 43%)' },
        '[dir="rtl"] &': { scale: '-1 1', transformOrigin: 'center' },
      },
    }}>
      <Box className="container-lux" sx={{ position: 'relative', py: { xs: 3, md: 4 } }}>
        <Breadcrumbs aria-label="Breadcrumb" separator={<NavigateNextIcon className="flip-rtl" sx={{ fontSize: 14 }} />}
          sx={{ fontSize: 11, letterSpacing: '0.14em', textTransform: 'uppercase', '& a:hover': { color: 'primary.light' } }}>
          <Link to="/">Home</Link>
          <Box component="span" aria-current="page" sx={{ color: 'primary.light' }}>Branches</Box>
        </Breadcrumbs>
        <Typography variant="h1" sx={{ mt: 1.6, fontSize: 'clamp(2.3rem, 5.25vw, 4rem)', lineHeight: 1.08 }}>
          Find a <span className="gold-text">branch</span>
        </Typography>
        <Typography sx={{ mt: 1, maxWidth: { xs: '68%', sm: '60%', md: '55%' }, color: 'text.secondary', fontSize: { xs: 14, sm: 15 } }}>
          Get directions, check opening hours or call a branch directly.
        </Typography>
      </Box>
    </Box>
  );
}

function filterBranches(branches, search) {
  const query = search.trim().toLowerCase();
  if (!query) return branches;
  // A state code like CA should not also match "Chicago".
  const byState = branches.filter((branch) => branch.state?.toLowerCase() === query);
  if (byState.length) return byState;
  const words = query.split(/[\s,]+/);
  return branches.filter(({ name, address, city, state, zip }) => {
    const location = [name, address, city, state, zip, stateName(state)].join(' ').toLowerCase();
    return words.every((word) => location.includes(word));
  });
}

export default function Branches() {
  useDocumentTitle('Our branches');
  const { brand } = useSettings();
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [search, setSearch] = useState('');
  const searchInput = useRef(null);

  useEffect(() => {
    let alive = true;
    publicApi.branches()
      .then((res) => { if (alive) setBranches(res.data.data || []); })
      .catch(() => { if (alive) setFailed(true); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  const results = filterBranches(branches, search);
  const fleet = results.reduce((sum, branch) => sum + Number(branch.rental_fleet || 0), 0);

  function clearSearch() {
    setSearch('');
    searchInput.current?.focus();
  }

  return (
    <>
      <DirectoryHeader />
      <Box component="section" className="container-lux" id="locations" aria-label="Branch locations"
        sx={{ pt: { xs: 2.5, md: 3.5 }, pb: { xs: 5, md: 8 } }}>
        {loading ? <LoadingBlock height={350} /> : branches.length === 0 ? (
          <EmptyState
            title={failed ? 'We couldn’t load the branches' : 'No locations listed yet'}
            text="Contact our team for help finding a location."
            action={<Button component={Link} to="/contact" variant="outlined">Contact us</Button>}
          />
        ) : (
          <>
            <Stack direction={{ xs: 'column-reverse', sm: 'row' }} spacing={2} justifyContent="space-between"
              alignItems={{ sm: 'center' }} sx={{ mb: { xs: 2, md: 3 } }}>
              <Stack direction="row" alignItems="center" flexWrap="wrap" role="status" aria-atomic="true"
                sx={{ gap: { xs: 1.5, md: 2.5 }, fontSize: { xs: 13, md: 14 }, fontWeight: 500, '& svg': { color: 'primary.main', fontSize: 20 } }}>
                <Stack direction="row" alignItems="center" spacing={0.8}>
                  <PlaceOutlinedIcon />
                  <span>{results.length} {results.length === 1 ? 'location' : 'locations'}</span>
                </Stack>
                <Box aria-hidden sx={{ height: 16, borderInlineStart: '1px solid', borderColor: 'divider' }} />
                <Stack direction="row" alignItems="center" spacing={0.8} sx={{ color: 'text.secondary' }}>
                  <DirectionsCarOutlinedIcon />
                  <span>{fleet} rental {fleet === 1 ? 'vehicle' : 'vehicles'}</span>
                </Stack>
              </Stack>
              <OutlinedInput
                inputRef={searchInput}
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                onKeyDown={(event) => { if (event.key === 'Escape') clearSearch(); }}
                placeholder="Search by city, state or ZIP"
                inputProps={{ 'aria-label': 'Search branches by city, state or ZIP' }}
                startAdornment={<InputAdornment position="start"><SearchIcon sx={{ color: 'primary.light', fontSize: 21 }} /></InputAdornment>}
                endAdornment={search && <IconButton size="small" edge="end" aria-label="Clear search" onClick={clearSearch}><CloseIcon fontSize="small" /></IconButton>}
                sx={{
                  width: { xs: '100%', sm: '48%', md: 342 }, height: 46, fontSize: { xs: 16, sm: 14 },
                  bgcolor: '#111110', '& input::placeholder': { opacity: 1, color: 'text.secondary' },
                }}
              />
            </Stack>

            {results.length ? (
              <Box sx={{
                display: 'grid', gap: { xs: 2, md: 2.75 },
                gridTemplateColumns: '1fr',
                '@media (min-width: 680px)': { gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' },
                '@media (min-width: 1024px)': { gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' },
              }}>
                {results.map((branch, index) => <BranchCard key={branch.id} branch={branch} index={index} />)}
              </Box>
            ) : (
              <EmptyState title="No matching branches" text="Try a different city, state or ZIP code."
                icon={<SearchOffIcon sx={{ fontSize: 38 }} />}
                action={<Button variant="outlined" onClick={clearSearch}>Show all branches</Button>} />
            )}

            <Stack direction={{ xs: 'column', sm: 'row' }} alignItems="center" justifyContent="space-between"
              spacing={2} sx={{ mt: { xs: 4, md: 6 }, pt: 3, borderTop: '1px solid', borderColor: 'divider' }}>
              <Typography variant="h2" sx={{ fontSize: { xs: 25, sm: 29 }, textAlign: 'center' }}>Need help choosing a branch?</Typography>
              <Stack direction={{ xs: 'column', md: 'row' }} alignItems="center" spacing={1}>
                {brand?.phone && (
                  <Button href={`tel:${brand.phone.replace(/[^+\d]/g, '')}`} startIcon={<PhoneOutlinedIcon />}>
                    <span dir="ltr">{brand.phone}</span>
                  </Button>
                )}
                <Button component={Link} to="/contact" variant="outlined" endIcon={<ArrowForwardIcon className="flip-rtl" />}>Contact us</Button>
              </Stack>
            </Stack>
          </>
        )}
      </Box>
    </>
  );
}
