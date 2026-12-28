import { useEffect, useMemo, useState } from 'react';
import { Box, Button, Chip, Stack, Typography } from '@mui/material';
import PlaceIcon from '@mui/icons-material/Place';
import ScheduleIcon from '@mui/icons-material/Schedule';
import PhoneIcon from '@mui/icons-material/Phone';
import PageHero from '../components/layout/PageHero';
import { Section, SectionHeading } from '../components/ui/Section';
import BranchCard from '../components/ui/BranchCard';
import { EmptyState, LoadingBlock, useDocumentTitle } from '../components/ui/Common';
import { FadeIn, CountUp } from '../components/reactbits';
import { publicApi } from '../lib/api';

const HERO = 'https://images.unsplash.com/photo-1449824913935-59a10b8d2000?auto=format&fit=crop&w=1900&q=80';

const STATE_NAMES = {
  CA: 'California', NY: 'New York', FL: 'Florida', TX: 'Texas', IL: 'Illinois', NV: 'Nevada',
  WA: 'Washington', MA: 'Massachusetts', GA: 'Georgia', CO: 'Colorado', AZ: 'Arizona',
};

export default function Branches() {
  useDocumentTitle('Our branches');
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    publicApi.branches()
      .then((res) => { if (alive) setBranches(res.data.data || []); })
      .catch(() => { if (alive) setBranches([]); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  const grouped = useMemo(() => {
    const map = new Map();
    for (const branch of branches) {
      const key = branch.state || 'Other';
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(branch);
    }
    return [...map.entries()];
  }, [branches]);

  const states = new Set(branches.map((b) => b.state).filter(Boolean)).size;
  const fleet = branches.reduce((sum, b) => sum + Number(b.rental_fleet || 0), 0);

  return (
    <>
      <PageHero
        eyebrow="Coast to coast"
        title="Six cities."
        accent="One standard."
        text="Flagship showrooms, airport counters and delivery hubs — every Crown Drive branch is staffed by people who care about cars as much as you do."
        image={HERO}
        crumbs={[{ label: 'Branches' }]}
      >
        <Button href="#locations" variant="contained">Find a branch</Button>
        <Button component="a" href="tel:+18005550199" variant="outlined" startIcon={<PhoneIcon />}>Speak to us</Button>
      </PageHero>

      <Section>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={{ xs: 3, md: 8 }} sx={{ mb: 6 }} flexWrap="wrap">
          {[
            ['Cities', states || 6],
            ['Rental vehicles', fleet || 100],
            ['Airport counters', 3],
            ['Average rating', 4.9],
          ].map(([label, value]) => (
            <Box key={label}>
              <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 40, color: 'gold', lineHeight: 1 }}>
                <CountUp end={Number(value)} decimals={label === 'Average rating' ? 1 : 0} />
              </Typography>
              <Typography sx={{ fontSize: 10.5, letterSpacing: '0.16em', textTransform: 'uppercase', color: 'text.secondary', mt: 0.6 }}>{label}</Typography>
            </Box>
          ))}
        </Stack>

        <Box id="locations" sx={{ scrollMarginTop: 100 }}>
          {loading ? <LoadingBlock height={420} /> : branches.length === 0 ? (
            <EmptyState title="No branches published yet" text="Our locations are being updated. Please contact the concierge team for assistance." />
          ) : (
            <Stack spacing={7}>
              {grouped.map(([state, list]) => (
                <Box key={state}>
                  <SectionHeading
                    eyebrow={STATE_NAMES[state] || state}
                    title={`${list.length} ${list.length === 1 ? 'location' : 'locations'}`}
                    sx={{ mb: 3 }}
                  />
                  <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(3, 1fr)' }, gap: 2.6 }}>
                    {list.map((branch, i) => (
                      <FadeIn key={branch.id} delay={i * 0.05}>
                        <BranchCard branch={branch} index={branches.indexOf(branch)} />
                      </FadeIn>
                    ))}
                  </Box>
                </Box>
              ))}
            </Stack>
          )}
        </Box>
      </Section>

      <Section sx={{ borderTop: '1px solid rgba(200,162,74,0.14)', bgcolor: '#0a0a0a' }}>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' }, gap: 3 }}>
          {[
            { icon: <PlaceIcon />, title: 'Airport collection', text: 'Meet your car at arrivals. Our airport desks at LAX, JFK and MIA operate from 06:00 to midnight.' },
            { icon: <ScheduleIcon />, title: 'Seven-day service', text: 'Counters are open every day, with 24/7 roadside assistance included on every rental.' },
            { icon: <PhoneIcon />, title: 'One number', text: 'Call +1 (800) 555-0199 and we will connect you with the branch best placed to help.' },
          ].map((item) => (
            <Box key={item.title} sx={{ p: 3, borderRadius: '14px', border: '1px solid rgba(200,162,74,0.14)', bgcolor: '#101010' }}>
              <Box sx={{ color: 'gold', mb: 1.6, '& svg': { fontSize: 26 } }}>{item.icon}</Box>
              <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 25, mb: 1 }}>{item.title}</Typography>
              <Typography sx={{ fontSize: 13.5, color: 'text.secondary', lineHeight: 1.8 }}>{item.text}</Typography>
            </Box>
          ))}
        </Box>
        <Chip label="Delivery available within 50 miles of every active branch" variant="outlined" sx={{ mt: 4, color: 'gold', borderColor: 'rgba(200,162,74,0.35)' }} />
      </Section>
    </>
  );
}
