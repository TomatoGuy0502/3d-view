import { ref, watch } from "vue";
import { t } from "../i18n";
import { useDrawing } from "./useDrawing";
import { follow, here, play, puzzle, say } from "./useGame";

/**
 * What two players send each other: the puzzle to open with the whole sheet on it, or what one
 * of them drew and erased since, on the puzzle `on`.
 */
export type CoopMessage =
  | { goto: string; set: string[] }
  | { on: string; add: string[]; del: string[] };

/** a connection to the partner; useCoop never sees how it is made */
export interface Link {
  send(m: CoopMessage): void;
  onMessage(go: (m: unknown) => void): void;
  onClose(go: () => void): void;
}

/** "waiting" for a partner to open the invite; "on" while two draw on one sheet */
export const coop = ref<"off" | "waiting" | "on">("off");

const sheet = useDrawing();
let link: Link | null = null;
/** closes the connection, and the room if it is still waiting */
let stop: (() => void) | null = null;
/** the guest says hello once the host's puzzle is on screen, after that puzzle's own intro */
let greet = false;
/** the puzzle both have open; "" until the first one is agreed */
let at = "";
/** the sheet as the partner last knew it: what is new since then gets sent */
let shadow = new Set<string>();
/** a puzzle the partner opened, and its sheet, waiting for this side to load it */
let pending: { goto: string; set: string[] } | null = null;

const strings = (v: unknown): v is string[] =>
  Array.isArray(v) && v.every((s) => typeof s === "string");

// one watcher for both, so a new puzzle and the sheet it loads are seen together, once
watch(() => [puzzle.value, ...sheet.mine.value], sync);

function sync() {
  if (!link) return;
  if (play.value !== "draw") return end(() => t("coop.drawOnly"));
  const now = here();
  if (now !== at) {
    at = now;
    if (pending?.goto === now) {
      // the partner's puzzle has loaded: their sheet replaces the one kept here
      const { set } = pending;
      pending = null;
      if (greet) say(() => t("coop.joined"), "good");
      greet = false;
      shadow = new Set(set);
      sheet.replace(set);
      return;
    }
    // this side opened another puzzle: the partner follows, with this sheet
    shadow = new Set(sheet.mine.value);
    return link.send({ goto: now, set: [...shadow] });
  }
  const add = [...sheet.mine.value].filter((k) => !shadow.has(k));
  const del = [...shadow].filter((k) => !sheet.mine.value.has(k));
  if (!add.length && !del.length) return;
  shadow = new Set(sheet.mine.value);
  link.send({ on: at, add, del });
}

/** a message from the partner, checked first: it comes over the network */
function receive(m: unknown) {
  if (typeof m !== "object" || !m) return;
  const g = m as Record<string, unknown>;
  if (typeof g.goto === "string" && strings(g.set)) {
    pending = { goto: g.goto, set: g.set };
    at = ""; // even the puzzle already open is loaded again, so sync takes the sheet
    follow(g.goto); // sync takes the sheet once the puzzle has loaded
  } else if (g.on === at && strings(g.add) && strings(g.del)) {
    // shortcut: a stroke sent while the other side was changing puzzle is dropped, fine for two players who talk
    const next = new Set([...sheet.mine.value, ...g.add]);
    for (const k of g.del) next.delete(k);
    shadow = new Set(next);
    sheet.replace([...next]);
  }
}

function end(text: () => string) {
  link = null;
  pending = null;
  coop.value = "off";
  stop?.();
  stop = null;
  say(text, "bad");
}

/** two players are connected: the host sends its puzzle and sheet, the guest follows */
export function connect(l: Link, hosting: boolean) {
  link = l;
  at = "";
  pending = null;
  coop.value = "on";
  greet = !hosting;
  l.onMessage(receive);
  l.onClose(() => link === l && end(() => t("coop.left")));
  if (!hosting) return;
  sync();
  say(() => t("coop.joined"), "good");
}
export const leave = () => coop.value !== "off" && end(() => t("coop.ended"));

/** left while PeerJS loaded (a call, so TypeScript does not narrow across the await) */
const left = () => coop.value === "off";
// shortcut: PeerJS's free public signalling server, no uptime promise; host our own PeerServer if it fails players
async function peer(id?: string) {
  const { Peer } = await import("peerjs");
  return id ? new Peer(id) : new Peer();
}
// shortcut: a partner who loses the network may not fire "close" until WebRTC times out, fine for a casual game
const linkOf = (c: import("peerjs").DataConnection): Link => ({
  send: (m) => void c.send(m),
  onMessage: (go) => void c.on("data", go),
  onClose: (go) => void c.on("close", go),
});

/** opens a room; `invite` gets the link that brings a partner into it, at once, while the click still counts for sharing */
export async function host(invite: (url: string) => void) {
  coop.value = "waiting";
  const id = crypto.randomUUID();
  invite(`${location.origin}${location.pathname}?room=${id}${location.hash}`);
  const p = await peer(id);
  if (left()) return p.destroy();
  stop = () => p.destroy();
  p.on("error", () => coop.value !== "on" && end(() => t("coop.failed")));
  p.on("connection", (c) => {
    // two players only: a third who opens the link is turned away
    if (link) return c.close();
    c.on("open", () => connect(linkOf(c), true));
  });
}

/** joins the room `id`; `joined` runs once connected */
export async function join(id: string, joined: () => void) {
  coop.value = "waiting";
  say(() => t("coop.joining"));
  const p = await peer();
  if (left()) return p.destroy();
  stop = () => p.destroy();
  p.on("error", () => coop.value !== "on" && end(() => t("coop.failed")));
  p.on("open", () => {
    const c = p.connect(id, { reliable: true });
    c.on("open", () => {
      connect(linkOf(c), false);
      joined();
    });
  });
}
