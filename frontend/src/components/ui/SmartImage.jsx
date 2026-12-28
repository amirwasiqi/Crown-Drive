import { useEffect, useState } from 'react';
import { Box } from '@mui/material';
import { gradientFor, imageFor } from '../../lib/format';

/**
 * Image with a premium gradient fallback. Remote images from the seeded
 * catalogue can fail (offline / hotlink protection) so the card never breaks.
 */
export default function SmartImage({
  src,
  alt = '',
  ratio = '16/10',
  seed = 0,
  sx,
  imgSx,
  ...rest
}) {
  const resolved = src || null;
  const [failed, setFailed] = useState(false);

  useEffect(() => { setFailed(false); }, [resolved]);

  return (
    <Box
      sx={{
        position: 'relative',
        width: '100%',
        aspectRatio: ratio,
        overflow: 'hidden',
        background: gradientFor(seed),
        ...sx,
      }}
      {...rest}
    >
      {!failed && resolved ? (
        <Box
          component="img"
          src={resolved}
          alt={alt}
          loading="lazy"
          onError={() => setFailed(true)}
          sx={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            transition: 'transform .9s cubic-bezier(.2,.7,.2,1)',
            ...imgSx,
          }}
        />
      ) : (
        <Box
          sx={{
            width: '100%',
            height: '100%',
            display: 'grid',
            placeItems: 'center',
            background: gradientFor(seed),
            color: 'rgba(200,162,74,0.55)',
          }}
        >
          <svg viewBox="0 0 120 60" width="46%" aria-hidden>
            <path d="M12 44c0-4 2-6 6-7l9-13c2-3 5-5 9-5h30c4 0 7 2 9 5l9 13c4 1 6 3 6 7v5h-8a8 8 0 0 1-16 0H44a8 8 0 0 1-16 0h-8z" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" />
            <circle cx="36" cy="49" r="5" fill="none" stroke="currentColor" strokeWidth="2.4" />
            <circle cx="94" cy="49" r="5" fill="none" stroke="currentColor" strokeWidth="2.4" />
            <path d="M30 24h60" stroke="currentColor" strokeWidth="2" opacity="0.6" />
          </svg>
        </Box>
      )}
      <Box
        aria-hidden
        sx={{
          position: 'absolute',
          inset: 0,
          background: 'linear-gradient(180deg, transparent 45%, rgba(7,7,7,0.55) 100%)',
          pointerEvents: 'none',
        }}
      />
    </Box>
  );
}

export function smartSrc(entity) {
  return imageFor(entity);
}
