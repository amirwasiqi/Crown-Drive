import { useMemo, useState } from 'react';
import {
  Accordion, AccordionDetails, AccordionSummary, Box, Button, Chip, Stack, TextField, Typography,
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import SearchIcon from '@mui/icons-material/Search';
import InputAdornment from '@mui/material/InputAdornment';
import { Link } from 'react-router-dom';
import PageHero from '../components/layout/PageHero';
import { Section } from '../components/ui/Section';
import { useDocumentTitle } from '../components/ui/Common';

const HERO = 'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1900&q=80';

const GROUPS = [
  {
    key: 'rentals',
    label: 'Rentals',
    items: [
      ['What do I need to collect a car?', 'A valid driving licence, a credit card in the primary driver’s name and a government-issued photo ID. International visitors should also bring their passport and an International Driving Permit if their licence is not in English.'],
      ['What is the minimum age?', 'The minimum age is 21. Drivers under 25 may be subject to a young-driver surcharge, shown before you confirm a booking. Some performance vehicles require drivers to be 25 or older.'],
      ['Is insurance included?', 'Every rate includes state-minimum liability protection. You can upgrade to Standard or Premium protection at booking — Premium includes a zero-deductible collision waiver, glass and tyres.'],
      ['How many miles are included?', 'Standard rentals include 200 miles per day. Additional mileage can be purchased at booking or from your dashboard, and unlimited mileage is available on selected long-term rentals.'],
      ['Can I add another driver?', 'Yes. Additional drivers can be added during checkout or at the branch. They must present a valid licence and be present at collection.'],
      ['What is the fuel policy?', 'Vehicles are collected full and should be returned full. If you prefer, we can refuel on return and charge the local pump price plus a small service fee.'],
      ['Can I extend my rental?', 'Open your reservation and choose Extend rental. We will check availability and quote any difference before you confirm.'],
      ['What happens if I cancel?', 'Reservations can be cancelled free of charge up to 24 hours before collection. Later cancellations may incur one day’s rental. Any eligible refund is processed to the original payment method.'],
    ],
  },
  {
    key: 'sales',
    label: 'Buying',
    items: [
      ['Are your vehicles inspected?', 'Every certified vehicle passes a 172-point mechanical and cosmetic inspection, supported by a vehicle history report. You are welcome to arrange an independent inspection before purchase.'],
      ['Can I reserve a vehicle?', 'Yes. A 10% deposit reserves any vehicle for seven days while you complete payment or arrange finance. The balance is due on collection or delivery.'],
      ['Do you accept trade-ins?', 'We do. Send us your current vehicle’s details and photographs through the contact form and our sales team will prepare a written offer, usually within one business day.'],
      ['Is finance available?', 'We work with several lending partners and can introduce you to a specialist broker. Finance is arranged separately and subject to status.'],
      ['How does delivery work?', 'We offer white-glove transport to any branch or to your address. Delivery is quoted based on distance and is confirmed before you pay.'],
    ],
  },
  {
    key: 'shop',
    label: 'The shop',
    items: [
      ['When will my order ship?', 'Orders placed before 2pm local time ship the same business day from our fulfilment partner. You will receive tracking details by email.'],
      ['Is shipping free?', 'Standard shipping is complimentary on orders over $150. Below that, a flat $12 fee applies. Expedited options are shown at checkout.'],
      ['Can I return a product?', 'Unopened products can be returned within 30 days of delivery for a full refund. If an item arrives damaged, contact us within 48 hours with photographs and we will replace it.'],
      ['Are the products used by your workshop?', 'Yes. Every product in the shop is tested by our own detailers before it is listed. We do not stock anything we would not use on our own cars.'],
    ],
  },
  {
    key: 'account',
    label: 'Account & payment',
    items: [
      ['Which payment methods do you accept?', 'Visa, Mastercard, American Express, Apple Pay and PayPal. Card details are handled by our payment provider and never stored by Crown Drive.'],
      ['Is my payment secure?', 'When online payment is available, the payment provider processes your details. Please never send card information through the contact form.'],
      ['How do I reset my password?', 'Use the Forgot password link on the sign-in page. We will email a secure, single-use link that expires after 60 minutes.'],
      ['How do I enable two-factor authentication?', 'Open Dashboard → Security → Set up two-factor authentication. Scan the QR code with an authenticator app and store the recovery codes we show you.'],
      ['Can I download a receipt or contract?', 'Yes. Receipts are available for every paid transaction and your rental contract can be downloaded from the reservation page.'],
    ],
  },
];

export default function FAQ() {
  useDocumentTitle('Frequently asked questions');
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState('all');
  const [open, setOpen] = useState('rentals-0');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return GROUPS
      .filter((g) => group === 'all' || g.key === group)
      .map((g) => ({
        ...g,
        items: g.items.filter(([question, answer]) => !q || question.toLowerCase().includes(q) || answer.toLowerCase().includes(q)),
      }))
      .filter((g) => g.items.length > 0);
  }, [query, group]);

  return (
    <>
      <PageHero
        eyebrow="Help centre"
        title="Answers, before"
        accent="you ask"
        text="Everything you need to know about renting, buying and shopping with Crown Drive. If your question is not here, our concierge team is one message away."
        image={HERO}
        height={{ xs: 320, md: 380 }}
        crumbs={[{ label: 'FAQ' }]}
      />

      <Section sx={{ pt: { xs: 6, md: 8 } }}>
        <Box sx={{ maxWidth: 900, mx: 'auto' }}>
          <TextField
            fullWidth
            placeholder="Search the help centre…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon sx={{ fontSize: 18, color: 'text.secondary' }} /></InputAdornment> }}
            sx={{ mb: 3 }}
          />
          <Stack direction="row" spacing={1} flexWrap="wrap" sx={{ mb: 4 }}>
            <Chip label="All topics" onClick={() => setGroup('all')} variant={group === 'all' ? 'filled' : 'outlined'} sx={{ borderColor: 'rgba(200,162,74,0.35)' }} />
            {GROUPS.map((g) => (
              <Chip key={g.key} label={g.label} onClick={() => setGroup(g.key)} variant={group === g.key ? 'filled' : 'outlined'} sx={{ borderColor: 'rgba(200,162,74,0.35)' }} />
            ))}
          </Stack>

          {filtered.length === 0 ? (
            <Box sx={{ py: 8, textAlign: 'center', border: '1px dashed rgba(200,162,74,0.24)', borderRadius: '14px' }}>
              <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 28 }}>No answers matched that search</Typography>
              <Typography sx={{ color: 'text.secondary', mt: 1, fontSize: 14 }}>Try a broader phrase, or send your question to our team.</Typography>
              <Button component={Link} to="/contact" variant="contained" sx={{ mt: 3 }}>Ask the concierge</Button>
            </Box>
          ) : filtered.map((g) => (
            <Box key={g.key} sx={{ mb: 5 }}>
              <Typography className="eyebrow" sx={{ mb: 1.6 }}>{g.label}</Typography>
              {g.items.map(([question, answer], i) => {
                const id = `${g.key}-${i}`;
                return (
                  <Accordion
                    key={id}
                    expanded={open === id}
                    onChange={(_, expanded) => setOpen(expanded ? id : '')}
                    disableGutters
                    sx={{ background: 'transparent', border: 0, borderTop: '1px solid rgba(200,162,74,0.14)', '&:before': { display: 'none' } }}
                  >
                    <AccordionSummary expandIcon={<ExpandMoreIcon sx={{ color: 'gold' }} />} sx={{ px: 0, '& .MuiAccordionSummary-content': { my: 2 } }}>
                      <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: { xs: 20, md: 24 }, pr: 2 }}>{question}</Typography>
                    </AccordionSummary>
                    <AccordionDetails sx={{ px: 0, pb: 3 }}>
                      <Typography sx={{ color: 'text.secondary', fontSize: 14, lineHeight: 1.9, maxWidth: 720 }}>{answer}</Typography>
                    </AccordionDetails>
                  </Accordion>
                );
              })}
            </Box>
          ))}

          <Box sx={{ mt: 5, p: { xs: 3, md: 4 }, borderRadius: '16px', border: '1px solid rgba(200,162,74,0.2)', bgcolor: '#0e0e0e', textAlign: 'center' }}>
            <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: { xs: 26, md: 32 } }}>Still looking for an answer?</Typography>
            <Typography sx={{ color: 'text.secondary', mt: 1, fontSize: 14 }}>Our team replies within one business day — often much sooner.</Typography>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} justifyContent="center" sx={{ mt: 2.6 }}>
              <Button component={Link} to="/contact" variant="contained">Contact us</Button>
              <Button href="tel:+18005550199" variant="outlined">Call +1 (800) 555-0199</Button>
            </Stack>
          </Box>
        </Box>
      </Section>
    </>
  );
}
