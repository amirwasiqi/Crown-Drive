import { useState } from 'react';
import {
  Alert, Box, Button, Checkbox, CircularProgress, FormControlLabel, MenuItem, Stack, TextField, Typography,
} from '@mui/material';
import SendIcon from '@mui/icons-material/Send';
import PlaceIcon from '@mui/icons-material/Place';
import PhoneIcon from '@mui/icons-material/Phone';
import EmailIcon from '@mui/icons-material/Email';
import ScheduleIcon from '@mui/icons-material/Schedule';
import PageHero from '../components/layout/PageHero';
import { Section } from '../components/ui/Section';
import { useDocumentTitle } from '../components/ui/Common';
import { publicApi, apiError } from '../lib/api';
import { useSettings } from '../context/SettingsContext';
import { useToast } from '../context/ToastContext';
import { Link, useLocation } from 'react-router-dom';

const HERO = 'https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=1900&q=80';

const SUBJECTS = [
  'Rental enquiry',
  'Vehicle purchase',
  'Existing reservation',
  'Shop order',
  'Partnership',
  'Press',
  'Careers',
  'Something else',
];

export default function Contact() {
  useDocumentTitle('Contact us');
  const { brand } = useSettings();
  const toast = useToast();
  const { state } = useLocation();
  const [form, setForm] = useState({
    name: '', email: '', phone: '', consent: false, website: '',
    subject: SUBJECTS.includes(state?.subject) ? state.subject : '',
    message: typeof state?.message === 'string' ? state.message.slice(0, 5000) : '',
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(null);

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  const validate = () => {
    const next = {};
    if (form.name.trim().length < 2) next.name = 'Enter your name';
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email.trim())) next.email = 'Enter a valid email';
    if (!form.subject) next.subject = 'Choose a subject';
    if (form.message.trim().length < 10) next.message = 'Please write at least 10 characters';
    if (!form.consent) next.consent = 'Please accept the privacy policy';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    try {
      const res = await publicApi.contact({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() || undefined,
        subject: form.subject,
        message: form.message.trim(),
        consent: true,
        website: form.website,
      });
      setSent({ ...res.data.data, name: form.name.trim() });
      toast.success('Message received. Thank you!');
      setForm({ name: '', email: '', phone: '', subject: '', message: '', consent: false, website: '' });
    } catch (err) {
      toast.error(apiError(err, 'We could not send your message. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <PageHero
        eyebrow="Concierge"
        title="Let's talk"
        accent="cars"
        text="Questions about a reservation, a vehicle for sale, or simply want a recommendation? A real person will reply within one business day."
        image={HERO}
        crumbs={[{ label: 'Contact' }]}
      />

      <Section sx={{ pt: { xs: 6, md: 8 } }}>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1.2fr 1fr' }, gap: { xs: 4, md: 6 }, alignItems: 'start' }}>
          <Box>
            {sent ? (
              <Box sx={{ p: { xs: 3, md: 4 }, borderRadius: '16px', border: '1px solid rgba(200,162,74,0.24)', bgcolor: '#101010' }}>
                <Typography className="eyebrow" sx={{ mb: 1.2 }}>Message received</Typography>
                <Typography variant="h2" sx={{ fontSize: { xs: 32, md: 42 } }}>Thank you, {sent.name}.</Typography>
                <Typography sx={{ color: 'text.secondary', mt: 1.6, fontSize: 14.5, lineHeight: 1.9 }}>
                  {sent.emailStatus === 'sent'
                    ? 'Your message is on its way to our team. We’ll reply within one business day.'
                    : 'Your message is saved in our team’s inbox. Email notification is delayed, so there’s no need to send it again.'}
                </Typography>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ mt: 3 }}>
                  <Button onClick={() => setSent(null)} variant="contained">Send another message</Button>
                  <Button component={Link} to="/faq" variant="outlined">Read the FAQ</Button>
                </Stack>
              </Box>
            ) : (
              <Box component="form" onSubmit={submit} noValidate sx={{ p: { xs: 3, md: 4 }, borderRadius: '16px', border: '1px solid rgba(200,162,74,0.18)', bgcolor: '#0e0e0e' }}>
                <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: { xs: 28, md: 34 }, mb: 0.6 }}>Send a message</Typography>
                <Typography sx={{ fontSize: 13, color: 'text.secondary', mb: 3 }}>Fields marked required help us route your message to the right team.</Typography>
                <Stack spacing={2}>
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                    <TextField fullWidth required label="Your name" value={form.name} onChange={(e) => set({ name: e.target.value })} error={Boolean(errors.name)} helperText={errors.name} />
                    <TextField fullWidth required label="Email" type="email" value={form.email} onChange={(e) => set({ email: e.target.value })} error={Boolean(errors.email)} helperText={errors.email} />
                  </Stack>
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                    <TextField fullWidth label="Phone (optional)" value={form.phone} onChange={(e) => set({ phone: e.target.value })} />
                    <TextField select fullWidth required label="Subject" value={form.subject} onChange={(e) => set({ subject: e.target.value })} error={Boolean(errors.subject)} helperText={errors.subject}>
                      {SUBJECTS.map((subject) => <MenuItem key={subject} value={subject}>{subject}</MenuItem>)}
                    </TextField>
                  </Stack>
                  <TextField
                    fullWidth required multiline minRows={6} label="How can we help?"
                    value={form.message} onChange={(e) => set({ message: e.target.value })}
                    error={Boolean(errors.message)} helperText={errors.message || `${form.message.length}/5000`}
                    inputProps={{ maxLength: 5000 }}
                  />
                  <TextField
                    value={form.website} onChange={(e) => set({ website: e.target.value })}
                    sx={{ position: 'absolute', left: -9999, width: '1px', height: '1px', overflow: 'hidden' }}
                    inputProps={{ tabIndex: -1 }} autoComplete="off" aria-hidden="true"
                  />
                  <FormControlLabel
                    control={<Checkbox size="small" checked={form.consent} onChange={(e) => set({ consent: e.target.checked })} />}
                    label={<Typography sx={{ fontSize: 12.5, color: errors.consent ? 'error.main' : 'text.secondary' }}>
                      I agree to the <Link to="/privacy" style={{ color: '#C8A24A' }}>privacy policy</Link> and consent to being contacted about this enquiry.
                    </Typography>}
                  />
                  <Button type="submit" variant="contained" size="large" disabled={submitting} endIcon={submitting ? undefined : <SendIcon />} sx={{ alignSelf: 'flex-start', minWidth: 200 }}>
                    {submitting ? <CircularProgress size={20} sx={{ color: '#080808' }} /> : 'Send message'}
                  </Button>
                </Stack>
              </Box>
            )}
          </Box>

          <Stack spacing={2.4}>
            <Box sx={{ p: 3, borderRadius: '14px', border: '1px solid rgba(200,162,74,0.14)', bgcolor: '#101010' }}>
              <Typography className="eyebrow" sx={{ mb: 1.6 }}>Direct lines</Typography>
              {[
                { icon: <PhoneIcon />, label: brand?.phone || '+1 (800) 555-0199', href: `tel:${(brand?.phone || '+18005550199').replace(/[^+\d]/g, '')}`, hint: 'Every day, 07:00 – 22:00' },
                ...(brand?.email && !brand.email.endsWith('.example')
                  ? [{ icon: <EmailIcon />, label: brand.email, href: 'mailto:' + brand.email, hint: 'Replies within one business day' }]
                  : []),
                { icon: <PlaceIcon />, label: 'Six branches across the US', href: '/branches', hint: 'Beverly Hills · Manhattan · Miami · Chicago · Dallas · Las Vegas' },
                { icon: <ScheduleIcon />, label: 'Roadside assistance', href: 'tel:+18005550177', hint: '24 hours, every day, included with every rental' },
              ].map((item) => (
                <Stack key={item.label} direction="row" spacing={1.6} sx={{ py: 1.4, borderTop: '1px solid rgba(200,162,74,0.1)', '&:first-of-type': { borderTop: 0 } }}>
                  <Box sx={{ color: 'gold', '& svg': { fontSize: 19 } }}>{item.icon}</Box>
                  <Box>
                    {item.href.startsWith('/') ? (
                      <Typography component={Link} to={item.href} sx={{ fontSize: 14, fontWeight: 500, '&:hover': { color: 'gold' } }}>{item.label}</Typography>
                    ) : (
                      <Typography component="a" href={item.href} sx={{ fontSize: 14, fontWeight: 500, '&:hover': { color: 'gold' } }}>{item.label}</Typography>
                    )}
                    <Typography sx={{ fontSize: 11.5, color: 'text.secondary', mt: 0.3 }}>{item.hint}</Typography>
                  </Box>
                </Stack>
              ))}
            </Box>

            <Box sx={{ p: 3, borderRadius: '14px', border: '1px solid rgba(200,162,74,0.14)', bgcolor: '#0b0b0b' }}>
              <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 24, mb: 1 }}>Already a customer?</Typography>
              <Typography sx={{ fontSize: 13, color: 'text.secondary', lineHeight: 1.8 }}>
                The fastest route is your dashboard, where you can view a reservation, download a contract, change a return date or track an order.
              </Typography>
              <Button component={Link} to="/dashboard" variant="outlined" fullWidth sx={{ mt: 2 }}>Open my dashboard</Button>
            </Box>

            <Alert severity="info" sx={{ bgcolor: 'rgba(200,162,74,0.06)', fontSize: 12.5 }}>
              For urgent issues during an active rental, call the roadside line above. Messages sent here are monitored during office hours.
            </Alert>
          </Stack>
        </Box>
      </Section>
    </>
  );
}
