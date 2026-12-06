import { useTitle } from "@vueuse/core";
import { watchEffect } from "vue";
import { createI18n } from "vue-i18n";
import en from "./locales/en";
import zhHant from "./locales/zh-Hant";

const KEY = "iso-lang";
/** each language under its own name, the same in every language */
export const LANGUAGES = { en: "English", "zh-Hant": "繁體中文" } as const;
export type Locale = keyof typeof LANGUAGES;

let saved: string | null = null;
try {
  saved = localStorage.getItem(KEY);
} catch {
  // storage blocked: the browser's language, until the page is closed
}
// the player's choice, else the browser's language
const initial: Locale =
  saved === "en" || saved === "zh-Hant"
    ? saved
    : navigator.language.startsWith("zh")
      ? "zh-Hant"
      : "en";
export const i18n = createI18n({
  legacy: false,
  locale: initial,
  fallbackLocale: "en",
  messages: { en, "zh-Hant": zhHant },
});
/** also for code outside components; texts kept for later (messages) are made as functions, so they follow the language */
export const t = i18n.global.t;
export const locale = i18n.global.locale;

useTitle(() => t("title"));
watchEffect(() => (document.documentElement.lang = locale.value));

export function setLocale(l: Locale) {
  locale.value = l;
  try {
    localStorage.setItem(KEY, l);
  } catch {
    // storage blocked: the choice lasts until the page is closed
  }
}
