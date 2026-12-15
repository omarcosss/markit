import { ptBR } from "./pt-BR";

export type Locale = "en-US" | "pt-BR";
type Message = keyof typeof ptBR;
const preference = "markit:locale";

export function detectLocale(saved: string | null, languages: readonly string[]): Locale {
  if (saved === "pt-BR" || saved === "en-US") return saved;
  for (const language of languages) {
    if (/^pt(-|$)/i.test(language)) return "pt-BR";
    if (/^en(-|$)/i.test(language)) return "en-US";
  }
  return "en-US";
}

function initialLocale() {
  let saved = null;
  try {
    saved = localStorage.getItem(preference);
  } catch {
    // Browser storage may be disabled.
  }
  return detectLocale(saved, globalThis.navigator?.languages ?? []);
}

export let locale = initialLocale();
const listeners = new Set<() => void>();

export function subscribeLocale(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function setLocale(next: Locale) {
  locale = next;
  try {
    localStorage.setItem(preference, next);
  } catch {
    // Still apply the choice for the current page.
  }
  listeners.forEach(listener => listener());
}

export function t(key: Message, values?: Record<string, string | number>): string {
  const message = locale === "pt-BR" ? ptBR[key] : key;
  if (!values) return message;
  return message.replace(/\{(\w+)\}/g, (token, name) => String(values[name] ?? token));
}

export function apiMessage(detail: string): string {
  if (Object.hasOwn(ptBR, detail)) return t(detail as Message);
  return locale === "en-US" ? detail : t("Something went wrong");
}

export function bookmarkCount(count: number) {
  return `${count.toLocaleString(locale)} ${count === 1 ? t("bookmark") : t("bookmarks")}`;
}
