import { useTitle } from "@vueuse/core";
import { createApp, watchEffect } from "vue";
import "./style.css";
import App from "./App.vue";
import { enter } from "./composables/useCoop";
import { startGame } from "./composables/useGame";
import { i18n, locale, t } from "./i18n";

// The game runs against this browser: its storage and its address bar. Tests pass their own.
startGame(
  // read on each call, inside the game's own error handling: blocked storage only forgets
  { getItem: (k) => localStorage.getItem(k), setItem: (k, v) => localStorage.setItem(k, v) },
  {
    read: () => location.hash,
    write: (hash) => history.replaceState(null, "", hash),
    onChange: (go) => addEventListener("hashchange", go),
  },
);
// an invite, or a reload while playing together: back into the room
const room = new URLSearchParams(location.search).get("room");
if (room) void enter(room);
useTitle(() => t("title"));
watchEffect(() => (document.documentElement.lang = locale.value));

createApp(App).use(i18n).mount("#app");

// installable and playable offline; not in dev, where a cached page would hide edits
if (import.meta.env.PROD && "serviceWorker" in navigator)
  void navigator.serviceWorker.register("./sw.js");
