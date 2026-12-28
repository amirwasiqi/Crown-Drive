import { Box, Stack, Typography } from '@mui/material';
import SmartImage from '../ui/SmartImage';
import { FadeIn, SplitText } from '../reactbits';

/**
 * Shared split-screen shell for authentication and onboarding pages.
 */
export default function AuthShell({
  eyebrow,
  title,
  accent,
  text,
  image = 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1400&q=80',
  quote = 'The details are the product.',
  quoteBy = 'Crown Drive workshop',
  children,
  footer,
  wide = false,
}) {
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: wide ? '1fr' : '1fr 1fr' }, minHeight: { xs: 'auto', lg: '74vh' } }}>
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          px: { xs: 2.5, sm: 5, lg: 7 }, minWidth: 0,
          py: { xs: 4, md: 7 },
          maxWidth: wide ? 760 : 680,
          width: '100%',
          mx: 'auto',
        }}
      >
        <FadeIn>
          {eyebrow && <Typography className="eyebrow" sx={{ mb: 1.4 }}>{eyebrow}</Typography>}
          <Typography variant="h1" sx={{ fontSize: { xs: 38, md: 50 }, lineHeight: 1.08 }}>
            <SplitText text={title} />
            {accent && <> <Box component="span" className="gold-text"><SplitText text={accent} delay={0.15} /></Box></>}
          </Typography>
          {text && <Typography sx={{ mt: 2, color: 'text.secondary', fontSize: 14.5, lineHeight: 1.8, maxWidth: 480 }}>{text}</Typography>}
        </FadeIn>

        <Box sx={{ mt: 4 }}>{children}</Box>
        {footer && <Box sx={{ mt: 3.4 }}>{footer}</Box>}
      </Box>

      <Box sx={{ position: 'relative', display: { xs: 'none', lg: wide ? 'none' : 'block' }, overflow: 'hidden', borderLeft: '1px solid rgba(200,162,74,0.16)' }}>
        <SmartImage src={image} alt="" ratio="auto" seed={7} sx={{ position: 'absolute', inset: 0, height: '100%' }} />
        <Box sx={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(7,7,7,0.15) 0%, rgba(7,7,7,0.35) 55%, rgba(7,7,7,0.94) 100%)' }} />
        <Box sx={{ position: 'absolute', inset: 0, background: 'radial-gradient(600px 300px at 80% 10%, rgba(200,162,74,0.18), transparent 60%)' }} />
        <Stack sx={{ position: 'absolute', left: 0, right: 0, bottom: 0, p: { lg: 6, xl: 8 } }} spacing={1.4}>
          <Typography sx={{ fontFamily: '"Cormorant Garamond", Georgia, serif', fontSize: { lg: 34, xl: 40 }, lineHeight: 1.12, maxWidth: 460 }}>
            “{quote}”
          </Typography>
          <Typography sx={{ fontSize: 10.5, letterSpacing: '0.24em', textTransform: 'uppercase', color: 'gold' }}>{quoteBy}</Typography>
        </Stack>
      </Box>
    </Box>
  );
}
