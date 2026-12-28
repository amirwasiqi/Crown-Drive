import { Box, Breadcrumbs, Link as MuiLink, Stack, Typography } from '@mui/material';
import NavigateNextIcon from '@mui/icons-material/NavigateNext';
import { Link } from 'react-router-dom';
import { FadeIn, SplitText, Aurora } from '../reactbits';
import SmartImage from '../ui/SmartImage';

export default function PageHero({
  eyebrow,
  title,
  accent,
  text,
  image,
  crumbs = [],
  height = { xs: 340, md: 420 },
  align = 'left',
  children,
}) {
  return (
    <Box
      sx={{
        position: 'relative',
        minHeight: height,
        display: 'flex',
        alignItems: 'flex-end',
        overflow: 'hidden',
        borderBottom: '1px solid rgba(200,162,74,0.16)',
        background: '#080808',
      }}
    >
      {image ? (
        <Box sx={{ position: 'absolute', inset: 0 }}>
          <SmartImage src={image} alt="" ratio="auto" sx={{ height: '100%', '& > img': { transform: 'scale(1.02)' } }} />
          <Box sx={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(7,7,7,0.55) 0%, rgba(7,7,7,0.82) 60%, #070707 100%)' }} />
        </Box>
      ) : (
        <Aurora />
      )}

      <Box className="container-lux" sx={{ position: 'relative', zIndex: 1, py: { xs: 6, md: 8 } }}>
        <Breadcrumbs separator={<NavigateNextIcon sx={{ fontSize: 14 }} />} sx={{ mb: 3, '& .MuiBreadcrumbs-separator': { mx: 1 } }}>
          <MuiLink component={Link} to="/" underline="hover" sx={{ fontSize: 11.5, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'text.secondary' }}>Home</MuiLink>
          {crumbs.map((c) => (
            <MuiLink key={c.label} component={Link} to={c.to || '#'} underline="hover" sx={{ fontSize: 11.5, letterSpacing: '0.14em', textTransform: 'uppercase', color: c.to ? 'text.secondary' : 'gold' }}>
              {c.label}
            </MuiLink>
          ))}
        </Breadcrumbs>

        {eyebrow && <Typography className="eyebrow" sx={{ mb: 1.4 }}>{eyebrow}</Typography>}
        <Typography
          variant="h1"
          sx={{ fontSize: 'clamp(2.35rem, 5.4vw, 4.25rem)', lineHeight: 1.06, maxWidth: 900, textAlign: align === 'left' ? 'start' : align }}
        >
          <SplitText text={title} />
          {accent && <> <Box component="span" className="gold-text"><SplitText text={accent} delay={0.2} /></Box></>}
        </Typography>
        {text && (
          <FadeIn delay={0.2}>
            <Typography sx={{ mt: 2.5, color: 'text.secondary', maxWidth: 620, fontSize: { xs: 14.5, md: 16 }, lineHeight: 1.8 }}>
              {text}
            </Typography>
          </FadeIn>
        )}
        {children && <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ mt: 3.5 }}>{children}</Stack>}
      </Box>
    </Box>
  );
}
