import { ref, watchEffect } from "vue";

const KEY = "iso-theme";
const stored = () => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
};

/** Starts from the saved choice, else the system setting. The palette is all light-dark(), so
    switching theme is just pinning the root's color-scheme: through a rule in style.css, because
    the build rewrites light-dark() into variables it only sets where CSS declares color-scheme. */
export const dark = ref(
  stored() ? stored() === "dark" : matchMedia("(prefers-color-scheme: dark)").matches,
);
watchEffect(() => (document.documentElement.dataset.theme = dark.value ? "dark" : "light"));

export function toggleTheme() {
  dark.value = !dark.value;
  try {
    localStorage.setItem(KEY, dark.value ? "dark" : "light");
  } catch {
    // storage blocked: the choice lasts until reload
  }
}
