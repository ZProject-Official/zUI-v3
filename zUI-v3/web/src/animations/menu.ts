import type { TargetAndTransition, Transition } from "framer-motion";

export const menuInAnimations = {
  none: {},
  fadeIn: { opacity: 0 },
  popIn: { opacity: 0, scale: 0.85 },
  slideInLeft: { opacity: 0, x: "-100%" },
  slideInRight: { opacity: 0, x: "100%" },
  slideInTop: { opacity: 0, y: "-100%" },
  slideInBottom: { opacity: 0, y: "100%" },
} satisfies Record<string, TargetAndTransition>;

export const menuOutAnimations = {
  none: {},
  fadeOut: { opacity: 0 },
  popOut: { opacity: 0, scale: 0.85 },
  slideOutLeft: { opacity: 0, x: "-100%" },
  slideOutRight: { opacity: 0, x: "100%" },
  slideOutTop: { opacity: 0, y: "-100%" },
  slideOutBottom: { opacity: 0, y: "100%" },
} satisfies Record<string, TargetAndTransition>;

export const itemsInAnimations = {
  none: {},
  fadeIn: { opacity: 0 },
  popIn: { opacity: 0, scale: 0.92 },
  slideInLeft: { opacity: 0, x: "-100%" },
  slideInRight: { opacity: 0, x: "100%" },
  slideInTop: { opacity: 0, y: "-35%" },
  slideInBottom: { opacity: 0, y: "35%" },
} satisfies Record<string, TargetAndTransition>;

export const textInAnimations = {
  none: {},
  fadeIn: { opacity: 0 },
  popIn: { opacity: 0, scale: 0.85 },
  slideInLeft: { opacity: 0, x: "-20%" },
  slideInRight: { opacity: 0, x: "20%" },
  slideInTop: { opacity: 0, y: "-35%" },
  slideInBottom: { opacity: 0, y: "35%" },
} satisfies Record<string, TargetAndTransition>;

export type MenuInAnimationName = keyof typeof menuInAnimations;
export type MenuOutAnimationName = keyof typeof menuOutAnimations;
export type ItemsInAnimationName = keyof typeof itemsInAnimations;
export type TextInAnimationName = keyof typeof textInAnimations;

export const menuAnimationTarget: TargetAndTransition = {
  opacity: 1,
  scale: 1,
  x: 0,
  y: 0,
};

export const menuTransition: Transition = {
  duration: 0.28,
  ease: "easeInOut",
};

export const itemsTransition: Transition = {
  duration: 0.25,
  ease: "easeInOut",
};

export const textTransition: Transition = {
  duration: 0.2,
  ease: "easeInOut",
};

export const itemsStaggerDelay = 0.045;

const resolveAnimation = <T extends Record<string, TargetAndTransition>>(
  animations: T,
  name: string,
  fallback: keyof T
): TargetAndTransition => animations[name] ?? animations[fallback];

export const getMenuInAnimation = (name: string) =>
  resolveAnimation(menuInAnimations, name, "none");

export const getMenuOutAnimation = (name: string) =>
  resolveAnimation(menuOutAnimations, name, "none");

export const getItemsInAnimation = (name: string) =>
  resolveAnimation(itemsInAnimations, name, "none");

export const getTextInAnimation = (name: string) =>
  resolveAnimation(textInAnimations, name, "none");
