import { createApp } from "vue";
import "./style.css";
import App from "./App.vue";
import { i18n } from "./i18n";

createApp(App).use(i18n).mount("#app");

// installable and playable offline; not in dev, where a cached page would hide edits
if (import.meta.env.PROD && "serviceWorker" in navigator)
  void navigator.serviceWorker.register("./sw.js");
