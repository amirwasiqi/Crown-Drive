import { Box, Breadcrumbs, Link as MuiLink, Stack, Typography } from '@mui/material';
import NavigateNextIcon from '@mui/icons-material/NavigateNext';
import { Link } from 'react-router-dom';
import { Section } from '../ui/Section';
import { useDocumentTitle } from '../ui/Common';
import { FadeIn, Aurora } from '../reactbits';

/**
 * Shared legal document layout with an anchored table of contents.
 */
export default function LegalPage({ title, eyebrow = 'Legal', updated, intro, sections = [] }) {
  useDocumentTitle(title);

  return (
    <>
      <Box sx={{ position: 'relative', overflow: 'hidden', borderBottom: '1px solid rgba(200,162,74,0.16)', bgcolor: '#080808' }}>
        <Aurora />
        <Box className="container-lux" sx={{ position: 'relative', zIndex: 1, pt: { xs: 8, md: 11 }, pb: { xs: 6, md: 8 } }}>
          <Breadcrumbs separator={<NavigateNextIcon sx={{ fontSize: 14 }} />} sx={{ mb: 3 }}>
            <MuiLink component={Link} to="/" underline="hover" sx={{ fontSize: 11.5, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'text.secondary' }}>Home</MuiLink>
            <Typography sx={{ fontSize: 11.5, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'gold' }}>{title}</Typography>
          </Breadcrumbs>
          <Typography className="eyebrow" sx={{ mb: 1.4 }}>{eyebrow}</Typography>
          <Typography variant="h1" sx={{ fontSize: { xs: 38, md: 56 }, lineHeight: 1 }}>{title}</Typography>
          {updated && (
            <Typography sx={{ fontSize: 12, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'text.secondary', mt: 2 }}>
              Last updated {updated}
            </Typography>
          )}
          {intro && (
            <Typography sx={{ color: 'text.secondary', maxWidth: 760, mt: 2.4, fontSize: 15, lineHeight: 1.9 }}>
              {intro}
            </Typography>
          )}
        </Box>
      </Box>

      <Section sx={{ pt: { xs: 6, md: 8 }, pb: { xs: 8, md: 10 } }}>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '260px 1fr' }, gap: { xs: 4, lg: 7 }, alignItems: 'start' }}>
          <Box
            component="nav"
            sx={{
              position: { lg: 'sticky' }, top: { lg: 110 },
              p: 2.4, borderRadius: '12px', border: '1px solid rgba(200,162,74,0.14)', bgcolor: '#0c0c0c',
            }}
          >
            <Typography sx={{ fontSize: 10.5, letterSpacing: '0.2em', textTransform: 'uppercase', color: 'text.secondary', mb: 1.4 }}>
              On this page
            </Typography>
            <Stack spacing={1}>
              {sections.map((s, i) => (
                <Typography
                  key={s.id}
                  component="a"
                  href={`#${s.id}`}
                  sx={{
                    fontSize: 12.5, color: 'text.secondary', textDecoration: 'none',
                    display: 'flex', gap: 1.2, alignItems: 'baseline',
                    '&:hover': { color: 'gold' },
                  }}
                >
                  <Box component="span" sx={{ color: 'gold', fontSize: 10 }}>{String(i + 1).padStart(2, '0')}</Box>
                  {s.title}
                </Typography>
              ))}
            </Stack>
          </Box>

          <Box sx={{ maxWidth: 820 }}>
            {sections.map((s, i) => (
              <FadeIn key={s.id} delay={Math.min(i * 0.03, 0.24)}>
                <Box id={s.id} sx={{ mb: 5, scrollMarginTop: 110 }}>
                  <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: { xs: 26, md: 31 }, mb: 1.4 }}>
                    <Box component="span" sx={{ color: 'gold', fontSize: 14, mr: 1.4, verticalAlign: 'middle' }}>{String(i + 1).padStart(2, '0')}</Box>
                    {s.title}
                  </Typography>
                  {s.paragraphs?.map((p, idx) => (
                    <Typography key={idx} sx={{ fontSize: 14, lineHeight: 1.95, color: 'text.secondary', mb: 1.6 }}>{p}</Typography>
                  ))}
                  {s.bullets?.length > 0 && (
                    <Box component="ul" sx={{ pl: 2.6, m: 0, '& li': { fontSize: 14, color: 'text.secondary', lineHeight: 1.9, mb: 0.6 } }}>
                      {s.bullets.map((b, idx) => <li key={idx}>{b}</li>)}
                    </Box>
                  )}
                </Box>
              </FadeIn>
            ))}

            <Box sx={{ mt: 2, p: 2.8, borderRadius: '12px', border: '1px solid rgba(200,162,74,0.16)', bgcolor: 'rgba(200,162,74,0.04)' }}>
              <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 24, mb: 0.8 }}>Questions?</Typography>
              <Typography sx={{ fontSize: 13.5, color: 'text.secondary', lineHeight: 1.8 }}>
                Write to <Box component={Link} to="/contact" sx={{ color: 'gold' }}>our concierge team</Box> and a person — not a bot — will answer.
              </Typography>
            </Box>
          </Box>
        </Box>
      </Section>
    </>
  );
}
