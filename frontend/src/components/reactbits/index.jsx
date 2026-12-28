import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useInView } from 'framer-motion';
import { Box } from '@mui/material';

/* ------------------------------------------------------------------ SplitText */
export function SplitText({
  text = '',
  as: Tag = 'span',
  className,
  delay = 0,
  stagger = 0.055,
  y = '0.9em',
  once = true,
  sx,
}) {
  const words = useMemo(() => String(text).split(' '), [text]);
  return (
    <Tag className={className} style={{ display: 'inline-block' }}>
      <motion.span
        initial="hidden"
        whileInView="visible"
        viewport={{ once, amount: 0.4 }}
        transition={{ staggerChildren: stagger, delayChildren: delay }}
        style={{ display: 'inline-block' }}
      >
        {words.map((word, i) => (
          <span key={`${word}-${i}`} style={{ display: 'inline-block', maxWidth: '100%', verticalAlign: 'baseline' }}>
            <motion.span
              variants={{ hidden: { y, opacity: 0, rotate: 2 }, visible: { y: 0, opacity: 1, rotate: 0 } }}
              transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
              style={{ display: 'inline-block', maxWidth: '100%', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}
            >
              {word}
              {i < words.length - 1 ? ' ' : ''}
            </motion.span>
          </span>
        ))}
      </motion.span>
      {sx ? null : null}
    </Tag>
  );
}

/* ------------------------------------------------------------------- BlurText */
export function BlurText({ text = '', delay = 0, className, sx }) {
  return (
    <Box
      component={motion.p}
      className={className}
      sx={sx}
      initial={{ filter: 'blur(12px)', opacity: 0, y: 18 }}
      whileInView={{ filter: 'blur(0px)', opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.3 }}
      transition={{ duration: 1.1, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {text}
    </Box>
  );
}

/* -------------------------------------------------------------------- CountUp */
export function CountUp({ end = 0, duration = 1.8, decimals = 0, prefix = '', suffix = '', className }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.5 });
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!inView) return undefined;
    let raf;
    const start = performance.now();
    const from = 0;
    const tick = (now) => {
      const progress = Math.min(1, (now - start) / (duration * 1000));
      const eased = 1 - (1 - progress) ** 3;
      setValue(from + (Number(end) - from) * eased);
      if (progress < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, end, duration]);

  const formatted = Number(value).toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

  return <span ref={ref} className={className}>{prefix}{formatted}{suffix}</span>;
}

/* --------------------------------------------------------------- SpotlightCard */
export function SpotlightCard({ children, sx, className = '', ...rest }) {
  const ref = useRef(null);

  const onMove = (e) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    el.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  return (
    <Box
      ref={ref}
      onMouseMove={onMove}
      className={`spotlight-card ${className}`}
      sx={{
        position: 'relative',
        overflow: 'hidden',
        '&::before': {
          content: '""',
          position: 'absolute',
          inset: 0,
          background: 'radial-gradient(360px circle at var(--mx, 50%) var(--my, 50%), rgba(200,162,74,0.16), transparent 65%)',
          opacity: 0,
          transition: 'opacity .4s ease',
          pointerEvents: 'none',
          zIndex: 0,
        },
        '&:hover::before': { opacity: 1 },
        '& > *': { position: 'relative', zIndex: 1 },
        ...sx,
      }}
      {...rest}
    >
      {children}
    </Box>
  );
}

/* ------------------------------------------------------------------ TiltedCard */
export function TiltedCard({ children, max = 8, sx, className }) {
  const ref = useRef(null);
  const [style, setStyle] = useState({});

  const move = (e) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setStyle({
      transform: `perspective(900px) rotateX(${(-py * max).toFixed(2)}deg) rotateY(${(px * max).toFixed(2)}deg) scale(1.01)`,
    });
  };

  return (
    <Box
      ref={ref}
      onMouseMove={move}
      onMouseLeave={() => setStyle({ transform: 'perspective(900px) rotateX(0deg) rotateY(0deg) scale(1)' })}
      className={className}
      sx={{
        transition: 'transform .45s cubic-bezier(.2,.7,.2,1)',
        transformStyle: 'preserve-3d',
        willChange: 'transform',
        ...sx,
        ...style,
      }}
    >
      {children}
    </Box>
  );
}

/* --------------------------------------------------------------------- Magnet */
export function Magnet({ children, strength = 0.25, sx }) {
  const ref = useRef(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  return (
    <Box
      ref={ref}
      sx={{ display: 'inline-block', ...sx }}
      onMouseMove={(e) => {
        const el = ref.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        setOffset({
          x: (e.clientX - rect.left - rect.width / 2) * strength,
          y: (e.clientY - rect.top - rect.height / 2) * strength,
        });
      }}
      onMouseLeave={() => setOffset({ x: 0, y: 0 })}
    >
      <Box component="span" sx={{ display: 'inline-block', transition: 'transform .35s ease', transform: `translate(${offset.x}px, ${offset.y}px)` }}>
        {children}
      </Box>
    </Box>
  );
}

/* -------------------------------------------------------------------- Marquee */
export function Marquee({ items = [], speed = 28, sx }) {
  const list = [...items, ...items];
  return (
    <Box sx={{ overflow: 'hidden', width: '100%', maskImage: 'linear-gradient(90deg,transparent,#000 8%,#000 92%,transparent)', ...sx }}>
      <Box
        sx={{
          display: 'flex',
          gap: 6,
          width: 'max-content',
          animation: `autolux-marquee ${speed}s linear infinite`,
          '@keyframes autolux-marquee': { from: { transform: 'translateX(0)' }, to: { transform: 'translateX(-50%)' } },
          '& span': {
            fontFamily: '"Cormorant Garamond", Georgia, serif',
            fontSize: { xs: 26, md: 40 },
            color: 'rgba(243,238,226,0.55)',
            whiteSpace: 'nowrap',
          },
        }}
      >
        {list.map((item, i) => (
          <span key={`${item}-${i}`}>{item}<span style={{ color: '#C8A24A', marginInline: 24 }}>✦</span></span>
        ))}
      </Box>
    </Box>
  );
}

/* ------------------------------------------------------------------ Aurora */
export function Aurora({ sx }) {
  return (
    <Box
      aria-hidden
      sx={{
        position: 'absolute',
        inset: 0,
        overflow: 'hidden',
        pointerEvents: 'none',
        zIndex: 0,
        background: 'radial-gradient(70% 60% at 20% 10%, rgba(200,162,74,0.14), transparent 60%), radial-gradient(50% 50% at 85% 30%, rgba(120,90,40,0.12), transparent 65%)',
        '&::after': {
          content: '""',
          position: 'absolute',
          width: '55%',
          height: '55%',
          left: '10%',
          top: '5%',
          filter: 'blur(80px)',
          background: 'conic-gradient(from 180deg, rgba(200,162,74,0.22), transparent, rgba(230,205,138,0.14), transparent)',
          animation: 'autolux-aurora 18s ease-in-out infinite alternate',
        },
        '@keyframes autolux-aurora': {
          from: { transform: 'translate3d(0,0,0) rotate(0deg)' },
          to: { transform: 'translate3d(18%, 12%, 0) rotate(40deg)' },
        },
        ...sx,
      }}
    />
  );
}

/* ----------------------------------------------------------------- FadeIn */
export function FadeIn({ children, delay = 0, y = 24, sx, ...rest }) {
  return (
    <Box
      component={motion.div}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 'some' }}
      transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}
      sx={sx}
      {...rest}
    >
      {children}
    </Box>
  );
}

export default {
  SplitText, BlurText, CountUp, SpotlightCard, TiltedCard, Magnet, Marquee, Aurora, FadeIn,
};
