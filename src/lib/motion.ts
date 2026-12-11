import type { Variants } from "framer-motion";

export const easeLiquid = [0.16, 1, 0.3, 1] as const;

export const springSmooth = {
  type: "spring" as const,
  stiffness: 340,
  damping: 30,
  mass: 0.85,
};

export const springSnappy = {
  type: "spring" as const,
  stiffness: 440,
  damping: 32,
};

export const fadeIn: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { duration: 0.35, ease: easeLiquid },
  },
};

export const slideUp: Variants = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.48, ease: easeLiquid },
  },
};

export const slideDown: Variants = {
  hidden: { opacity: 0, y: -12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.38, ease: easeLiquid },
  },
};

export const scaleIn: Variants = {
  hidden: { opacity: 0, scale: 0.96 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: springSmooth,
  },
};

export const maskHeadingReveal: Variants = {
  hidden: { opacity: 0, y: 20, filter: "blur(8px)" },
  visible: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 0.6, ease: easeLiquid },
  },
};

export const staggerContainer: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.055,
      delayChildren: 0.03,
    },
  },
};

export const floating: Variants = {
  initial: { y: 0 },
  animate: {
    y: [-8, 8, -8],
    transition: {
      duration: 8,
      repeat: Infinity,
      ease: "easeInOut",
    },
  },
};

export const glassReveal: Variants = {
  hidden: { opacity: 0, y: 18, scale: 0.985, filter: "blur(6px)" },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    filter: "blur(0px)",
    transition: { duration: 0.55, ease: easeLiquid },
  },
};

export const modalEnter: Variants = {
  hidden: { opacity: 0, scale: 0.95, y: 10, filter: "blur(8px)" },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 0.28, ease: easeLiquid },
  },
  exit: {
    opacity: 0,
    scale: 0.96,
    y: 6,
    filter: "blur(4px)",
    transition: { duration: 0.18, ease: "easeIn" },
  },
};

export const cardHover = {
  whileHover: {
    y: -2,
    transition: { type: "spring" as const, stiffness: 420, damping: 28 },
  },
  whileTap: { scale: 0.992 },
};
