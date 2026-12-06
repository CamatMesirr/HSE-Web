// ============================================================================
// InView — Motion Primitives
// Sumber persis:
//   Docs:    https://motion-primitives.com/docs/in-view
//   Registry: https://motion-primitives.com/c/in-view.json
// Lisensi: MIT, Copyright (c) 2024 ibelick
// Dependensi npm: motion (satu-satunya; registry: "dependencies": ["motion"])
// Adaptasi HSE:
//   - 'use client' dihapus (bukan Next.js).
//   - Badan return sumber ini direkonstruksi dari registry JSON yang tag
//     JSX-nya ter-strip oleh fetch teks; pola `onViewportEnter` diganti
//     penanganan `once` berbasis useEffect (setIsViewed saat isInView
//     pertama kali true) — API yang sama, tanpa bergantung pada prop
//     onViewportEnter yang belum terverifikasi di motion 12.
//   - `motion[as] as typeof as` ditulis sebagai `motion.div` agar tipenya jelas.
// Dipakai untuk (HSE): reveal seksi/kartu saat di-scroll ke viewport —
//   pasangan AnimatedGroup untuk konten di bawah lipatan. Props: variants
//   (default hidden {opacity:0} -> visible {opacity:1}), transition, viewOptions
//   (UseInViewOptions dari motion, mis. { margin: "-80px" }), once (main sekali).
// ============================================================================

import { ReactNode, useEffect, useRef, useState } from 'react';
import {
  motion,
  useInView,
  Variant,
  Transition,
  UseInViewOptions,
} from 'motion/react';

export type InViewProps = {
  children: ReactNode;
  variants?: {
    hidden: Variant;
    visible: Variant;
  };
  transition?: Transition;
  viewOptions?: UseInViewOptions;
  as?: React.ElementType;
  once?: boolean;
};

const defaultVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
};

export function InView({
  children,
  variants = defaultVariants,
  transition,
  viewOptions,
  as = 'div',
  once,
}: InViewProps) {
  const ref = useRef(null);
  const isInView = useInView(ref, viewOptions);

  const [isViewed, setIsViewed] = useState(false);

  useEffect(() => {
    if (once && isInView) setIsViewed(true);
  }, [once, isInView]);

  const MotionComponent = motion[as as keyof typeof motion] as typeof motion.div;

  return (
    <MotionComponent
      ref={ref}
      initial="hidden"
      animate={isInView || isViewed ? 'visible' : 'hidden'}
      variants={variants}
      transition={transition}
    >
      {children}
    </MotionComponent>
  );
}
