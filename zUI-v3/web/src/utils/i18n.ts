import { useSyncExternalStore } from "react";
import fr from "../../../locales/fr.json";

type Strings = Record<string, string>;

const fallback: Strings = fr;
let current: { locale: string; strings: Strings } = { locale: "fr", strings: fallback };
const listeners = new Set<() => void>();

export const setLocale = (locale: string, strings: Strings) => {
  current = { locale, strings: { ...fallback, ...strings } };
  listeners.forEach((listener) => listener());
};

export const t = (key: string, vars?: Record<string, string | number>): string => {
  const template = current.strings[key] ?? fallback[key] ?? key;
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    vars[name] !== undefined ? String(vars[name]) : match
  );
};

export const tList = (key: string): string[] => t(key).split("|");

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const useLocale = () => useSyncExternalStore(subscribe, () => current.locale);

window.addEventListener("message", (event: MessageEvent<{ action?: string; data?: { locale: string; strings: Strings } }>) => {
  if (event.data?.action === "zUIv3:webapp:set_locale" && event.data.data) {
    setLocale(event.data.data.locale, event.data.data.strings ?? {});
  }
});
