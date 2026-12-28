import { useEffect, useMemo, useState } from 'react';
import {
  Box, Button, Chip, Divider, Stack, Tab, Tabs, Typography,
} from '@mui/material';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import PlayCircleOutlineIcon from '@mui/icons-material/PlayCircleOutline';
import KeyIcon from '@mui/icons-material/Key';
import SellIcon from '@mui/icons-material/Sell';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import ShieldIcon from '@mui/icons-material/Shield';
import SupportAgentIcon from '@mui/icons-material/SupportAgent';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import FormatQuoteIcon from '@mui/icons-material/FormatQuote';
import StarIcon from '@mui/icons-material/Star';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { publicApi } from '../lib/api';
import { useSettings } from '../context/SettingsContext';
import { CountUp, Marquee, SplitText, BlurText, FadeIn, SpotlightCard, Magnet } from '../components/reactbits';
import BookingWidget from '../components/home/BookingWidget';
import VehicleCard from '../components/ui/VehicleCard';
import ProductCard from '../components/ui/ProductCard';
import BranchCard from '../components/ui/BranchCard';
import { Section, SectionHeading } from '../components/ui/Section';
import SmartImage from '../components/ui/SmartImage';
import { useDocumentTitle, LoadingBlock } from '../components/ui/Common';

const HERO_IMAGE = 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=2000&q=80';
const STORY_IMAGE = 'https://images.unsplash.com/photo-1503736334956-4c8f8e92946d?auto=format&fit=crop&w=1400&q=80';
const CTA_IMAGE = 'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1800&q=80';

const SERVICES = [
  {
    icon: <KeyIcon sx={{ fontSize: 30 }} />,
    title: 'Rentals',
    text: 'Daily, weekly and monthly access to a curated fleet. Delivered to your door or collected from any Crown Drive branch.',
    to: '/rentals',
    label: 'Explore rentals',
  },
  {
    icon: <SellIcon sx={{ fontSize: 30 }} />,
    title: 'Sales',
    text: 'Certified pre-owned and new arrivals, inspected across 180 points. Transparent pricing and full history.',
    to: '/sales',
    label: 'Browse for sale',
  },
  {
    icon: <AutoAwesomeIcon sx={{ fontSize: 30 }} />,
    title: 'Care & products',
    text: 'The same obsessive standard, bottled. Detailing, protection and accessories chosen by our workshop.',
    to: '/products',
    label: 'Shop the collection',
  },
];

const TESTIMONIALS = [
  { name: 'Alexandra M.', city: 'Beverly Hills', text: 'The most effortless rental I have ever experienced. The car arrived detailed, charged and exactly as described.', role: 'Range Rover Sport · 7 days' },
  { name: 'Daniel R.', city: 'Miami', text: 'I bought my 911 through Crown Drive. The inspection report was 30 pages deep and every question was answered the same day.', role: 'Porsche 911 Carrera · Purchase' },
  { name: 'Priya S.', city: 'Manhattan', text: 'Booked a G-Wagon for a weekend in the Hamptons. Delivery was punctual to the minute. This is how it should be done.', role: 'Mercedes G 550 · 3 days' },
];

export default function Home() {
  useDocumentTitle(null);
  const { t } = useTranslation();
  const { stats } = useSettings();
  const [tab, setTab] = useState('rent');
  const [rentals, setRentals] = useState([]);
  const [sales, setSales] = useState([]);
  const [products, setProducts] = useState([]);
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const [r1, saleRes, prodRes, branchRes] = await Promise.all([
          publicApi.vehicles({ mode: 'rent', sort: 'rating', limit: 8 }),
          publicApi.salesListings({ limit: 8, sort: 'rating' }),
          publicApi.products({ limit: 4, sort: 'rating' }),
          publicApi.branches(),
        ]);
        if (!alive) return;
        setRentals(r1.data.data || []);
        setSales((saleRes.data.data || []).map((l) => ({ ...l, id: l.vehicle_id, sale_price: l.price })));
        setProducts(prodRes.data.data || []);
        setBranches(branchRes.data.data || []);
      } catch {
        /* quiet fallback */
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, []);

  const shown = useMemo(() => (tab === 'rent' ? rentals : sales).slice(0, 6), [tab, rentals, sales]);

  return (
    <Box>
      {/* ---------------------------------------------------------------- hero */}
      <Box
        sx={{
          position: 'relative',
          minHeight: { xs: 'auto', md: 'clamp(560px, 78svh, 840px)' },
          display: 'flex',
          alignItems: 'center',
          overflow: 'hidden',
        }}
      >
        <Box sx={{ position: 'absolute', inset: 0 }}>
          <Box
            component="img"
            src={HERO_IMAGE}
            alt="Crown Drive performance vehicle"
            sx={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 60%', filter: { xs: 'saturate(0.85) brightness(0.65)', md: 'saturate(0.85)' } }}
          />
          <Box sx={{ position: 'absolute', inset: 0, background: 'linear-gradient(90deg, rgba(5,5,5,0.94) 0%, rgba(5,5,5,0.72) 45%, rgba(5,5,5,0.25) 100%)' }} />
          <Box sx={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(5,5,5,0.7) 0%, transparent 30%, transparent 65%, #070707 100%)' }} />
        </Box>

        <Box className="container-lux" sx={{ position: 'relative', zIndex: 1, pt: { xs: 7, md: 8 }, pb: { xs: 6, md: 12 } }}>
          <FadeIn>
            <Stack direction="row" spacing={1.4} alignItems="center" sx={{ mb: 3 }}>
              <Box sx={{ width: 44, height: '1px', flexShrink: 0, bgcolor: 'gold' }} />
              <Typography className="eyebrow">{t('hero.eyebrow')}</Typography>
            </Stack>
          </FadeIn>

          <Typography variant="h1" className="hero-title" sx={{ maxWidth: 860 }}>
            <SplitText text={t('hero.title1')} stagger={0.08} />
            <br />
            <Box component="span" className="gold-text">
              <SplitText text={t('hero.title2')} delay={0.25} stagger={0.07} />
            </Box>
          </Typography>

          <BlurText
            text={t('hero.subtitle')}
            delay={0.5}
            sx={{ mt: 3, color: 'rgba(243,238,226,0.86)', maxWidth: 560, fontSize: { xs: 15, md: 17 }, lineHeight: 1.8 }}
          />

          <FadeIn delay={0.65}>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mt: 4.5 }}>
              <Magnet strength={0.18} sx={{ '& > span, & a': { width: '100%' } }}>
                <Button component={Link} to="/rentals" size="large" variant="contained" endIcon={<ArrowForwardIcon />} sx={{ px: 4, py: 1.5 }}>
                  {t('hero.rental')}
                </Button>
              </Magnet>
              <Button component={Link} to="/sales" size="large" variant="outlined" startIcon={<PlayCircleOutlineIcon />} sx={{ px: 3.5, py: 1.5, borderColor: 'rgba(243,238,226,0.35)', color: 'text.primary' }}>
                {t('hero.browse')}
              </Button>
            </Stack>
          </FadeIn>

          <FadeIn delay={0.9}>
            <Stack sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', sm: 'repeat(4, auto)' }, justifyContent: 'start', gap: { xs: 2.5, sm: 4, md: 6 }, mt: { xs: 5, md: 6 } }}>
              {[
                [stats.vehicles || 100, '+', 'Curated vehicles'],
                [stats.branches || 6, '', 'US locations'],
                ['4.9', '★', 'Average rating'],
                [24, '/7', 'Concierge'],
              ].map(([value, suffix, label]) => (
                <Box key={label}>
                  <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: { xs: 30, md: 38 }, fontWeight: 600, color: 'cream', lineHeight: 1 }}>
                    {typeof value === 'number' ? <CountUp end={value} /> : value}<Box component="span" sx={{ color: 'gold', fontSize: 20 }}>{suffix}</Box>
                  </Typography>
                  <Typography sx={{ fontSize: 10.5, color: 'rgba(243,238,226,0.72)', textTransform: 'uppercase', letterSpacing: '0.2em', mt: 0.8 }}>{label}</Typography>
                </Box>
              ))}
            </Stack>
          </FadeIn>
        </Box>

      </Box>
      <Box className="container-lux" sx={{ position: 'relative', mt: { xs: 0, md: -5 } }}>
        <BookingWidget />
      </Box>

      {/* --------------------------------------------------------------- marquee */}
      <Box sx={{ pt: { xs: 6, md: 8 }, pb: { xs: 2, md: 4 }, borderBottom: '1px solid rgba(200,162,74,0.1)' }}>
        <Marquee items={['Porsche', 'Mercedes-AMG', 'Range Rover', 'BMW M', 'Audi Sport', 'Bentley', 'Tesla', 'Maserati']} />
      </Box>

      {/* ----------------------------------------------------------------- fleet */}
      <Section id="fleet">
        <SectionHeading
          eyebrow={t('home.fleetEyebrow')}
          title={t('home.fleetTitle')}
          text={t('home.fleetText')}
          action={
            <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ borderBottom: '1px solid rgba(200,162,74,0.2)' }}>
              <Tab value="rent" label="For rent" sx={{ fontSize: 12, letterSpacing: '0.12em' }} />
              <Tab value="sale" label="For sale" sx={{ fontSize: 12, letterSpacing: '0.12em' }} />
            </Tabs>
          }
        />
        {loading ? (
          <LoadingBlock height={360} />
        ) : (
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: 'repeat(3, 1fr)' }, gap: { xs: 2, md: 2.6 } }}>
            {shown.map((vehicle, i) => (
              <FadeIn key={vehicle.id} delay={i * 0.06}>
                <VehicleCard vehicle={vehicle} mode={tab} />
              </FadeIn>
            ))}
          </Box>
        )}
        <Stack alignItems="center" sx={{ mt: 5 }}>
          <Button component={Link} to={tab === 'rent' ? '/rentals' : '/sales'} variant="outlined" endIcon={<ArrowForwardIcon />} sx={{ px: 4 }}>
            {tab === 'rent' ? 'View the full rental fleet' : 'View all vehicles for sale'}
          </Button>
        </Stack>
      </Section>

      {/* ----------------------------------------------------------------- story */}
      <Box sx={{ position: 'relative', borderBlock: '1px solid rgba(200,162,74,0.14)', background: 'linear-gradient(180deg,#0a0a0a,#070707)' }}>
        <Box className="container-lux" sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: { xs: 5, md: 8 }, alignItems: 'center', py: { xs: 8, md: 12 } }}>
          <Box sx={{ position: 'relative' }}>
            <SmartImage src={STORY_IMAGE} alt="Crown Drive detailing" ratio="4/5" seed={3} sx={{ borderRadius: '16px' }} />
            <Box
              sx={{
                position: 'absolute', right: { xs: -8, md: -30 }, bottom: { xs: -24, md: 40 }, p: 3, minWidth: 210,
                borderRadius: '14px', background: 'rgba(10,10,10,0.9)', backdropFilter: 'blur(14px)',
                border: '1px solid rgba(200,162,74,0.3)', boxShadow: '0 30px 60px rgba(0,0,0,0.5)',
              }}
            >
              <Typography className="eyebrow" sx={{ fontSize: 9 }}>Since 2012</Typography>
              <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 34, lineHeight: 1.1, mt: 0.6 }}>
                <CountUp end={Math.max(1, new Date().getFullYear() - 2012)} /> years
              </Typography>
              <Typography sx={{ fontSize: 12, color: 'text.secondary', mt: 0.4 }}>of obsessive automotive care</Typography>
            </Box>
          </Box>

          <Box>
            <FadeIn>
              <Typography className="eyebrow" sx={{ mb: 1.6 }}>The Crown Drive standard</Typography>
              <Typography variant="h2" sx={{ fontSize: { xs: 36, md: 52 }, lineHeight: 1.03 }}>
                Not a rental company.<br /><Box component="span" className="gold-text">A standard.</Box>
              </Typography>
              <Typography sx={{ color: 'text.secondary', mt: 2.5, lineHeight: 1.9, fontSize: 15 }}>
                Every vehicle in our care is inspected, detailed and photographed before it reaches you. We reject more
                cars than we accept — because the difference is felt the moment you open the door.
              </Typography>
            </FadeIn>
            <Stack spacing={2.4} sx={{ mt: 4 }}>
              {[
                ['180-point inspection', 'Mechanical, cosmetic and history verification on every vehicle.'],
                ['Concierge delivery', 'To your home, hotel or office — within 25 miles, complimentary.'],
                ['One point of contact', 'A named specialist from booking to return. No queues, no call centres.'],
              ].map(([title, text], i) => (
                <FadeIn key={title} delay={0.1 + i * 0.08}>
                  <Stack direction="row" spacing={2}>
                    <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 22, color: 'gold', minWidth: 34 }}>
                      0{i + 1}
                    </Typography>
                    <Box>
                      <Typography sx={{ fontWeight: 600, fontSize: 14.5 }}>{title}</Typography>
                      <Typography sx={{ color: 'text.secondary', fontSize: 13.5, mt: 0.4 }}>{text}</Typography>
                    </Box>
                  </Stack>
                </FadeIn>
              ))}
            </Stack>
            <Button component={Link} to="/about" variant="text" endIcon={<ArrowForwardIcon />} sx={{ mt: 3, pl: 0 }}>
              Our story
            </Button>
          </Box>
        </Box>
      </Box>

      {/* -------------------------------------------------------------- services */}
      <Section>
        <SectionHeading
          eyebrow={t('home.servicesEyebrow')}
          title={t('home.servicesTitle')}
          align="center"
          text="Three ways to experience Crown Drive — each delivered with the same uncompromising attention."
        />
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' }, gap: 2.6 }}>
          {SERVICES.map((service, i) => (
            <FadeIn key={service.title} delay={i * 0.08}>
              <SpotlightCard
                sx={{
                  p: 4, height: '100%', borderRadius: '16px', background: '#111',
                  border: '1px solid rgba(200,162,74,0.14)',
                  display: 'flex', flexDirection: 'column', transition: 'border-color .4s',
                  '&:hover': { borderColor: 'rgba(200,162,74,0.4)' },
                }}
              >
                <Box sx={{ color: 'gold', mb: 2.4 }}>{service.icon}</Box>
                <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 30 }}>{service.title}</Typography>
                <Typography sx={{ color: 'text.secondary', mt: 1.2, lineHeight: 1.8, fontSize: 14, flex: 1 }}>{service.text}</Typography>
                <Button component={Link} to={service.to} endIcon={<ArrowForwardIcon />} sx={{ mt: 3, alignSelf: 'flex-start', pl: 0 }}>
                  {service.label}
                </Button>
              </SpotlightCard>
            </FadeIn>
          ))}
        </Box>
      </Section>

      {/* -------------------------------------------------------------- branches */}
      <Box sx={{ background: '#0a0a0a', borderBlock: '1px solid rgba(200,162,74,0.12)' }}>
        <Section>
          <SectionHeading
            eyebrow={t('home.branchesEyebrow')}
            title={t('home.branchesTitle')}
            text="From Beverly Hills to Manhattan, every location is staffed by specialists and stocked with the full collection."
            action={<Button component={Link} to="/branches" variant="outlined" endIcon={<LocationOnIcon />}>Find a branch</Button>}
          />
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: 'repeat(3, 1fr)' }, gap: 2.4 }}>
            {branches.slice(0, 6).map((branch, i) => (
              <FadeIn key={branch.id} delay={i * 0.05}>
                <BranchCard branch={branch} index={i} />
              </FadeIn>
            ))}
          </Box>
        </Section>
      </Box>

      {/* -------------------------------------------------------------- products */}
      <Section>
        <SectionHeading
          eyebrow={t('home.productsEyebrow')}
          title={t('home.productsTitle')}
          text="The products our own workshop uses — available to you."
          action={<Button component={Link} to="/products" variant="outlined" endIcon={<ArrowForwardIcon />}>Shop all</Button>}
        />
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, 1fr)' }, gap: 2.2 }}>
          {products.map((product, i) => (
            <FadeIn key={product.id} delay={i * 0.06}><ProductCard product={product} /></FadeIn>
          ))}
        </Box>
      </Section>

      {/* ---------------------------------------------------------- testimonials */}
      <Box sx={{ position: 'relative', borderBlock: '1px solid rgba(200,162,74,0.12)', background: 'radial-gradient(700px 300px at 50% 0%, rgba(200,162,74,0.08), transparent 60%), #080808' }}>
        <Section>
          <SectionHeading eyebrow="Client stories" title="Quietly exceptional" align="center" />
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' }, gap: 2.6 }}>
            {TESTIMONIALS.map((item, i) => (
              <FadeIn key={item.name} delay={i * 0.08}>
                <Box sx={{ p: 3.4, height: '100%', borderRadius: '16px', border: '1px solid rgba(200,162,74,0.14)', background: 'rgba(17,17,17,0.7)' }}>
                  <FormatQuoteIcon sx={{ color: 'rgba(200,162,74,0.6)', fontSize: 30 }} />
                  <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 21, lineHeight: 1.45, mt: 1 }}>“{item.text}”</Typography>
                  <Divider sx={{ my: 2.4, borderColor: 'rgba(200,162,74,0.14)' }} />
                  <Stack direction="row" justifyContent="space-between" alignItems="center">
                    <Box>
                      <Typography sx={{ fontSize: 13, fontWeight: 600 }}>{item.name}</Typography>
                      <Typography sx={{ fontSize: 11.5, color: 'text.secondary' }}>{item.city} · {item.role}</Typography>
                    </Box>
                    <Stack direction="row" spacing={0.2}>
                      {Array.from({ length: 5 }).map((_, s) => <StarIcon key={s} sx={{ fontSize: 13, color: 'gold' }} />)}
                    </Stack>
                  </Stack>
                </Box>
              </FadeIn>
            ))}
          </Box>
        </Section>
      </Box>

      {/* ------------------------------------------------------------------- cta */}
      <Box sx={{ position: 'relative', overflow: 'hidden' }}>
        <Box sx={{ position: 'absolute', inset: 0 }}>
          <Box component="img" src={CTA_IMAGE} alt="" sx={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          <Box sx={{ position: 'absolute', inset: 0, background: 'linear-gradient(90deg, rgba(5,5,5,0.94), rgba(5,5,5,0.55))' }} />
        </Box>
        <Box className="container-lux" sx={{ position: 'relative', zIndex: 1, py: { xs: 10, md: 14 }, textAlign: 'center' }}>
          <FadeIn>
            <Chip icon={<ShieldIcon />} label="Fully insured · 24/7 concierge" sx={{ mb: 3, bgcolor: 'rgba(200,162,74,0.12)', color: 'gold', border: '1px solid rgba(200,162,74,0.3)' }} />
            <Typography variant="h2" sx={{ fontSize: { xs: 38, md: 62 }, lineHeight: 1.02, maxWidth: 900, mx: 'auto' }}>
              Your next chapter starts with a <Box component="span" className="gold-text">single drive.</Box>
            </Typography>
            <Typography sx={{ color: 'rgba(243,238,226,0.7)', mt: 2, maxWidth: 520, mx: 'auto', fontSize: 15 }}>
              Speak with a specialist, arrange delivery, or simply explore the fleet. We will handle the rest.
            </Typography>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} justifyContent="center" sx={{ mt: 4 }}>
              <Button component={Link} to="/rentals" size="large" variant="contained" endIcon={<ArrowForwardIcon />} sx={{ px: 4 }}>Book a vehicle</Button>
              <Button component={Link} to="/contact" size="large" variant="outlined" startIcon={<SupportAgentIcon />} sx={{ px: 3.4, borderColor: 'rgba(243,238,226,0.4)', color: 'text.primary' }}>
                Talk to a specialist
              </Button>
            </Stack>
          </FadeIn>
        </Box>
      </Box>

      <Box sx={{ py: 3, borderTop: '1px solid rgba(200,162,74,0.1)', textAlign: 'center' }}>
        <Typography sx={{ fontSize: 11, letterSpacing: '0.2em', color: 'text.secondary', textTransform: 'uppercase' }}>
          Crown Drive · Beverly Hills · Miami · Manhattan · Chicago · Dallas · Las Vegas
        </Typography>
      </Box>
    </Box>
  );
}
