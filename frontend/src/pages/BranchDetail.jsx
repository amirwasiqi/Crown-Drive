import { useEffect, useMemo, useState } from 'react';
import {
  Box, Button, Chip, Divider, Stack, Typography,
} from '@mui/material';
import PlaceIcon from '@mui/icons-material/Place';
import PhoneIcon from '@mui/icons-material/Phone';
import EmailIcon from '@mui/icons-material/Email';
import ScheduleIcon from '@mui/icons-material/Schedule';
import DirectionsCarIcon from '@mui/icons-material/DirectionsCar';
import PageHero from '../components/layout/PageHero';
import { Section, SectionHeading } from '../components/ui/Section';
import VehicleCard from '../components/ui/VehicleCard';
import { EmptyState, LoadingBlock, useDocumentTitle } from '../components/ui/Common';
import { useParams, Link } from 'react-router-dom';
import { publicApi } from '../lib/api';

const BRANCH_IMAGES = [
  'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1900&q=80',
  'https://images.unsplash.com/photo-1449824913935-59a10b8d2000?auto=format&fit=crop&w=1900&q=80',
  'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1900&q=80',
  'https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?auto=format&fit=crop&w=1900&q=80',
  'https://images.unsplash.com/photo-1444723121867-7a241cacace9?auto=format&fit=crop&w=1900&q=80',
  'https://images.unsplash.com/photo-1519501025264-65ba15a82390?auto=format&fit=crop&w=1900&q=80',
];

function normalizeHours(hours) {
  if (Array.isArray(hours)) return hours;
  if (typeof hours === 'string') {
    try { const parsed = JSON.parse(hours); return Array.isArray(parsed) ? parsed : []; } catch { return []; }
  }
  return [];
}

export default function BranchDetail() {
  const { slug } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setNotFound(false);
    publicApi.branch(slug)
      .then((res) => { if (alive) setData(res.data.data); })
      .catch(() => { if (alive) setNotFound(true); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [slug]);

  const branch = data?.branch;
  useDocumentTitle(branch ? `${branch.name}` : 'Branch');

  const hours = useMemo(() => normalizeHours(branch?.hours), [branch]);
  const policies = branch?.rental_policies && typeof branch.rental_policies === 'object' ? branch.rental_policies : {};
  const delivery = branch?.delivery_options && typeof branch.delivery_options === 'object' ? branch.delivery_options : {};
  const imageIndex = useMemo(() => (branch ? String(branch.slug || '').length % BRANCH_IMAGES.length : 0), [branch]);

  if (loading) return <Section><LoadingBlock height={520} /></Section>;
  if (notFound || !branch) {
    return (
      <Section>
        <Stack spacing={2} alignItems="center" sx={{ py: 10, textAlign: 'center' }}>
          <Typography variant="h2" sx={{ fontSize: 40 }}>Branch not found</Typography>
          <Typography sx={{ color: 'text.secondary' }}>This location may have moved or closed. Browse our current branches instead.</Typography>
          <Button component={Link} to="/branches" variant="contained">All branches</Button>
        </Stack>
      </Section>
    );
  }

  return (
    <>
      <PageHero
        eyebrow={`${branch.city}, ${branch.state}`}
        title={branch.name}
        text={`${branch.address}, ${branch.city}, ${branch.state} ${branch.zip}`}
        image={BRANCH_IMAGES[imageIndex]}
        crumbs={[{ label: 'Branches', to: '/branches' }, { label: branch.city }]}
      >
        <Button component={Link} to="/rentals" variant="contained">Browse the fleet</Button>
        <Button component="a" href={`https://maps.google.com/?q=${encodeURIComponent(`${branch.address}, ${branch.city}, ${branch.state} ${branch.zip}`)}`} target="_blank" rel="noreferrer" variant="outlined" startIcon={<PlaceIcon />}>
          Open in maps
        </Button>
      </PageHero>

      <Section sx={{ pt: { xs: 5, md: 7 } }}>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1fr 380px' }, gap: 5, alignItems: 'start' }}>
          <Box>
            <SectionHeading eyebrow="The branch" title="Arrive as a guest. Leave as a driver." max={720}
              text={`Our ${branch.city} team looks after a curated fleet and a small number of private clients. Drop in for a coffee, a test drive, or a handover — no appointment required.`} />

            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
              {[
                { icon: <PlaceIcon />, label: 'Address', value: `${branch.address}, ${branch.city}, ${branch.state} ${branch.zip}` },
                { icon: <PhoneIcon />, label: 'Telephone', value: branch.phone || '—', href: branch.phone ? `tel:${branch.phone}` : null },
                { icon: <EmailIcon />, label: 'Email', ...(branch.email && !branch.email.endsWith('.example')
                  ? { value: branch.email, href: 'mailto:' + branch.email }
                  : { value: 'Send a message', href: '/contact' }) },
                { icon: <DirectionsCarIcon />, label: 'Fleet', value: `${branch.rental_fleet ?? 0} rental vehicles${branch.sales_inventory ? ` · ${branch.sales_inventory} for sale` : ''}` },
              ].map((item) => (
                <Box key={item.label} sx={{ p: 2.4, borderRadius: '12px', border: '1px solid rgba(200,162,74,0.14)', bgcolor: '#101010' }}>
                  <Stack direction="row" spacing={1} alignItems="center" sx={{ color: 'gold', mb: 1 }}>
                    <Box sx={{ display: 'flex', '& svg': { fontSize: 18 } }}>{item.icon}</Box>
                    <Typography sx={{ fontSize: 10.5, letterSpacing: '0.18em', textTransform: 'uppercase' }}>{item.label}</Typography>
                  </Stack>
                  {item.href ? (
                    <Typography component="a" href={item.href} sx={{ fontSize: 14, '&:hover': { color: 'gold' } }}>{item.value}</Typography>
                  ) : (
                    <Typography sx={{ fontSize: 14 }}>{item.value}</Typography>
                  )}
                </Box>
              ))}
            </Box>

            <Box sx={{ mt: 3, p: 3, borderRadius: '14px', border: '1px solid rgba(200,162,74,0.14)', bgcolor: '#0e0e0e' }}>
              <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 26, mb: 0.6 }}>Opening hours</Typography>
              <Typography sx={{ fontSize: 12.5, color: 'text.secondary', mb: 2 }}>Holiday hours may differ. Call ahead on public holidays.</Typography>
              {hours.length === 0 ? (
                <Stack spacing={0.8}>
                  {[['Monday – Friday', '08:00 – 19:00'], ['Saturday', '09:00 – 18:00'], ['Sunday', '10:00 – 16:00']].map(([d, h]) => (
                    <Stack key={d} direction="row" justifyContent="space-between">
                      <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>{d}</Typography>
                      <Typography sx={{ fontSize: 13 }}>{h}</Typography>
                    </Stack>
                  ))}
                </Stack>
              ) : (
                <Stack spacing={0.8}>
                  {hours.map((h, i) => (
                    <Stack key={h.day || i} direction="row" justifyContent="space-between">
                      <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>{h.day || h.label}</Typography>
                      <Typography sx={{ fontSize: 13 }}>{h.hours || (h.open && h.close ? `${h.open} – ${h.close}` : h.value) || (h.closed ? 'Closed' : '—')}</Typography>
                    </Stack>
                  ))}
                </Stack>
              )}
            </Box>

            <Box sx={{ mt: 3, display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
              <Box sx={{ p: 2.6, borderRadius: '14px', border: '1px solid rgba(200,162,74,0.14)', bgcolor: '#101010' }}>
                <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 23, mb: 1 }}>Rental notes</Typography>
                <Stack spacing={0.8}>
                  <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>Deposit: {policies.deposit ? `$${policies.deposit}` : 'from $500'}</Typography>
                  <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>Minimum age: {policies.minAge || 21}+</Typography>
                  <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>Mileage: {policies.mileage || '200 miles/day included'}</Typography>
                </Stack>
              </Box>
              <Box sx={{ p: 2.6, borderRadius: '14px', border: '1px solid rgba(200,162,74,0.14)', bgcolor: '#101010' }}>
                <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 23, mb: 1 }}>Delivery</Typography>
                <Stack spacing={0.8}>
                  <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
                    {delivery.enabled === false ? 'Collection in branch only.' : 'Delivery available to home, hotel or office.'}
                  </Typography>
                  <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>Fee: {delivery.fee ? `$${delivery.fee}` : 'quoted at booking'}</Typography>
                  <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>Radius: {delivery.radius || '50'} miles</Typography>
                </Stack>
              </Box>
            </Box>
          </Box>

          <Box sx={{ position: { lg: 'sticky' }, top: 100 }}>
            <Box sx={{ borderRadius: '16px', overflow: 'hidden', border: '1px solid rgba(200,162,74,0.2)', bgcolor: '#0e0e0e' }}>
              <Box sx={{ height: 260, background: 'linear-gradient(135deg,#1a1710,#090909 60%,#201a12)', position: 'relative', display: 'grid', placeItems: 'center' }}>
                <Box sx={{ textAlign: 'center', px: 3 }}>
                  <PlaceIcon sx={{ fontSize: 40, color: 'gold', mb: 1 }} />
                  <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 24 }}>{branch.city}, {branch.state}</Typography>
                  <Typography sx={{ fontSize: 12, color: 'text.secondary', mt: 0.6 }}>{branch.address}</Typography>
                  {branch.lat && branch.lng && (
                    <Typography sx={{ fontSize: 10.5, color: 'text.secondary', mt: 1 }}>{Number(branch.lat).toFixed(4)}, {Number(branch.lng).toFixed(4)}</Typography>
                  )}
                </Box>
              </Box>
              <Box sx={{ p: 3 }}>
                <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 24, mb: 1 }}>Visit us</Typography>
                <Typography sx={{ fontSize: 13.5, color: 'text.secondary', lineHeight: 1.8 }}>
                  Walk-ins welcome. For a specific vehicle, reserve online and we will have it waiting, detailed and fuelled.
                </Typography>
                <Button component={Link} to="/contact" fullWidth variant="contained" sx={{ mt: 2.4 }}>Book an appointment</Button>
                <Button component={Link} to="/rentals" fullWidth variant="outlined" sx={{ mt: 1.2 }}>See available cars</Button>
                <Divider sx={{ my: 2.4, borderColor: 'rgba(200,162,74,0.14)' }} />
                <Stack direction="row" spacing={1} alignItems="center" sx={{ color: 'text.secondary' }}>
                  <ScheduleIcon sx={{ fontSize: 16 }} />
                  <Typography sx={{ fontSize: 12 }}>{branch.status === 'coming_soon' ? 'Opening soon' : 'Open today · 08:00 – 19:00'}</Typography>
                </Stack>
                {branch.manager_name && (
                  <Stack direction="row" spacing={1} alignItems="center" sx={{ color: 'text.secondary', mt: 1 }}>
                    <Chip size="small" label={`Manager: ${branch.manager_name}`} variant="outlined" />
                  </Stack>
                )}
              </Box>
            </Box>
          </Box>
        </Box>
      </Section>

      <Section sx={{ borderTop: '1px solid rgba(200,162,74,0.12)', bgcolor: '#0a0a0a', pt: { xs: 7, md: 10 } }}>
        <SectionHeading eyebrow="At this branch" title="The local fleet" action={<Button component={Link} to="/rentals" variant="outlined">All rentals</Button>} />
        {data?.fleet?.length ? (
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(3, 1fr)' }, gap: 2.4 }}>
            {data.fleet.map((vehicle) => <VehicleCard key={vehicle.id} vehicle={vehicle} mode="rent" />)}
          </Box>
        ) : (
          <EmptyState title="No vehicles at this branch yet" text="Our team can source a car from another location for you." action={<Button component={Link} to="/contact" variant="contained">Ask the team</Button>} />
        )}
      </Section>
    </>
  );
}
