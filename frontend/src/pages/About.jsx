import { Box, Button, Chip, Divider, Stack, Typography } from '@mui/material';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import { Link } from 'react-router-dom';
import PageHero from '../components/layout/PageHero';
import { Section, SectionHeading } from '../components/ui/Section';
import SmartImage from '../components/ui/SmartImage';
import { FadeIn, CountUp, Marquee, SplitText } from '../components/reactbits';
import { useDocumentTitle } from '../components/ui/Common';
import { useSettings } from '../context/SettingsContext';

const HERO = 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1900&q=80';

const VALUES = [
  { n: '01', title: 'Cars first', text: 'We are drivers before we are operators. Every vehicle in the fleet is chosen because we would happily drive it home.' },
  { n: '02', title: 'Honest pricing', text: 'The price you see includes the things that matter. No surprise cleaning fees, no invented admin charges, no games.' },
  { n: '03', title: 'Human service', text: 'One named contact from reservation to return. Our team answers the phone, and the same person replies to your email.' },
  { n: '04', title: 'Quiet luxury', text: 'We would rather do a few things exceptionally than everything adequately. Restraint is part of the experience.' },
];

const TIMELINE = [
  ['2014', 'A single garage in Los Angeles', 'Crown Drive begins with six cars, one mechanic and an unreasonable standard for presentation.'],
  ['2017', 'The first flagship showroom', 'Our Sunset Boulevard location opens, pairing rentals with a curated sales floor.'],
  ['2020', 'Coast to coast', 'Branches open in New York, Miami and Chicago, bringing the same fleet standard to new cities.'],
  ['2023', 'The workshop collection', 'We launch our own line of detailing products and cabin accessories, tested on our own cars.'],
  ['2026', 'One hundred cars, six cities', 'A national fleet, a certified pre-owned programme and a concierge team that still answers the phone.'],
];

export default function About() {
  useDocumentTitle('About');
  const { stats } = useSettings();

  return (
    <>
      <PageHero
        eyebrow="Our story"
        title="Built by people"
        accent="who drive"
        text="Crown Drive was founded on a simple frustration: renting or buying a special car should feel as good as driving one. We built the company we wished existed."
        image={HERO}
        crumbs={[{ label: 'About' }]}
      >
        <Button component={Link} to="/rentals" variant="contained" endIcon={<ArrowForwardIcon />}>Explore the fleet</Button>
        <Button component={Link} to="/contact" variant="outlined">Meet the team</Button>
      </PageHero>

      <Section>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1.1fr 1fr' }, gap: { xs: 4, md: 7 }, alignItems: 'center' }}>
          <Box>
            <Typography className="eyebrow" sx={{ mb: 1.6 }}>The idea</Typography>
            <Typography variant="h2" sx={{ fontSize: { xs: 34, md: 50 }, lineHeight: 1.06 }}>
              A rental desk that feels like a <Box component="span" className="gold-text">private garage.</Box>
            </Typography>
            <Typography sx={{ mt: 2.4, color: 'text.secondary', fontSize: 15, lineHeight: 1.9 }}>
              We started with six cars and a conviction that the details are the product: a full tank, a clean cabin,
              a handover that takes five minutes rather than fifty. That conviction has not changed as we have grown.
            </Typography>
            <Typography sx={{ mt: 1.6, color: 'text.secondary', fontSize: 15, lineHeight: 1.9 }}>
              Today Crown Drive operates rental and sales showrooms in six US cities, a certified pre-owned programme, and a
              small workshop collection of products we use ourselves. What connects them is the same standard, applied
              without compromise.
            </Typography>
            <Stack direction="row" spacing={2} sx={{ mt: 3.4 }} flexWrap="wrap">
              {[['Cities', stats.branches || 6], ['Vehicles', stats.vehicles || 100], ['Customers', stats.customers || 1200]].map(([label, value]) => (
                <Box key={label} sx={{ minWidth: 110 }}>
                  <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 32, color: 'gold', lineHeight: 1 }}>
                    <CountUp end={Number(value)} />+
                  </Typography>
                  <Typography sx={{ fontSize: 10.5, letterSpacing: '0.16em', textTransform: 'uppercase', color: 'text.secondary', mt: 0.5 }}>{label}</Typography>
                </Box>
              ))}
            </Stack>
          </Box>
          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
            <SmartImage src="https://images.unsplash.com/photo-1553440569-bcc63803a83d?auto=format&fit=crop&w=900&q=80" ratio="3/4" seed={3} sx={{ borderRadius: '14px', mt: 6 }} />
            <SmartImage src="https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=900&q=80" ratio="3/4" seed={4} sx={{ borderRadius: '14px' }} />
            <SmartImage src="https://images.unsplash.com/photo-1503736334956-4c8f8e92946d?auto=format&fit=crop&w=900&q=80" ratio="4/3" seed={5} sx={{ borderRadius: '14px', gridColumn: '1 / -1' }} />
          </Box>
        </Box>
      </Section>

      <Box sx={{ borderBlock: '1px solid rgba(200,162,74,0.14)', bgcolor: '#0a0a0a', py: { xs: 5, md: 7 } }}>
        <Marquee items={['Rentals', 'Sales', 'Certified pre-owned', 'Workshop', 'Concierge', 'Six cities']} />
      </Box>

      <Section>
        <SectionHeading eyebrow="What we believe" title="Four principles, no exceptions" align="center" />
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', lg: 'repeat(4, 1fr)' }, gap: 2.6 }}>
          {VALUES.map((value, i) => (
            <FadeIn key={value.n} delay={i * 0.06}>
              <Box sx={{ p: 3, height: '100%', borderRadius: '14px', border: '1px solid rgba(200,162,74,0.14)', bgcolor: '#101010' }}>
                <Typography sx={{ fontSize: 11, letterSpacing: '0.22em', color: 'gold' }}>{value.n}</Typography>
                <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 26, mt: 1.2, mb: 1 }}>{value.title}</Typography>
                <Typography sx={{ fontSize: 13.5, color: 'text.secondary', lineHeight: 1.8 }}>{value.text}</Typography>
              </Box>
            </FadeIn>
          ))}
        </Box>
      </Section>

      <Section sx={{ borderTop: '1px solid rgba(200,162,74,0.12)', bgcolor: '#0a0a0a' }}>
        <SectionHeading eyebrow="Milestones" title="A short history" max={600} />
        <Stack spacing={0}>
          {TIMELINE.map(([year, title, text], i) => (
            <Box key={year} sx={{ display: 'grid', gridTemplateColumns: { xs: '70px 1fr', md: '120px 1fr' }, gap: 3, py: 3, borderTop: i === 0 ? 'none' : '1px solid rgba(200,162,74,0.1)' }}>
              <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: { xs: 26, md: 34 }, color: 'gold' }}>{year}</Typography>
              <Box>
                <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: { xs: 22, md: 27 } }}>{title}</Typography>
                <Typography sx={{ fontSize: 13.5, color: 'text.secondary', lineHeight: 1.8, mt: 0.6, maxWidth: 680 }}>{text}</Typography>
              </Box>
            </Box>
          ))}
        </Stack>
      </Section>

      <Section>
        <Box sx={{ p: { xs: 3, md: 5 }, borderRadius: '18px', border: '1px solid rgba(200,162,74,0.2)', background: 'radial-gradient(700px 260px at 10% 0%, rgba(200,162,74,0.12), transparent 60%), #0b0b0b' }}>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1.4fr 1fr' }, gap: 4, alignItems: 'center' }}>
            <Box>
              <Typography className="eyebrow" sx={{ mb: 1.4 }}>Careers</Typography>
              <Typography variant="h2" sx={{ fontSize: { xs: 32, md: 44 } }}>
                <SplitText text="Come and build the standard with us." />
              </Typography>
              <Typography sx={{ color: 'text.secondary', mt: 2, fontSize: 14.5, lineHeight: 1.85, maxWidth: 620 }}>
                We are always looking for people who notice the small things — detailers, advisors, technicians and
                operators who take pride in a well-run garage. Send us a note even if no role is listed.
              </Typography>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ mt: 3 }}>
                <Button component={Link} to="/contact" variant="contained">Introduce yourself</Button>
                <Button component={Link} to="/branches" variant="outlined">See our branches</Button>
              </Stack>
            </Box>
            <Box>
              <SmartImage src="https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=1000&q=80" ratio="16/11" seed={6} sx={{ borderRadius: '14px' }} />
              <Stack direction="row" spacing={1} sx={{ mt: 2 }} flexWrap="wrap">
                <Chip label="Equal opportunity employer" size="small" variant="outlined" />
                <Chip label="Six US cities" size="small" variant="outlined" />
              </Stack>
            </Box>
          </Box>
        </Box>
      </Section>

      <Section sx={{ borderTop: '1px solid rgba(200,162,74,0.12)', pt: { xs: 6, md: 8 } }}>
        <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" alignItems={{ md: 'center' }} spacing={3}>
          <Box>
            <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: { xs: 30, md: 40 } }}>Drive the extraordinary.</Typography>
            <Typography sx={{ color: 'text.secondary', mt: 0.8, fontSize: 14 }}>Reserve online in minutes, collect from a branch, or ask us to bring the car to you.</Typography>
          </Box>
          <Divider orientation="vertical" flexItem sx={{ display: { xs: 'none', md: 'block' }, borderColor: 'rgba(200,162,74,0.16)' }} />
          <Stack direction="row" spacing={1.5}>
            <Button component={Link} to="/rentals" variant="contained">Rent a car</Button>
            <Button component={Link} to="/sales" variant="outlined">Buy a car</Button>
          </Stack>
        </Stack>
      </Section>
    </>
  );
}
