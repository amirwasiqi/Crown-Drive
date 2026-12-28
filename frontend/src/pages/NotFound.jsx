import { Box, Button, Stack, Typography } from '@mui/material';
import { Link } from 'react-router-dom';
import { Section } from '../components/ui/Section';
import { useDocumentTitle } from '../components/ui/Common';
import { FadeIn, Aurora, SplitText } from '../components/reactbits';

export default function NotFound() {
  useDocumentTitle('Page not found');

  return (
    <Section sx={{ position: 'relative', overflow: 'hidden', minHeight: '74vh', display: 'flex', alignItems: 'center' }}>
      <Aurora />
      <Box sx={{ position: 'relative', zIndex: 1, width: '100%', textAlign: 'center', py: { xs: 6, md: 10 } }}>
        <FadeIn>
          <Typography
            sx={{
              fontFamily: '"Cormorant Garamond", Georgia, serif',
              fontSize: { xs: 120, md: 200 },
              lineHeight: 0.85,
              fontWeight: 700,
              color: 'transparent',
              WebkitTextStroke: '1px rgba(200,162,74,0.5)',
              userSelect: 'none',
            }}
          >
            404
          </Typography>
        </FadeIn>
        <Typography variant="h1" sx={{ fontSize: { xs: 36, md: 52 }, mt: 2 }}>
          <SplitText text="This road leads" /> <Box component="span" className="gold-text"><SplitText text="nowhere" delay={0.15} /></Box>
        </Typography>
        <Typography sx={{ color: 'text.secondary', maxWidth: 520, mx: 'auto', mt: 2.2, fontSize: 14.5, lineHeight: 1.9 }}>
          The page you were looking for has moved, sold out or never existed. Let us get you back to something beautiful.
        </Typography>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} justifyContent="center" sx={{ mt: 4 }}>
          <Button component={Link} to="/" variant="contained" size="large">Return home</Button>
          <Button component={Link} to="/rentals" variant="outlined" size="large">Browse rentals</Button>
          <Button component={Link} to="/contact" variant="text" size="large">Contact concierge</Button>
        </Stack>
      </Box>
    </Section>
  );
}
