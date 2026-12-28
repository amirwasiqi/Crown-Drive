import { Box, Typography } from '@mui/material';
import { FadeIn } from '../reactbits';

export function Section({ id, children, sx, className = '', container = true, ...rest }) {
  return (
    <Box component="section" id={id} className={`section-pad ${className}`} sx={{ position: 'relative', ...sx }} {...rest}>
      {container ? <Box className="container-lux">{children}</Box> : children}
    </Box>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  text,
  align = 'left',
  action = null,
  max = 680,
  sx,
}) {
  const center = align === 'center';
  return (
    <FadeIn>
      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', md: center ? 'column' : 'row' },
          alignItems: { xs: center ? 'center' : 'flex-start', md: center ? 'center' : 'flex-end' },
          justifyContent: 'space-between',
          gap: 3,
          mb: { xs: 5, md: 7 },
          textAlign: center ? 'center' : 'start',
          ...sx,
        }}
      >
        <Box sx={{ minWidth: 0, maxWidth: max }}>
          {eyebrow && <Typography className="eyebrow" sx={{ mb: 1.6 }}>{eyebrow}</Typography>}
          <Typography variant="h2" sx={{ fontSize: { xs: 34, sm: 42, md: 54 }, lineHeight: 1.05 }}>
            {title}
          </Typography>
          {text && (
            <Typography sx={{ mt: 2, color: 'text.secondary', fontSize: { xs: 15, md: 16 }, lineHeight: 1.8, maxWidth: 620, mx: center ? 'auto' : 0 }}>
              {text}
            </Typography>
          )}
        </Box>
        {action}
      </Box>
    </FadeIn>
  );
}

export default Section;
