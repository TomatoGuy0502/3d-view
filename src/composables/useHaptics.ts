import { ref, watch } from "vue";

const KEY = "iso-haptics";
/** only phones and tablets have something to shake; desktop browsers accept the call and do nothing */
export const canBuzz = "vibrate" in navigator && navigator.maxTouchPoints > 0;
/** the player's choice, on until switched off */
export const haptics = ref(true);
try {
  haptics.value = localStorage.getItem(KEY) !== "off";
} catch {
  // storage blocked: on, until switched off for this visit
}
watch(haptics, (on) => {
  try {
    localStorage.setItem(KEY, on ? "on" : "off");
  } catch {
    // storage blocked: the choice lasts until reload
  }
});

/** a short tick under the finger: a dot reached, a cube put down */
export const buzz = () => void (canBuzz && haptics.value && navigator.vibrate(8));
