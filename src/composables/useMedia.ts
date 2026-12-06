import { ref } from "vue";

/** a media query as a ref that follows resizes and rotation (never torn down: used app-wide) */
function media(query: string) {
  const mq = matchMedia(query);
  const matches = ref(mq.matches);
  mq.addEventListener("change", () => (matches.value = mq.matches));
  return matches;
}

/** short of space in one direction: a phone, held either way up */
export const compact = media("(max-width: 720px), (max-height: 500px)");
/** phone-sized: panels stack, so the question panel is a short wide strip */
export const narrow = media("(max-width: 720px)");
/** enough room to show the rules without squeezing the diagrams */
export const roomy = media("(min-width: 721px) and (min-height: 700px)");
