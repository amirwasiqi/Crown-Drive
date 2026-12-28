import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/**
 * GSAP reveal used across marketing sections.
 * Falls back to visible content when reduced motion is requested.
 */
export function useReveal(options = {}) {
  const ref = useRef(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    const targets = node.querySelectorAll('[data-reveal]');
    const items = targets.length ? targets : [node];
    const ctx = gsap.context(() => {
      gsap.fromTo(
        items,
        { y: options.y ?? 46, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: options.duration ?? 0.95,
          ease: 'power3.out',
          stagger: options.stagger ?? 0.1,
          delay: options.delay ?? 0,
          scrollTrigger: { trigger: node, start: options.start ?? 'top 86%', once: true },
        },
      );
    }, node);

    return () => ctx.revert();
  }, [options.y, options.duration, options.stagger, options.delay, options.start]);

  return ref;
}

export default useReveal;
