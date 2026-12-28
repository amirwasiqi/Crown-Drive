import { Box, Button, Divider, IconButton, Stack, Typography } from '@mui/material';
import InstagramIcon from '@mui/icons-material/Instagram';
import FacebookIcon from '@mui/icons-material/Facebook';
import XIcon from '@mui/icons-material/X';
import YouTubeIcon from '@mui/icons-material/YouTube';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Logo from '../ui/Logo';
import { useSettings } from '../../context/SettingsContext';

const COLUMNS = [
  {
    title: 'explore',
    links: [
      ['Rentals', '/rentals'],
      ['For sale', '/sales'],
      ['The shop', '/products'],
      ['Branches', '/branches'],
      ['Our fleet', '/rentals'],
    ],
  },
  {
    title: 'company',
    links: [
      ['About', '/about'],
      ['Careers', '/about#careers'],
      ['Journal', '/about#journal'],
      ['Press', '/contact'],
      ['Partners', '/contact'],
    ],
  },
  {
    title: 'support',
    links: [
      ['Contact', '/contact'],
      ['FAQ', '/faq'],
      ['My account', '/dashboard'],
      ['Rental terms', '/terms'],
      ['Insurance', '/faq'],
    ],
  },
  {
    title: 'legal',
    links: [
      ['Terms of service', '/terms'],
      ['Privacy policy', '/privacy'],
      ['Cookie policy', '/cookies'],
      ['Accessibility', '/privacy#accessibility'],
      ['Licences', '/privacy#licences'],
    ],
  },
];

export default function Footer() {
  const { t } = useTranslation();
  const { brand, settings } = useSettings();
  const hasEmail = brand?.email && !brand.email.endsWith('.example');

  return (
    <Box component="footer" sx={{ mt: 0, borderTop: '1px solid rgba(200,162,74,0.16)', background: 'linear-gradient(180deg, #080808, #050505)' }}>
      <Box className="container-lux" sx={{ pt: { xs: 6, md: 9 }, pb: 4 }}>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1.4fr repeat(4, 1fr)' }, gap: { xs: 5, md: 4 } }}>
          <Box>
            <Logo size="md" />
            <Typography sx={{ mt: 2.2, color: 'text.secondary', fontSize: 13.5, lineHeight: 1.8, maxWidth: 300 }}>
              {t('footer.tagline')}
            </Typography>
            <Stack direction="row" spacing={0.6} sx={{ mt: 2.5 }}>
              {settings?.social?.instagram && <IconButton size="small" component="a" href={settings.social.instagram} target="_blank" rel="noreferrer"><InstagramIcon fontSize="small" /></IconButton>}
              {settings?.social?.facebook && <IconButton size="small" component="a" href={settings.social.facebook} target="_blank" rel="noreferrer"><FacebookIcon fontSize="small" /></IconButton>}
              {settings?.social?.x && <IconButton size="small" component="a" href={settings.social.x} target="_blank" rel="noreferrer"><XIcon fontSize="small" /></IconButton>}
              {settings?.social?.youtube && <IconButton size="small" component="a" href={settings.social.youtube} target="_blank" rel="noreferrer"><YouTubeIcon fontSize="small" /></IconButton>}
            </Stack>
            <Box sx={{ mt: 2.5 }}>
              <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>{hasEmail ? brand.email : <Link to="/contact">Send us a message</Link>}</Typography>
              <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>{brand?.phone}</Typography>
            </Box>
          </Box>

          {COLUMNS.map((col) => (
            <Box key={col.title}>
              <Typography sx={{ fontSize: 11, letterSpacing: '0.24em', textTransform: 'uppercase', color: 'gold', mb: 2 }}>
                {t(`footer.${col.title}`)}
              </Typography>
              <Stack spacing={1.2}>
                {col.links.map(([label, to]) => (
                  <Typography
                    key={label}
                    component={Link}
                    to={to}
                    sx={{ fontSize: 13, color: 'text.secondary', transition: 'color .25s', '&:hover': { color: 'text.primary' } }}
                  >
                    {label}
                  </Typography>
                ))}
              </Stack>
            </Box>
          ))}
        </Box>

        <Box sx={{ mt: { xs: 6, md: 8 }, p: { xs: 3, md: 4 }, borderRadius: '16px', border: '1px solid rgba(200,162,74,0.18)', background: 'radial-gradient(600px 200px at 10% 0%, rgba(200,162,74,0.1), transparent 60%), #0b0b0b' }}>
          <Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, gap: 3, alignItems: { md: 'center' }, justifyContent: 'space-between' }}>
            <Box>
              <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: { xs: 26, md: 32 } }}>Questions about a vehicle or order?</Typography>
              <Typography sx={{ fontSize: 13.5, color: 'text.secondary', mt: 0.6 }}>Send our team a message and we’ll reply by email.</Typography>
            </Box>
            <Button component={Link} to="/contact" variant="contained" endIcon={<ArrowForwardIcon />}>Contact us</Button>
          </Box>
        </Box>

        <Divider sx={{ my: 4, borderColor: 'rgba(200,162,74,0.14)' }} />

        <Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, gap: 2, justifyContent: 'space-between', alignItems: { md: 'center' } }}>
          <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>
            © {new Date().getFullYear()} AutoLux Automotive Group. {t('footer.rights')}
          </Typography>
          {!!settings.paymentProviders?.length && <Stack direction="row" spacing={2} alignItems="center">
            <Typography sx={{ fontSize: 11, color: 'text.secondary' }}>VISA</Typography>
            <Typography sx={{ fontSize: 11, color: 'text.secondary' }}>MASTERCARD</Typography>
            <Typography sx={{ fontSize: 11, color: 'text.secondary' }}>AMEX</Typography>
            <Typography sx={{ fontSize: 11, color: 'text.secondary' }}>PAYPAL</Typography>
            <Typography sx={{ fontSize: 11, color: 'text.secondary' }}>APPLE PAY</Typography>
          </Stack>}
        </Box>
      </Box>
    </Box>
  );
}
