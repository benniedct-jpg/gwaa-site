'use client';
import { useEffect, useRef } from 'react';

interface Props {
  src: string;
  poster?: string;
  style?: React.CSSProperties;
}

export default function LazyVideo({ src, poster, style }: Props) {
  const ref = useRef<HTMLVideoElement>(null);
  const srcSet = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    srcSet.current = false;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!el) return;
        if (entry.isIntersecting) {
          if (!srcSet.current) {
            el.src = src;
            srcSet.current = true;
          }
          el.play().catch(() => {});
        } else {
          el.pause();
        }
      },
      { rootMargin: '0px 150px 0px 150px', threshold: 0 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [src]);

  return (
    <video
      ref={ref}
      poster={poster}
      muted
      loop
      playsInline
      preload="none"
      style={style}
    />
  );
}
