import type { TargetAndTransition, Transition } from "framer-motion";

export type InfoInAnimationName = "none" | "fadeIn" | "popIn" | "slideIn";
export type InfoOutAnimationName = "none" | "fadeOut" | "popOut" | "slideOut";
export type InfoUpdateAnimationName = "none" | "fadeIn" | "popIn" | "slideIn";

export const getInfoInAnimation = (name: InfoInAnimationName): TargetAndTransition | false => {
  switch (name) {
    case "fadeIn":
      return { opacity: 0 };
    case "popIn":
      return { opacity: 0, scale: 0.92, y: 8 };
    case "slideIn":
      return { opacity: 0, x: 24 };
    default:
      return false;
  }
};

export const getInfoOutAnimation = (name: InfoOutAnimationName): TargetAndTransition => {
  switch (name) {
    case "popOut":
      return { opacity: 0, scale: 0.94, y: 6 };
    case "slideOut":
      return { opacity: 0, x: 24 };
    case "none":
      return {};
    default:
      return { opacity: 0 };
  }
};

export const getInfoUpdateAnimation = (
  name: InfoUpdateAnimationName
): TargetAndTransition | false => {
  switch (name) {
    case "fadeIn":
      return { opacity: 0 };
    case "popIn":
      return { opacity: 0, scale: 0.96 };
    case "slideIn":
      return { opacity: 0, x: 10 };
    default:
      return false;
  }
};

export const infoAnimationTarget = { opacity: 1, x: 0, y: 0, scale: 1 };
export const infoTransition: Transition = { duration: 0.22, ease: "easeOut" };
