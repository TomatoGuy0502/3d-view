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
  | { on: string; add: string[]; del: string[] }
  /** left on purpose: without it, a closed connection is a partner who may come back */
  | { bye: true };

/** a connection to the partner; useCoop never sees how it is made */
export interface Link {
  send(m: CoopMessage): void;
  onMessage(go: (m: unknown) => void): void;
  onClose(go: () => void): void;
}

/** "waiting" for a partner to open the invite or to come back; "on" while two draw on one sheet */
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
  if (g.bye === true) end(() => t("coop.left"));
  else if (typeof g.goto === "string" && strings(g.set)) {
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
  // a moment first, so a goodbye still on its way gets out
  const s = stop;
  stop = null;
  if (s) setTimeout(s, 500);
  if (s) room(null); // only the browser's peer sets stop: tests have no address bar
  say(text, "bad");
}

/**
 * Two players are connected, for the first time or again: the host sends its puzzle and sheet,
 * the guest follows. shortcut: what the guest drew while cut off is lost to the host's sheet, fine for short drops.
 */
export function connect(l: Link, hosting: boolean) {
  link = l;
  at = "";
  pending = null;
  coop.value = "on";
  greet = !hosting;
  l.onMessage(receive);
  // a phone puts a page in the background and its connection drops: wait for the partner to come back
  l.onClose(() => {
    if (link !== l) return;
    link = null;
    pending = null;
    coop.value = "waiting";
    say(() => t("coop.lost"), "bad");
  });
  if (!hosting) return;
  sync();
  say(() => t("coop.joined"), "good");
}
export function leave() {
  if (coop.value === "off") return;
  link?.send({ bye: true });
  end(() => t("coop.ended"));
}

/** left while PeerJS loaded (a call, so TypeScript does not narrow across the await) */
const left = () => coop.value === "off";
/** errors that no retry mends; any other is the network, and the peer tries again */
const FATAL = new Set(["browser-incompatible", "invalid-id", "ssl-unavailable"]);
const visible = () => document.visibilityState === "visible";
/** the room in the address, for both players, so a reload goes back in; null takes it out */
const room = (id: string | null) =>
  history.replaceState(null, "", (id ? `?room=${id}` : location.pathname) + location.hash);

// shortcut: PeerJS's free public signalling server, no uptime promise; host our own PeerServer if it fails players
async function peer(id?: string) {
  const { Peer } = await import("peerjs");
  const p = id ? new Peer(id) : new Peer();
  // a phone drops the signalling server while the page is in the background: back on it once in front
  const back = () => {
    if (visible() && p.disconnected && !p.destroyed) p.reconnect();
  };
  p.on("disconnected", () => setTimeout(back, 1000));
  document.addEventListener("visibilitychange", back);
  p.on("error", (e) => {
    if (left()) return;
    if (FATAL.has(e.type)) return end(() => t("coop.failed"));
    // the room is held by the other player, who reloaded or stayed while this one was away: join them
    if (e.type === "unavailable-id" && id && coop.value !== "on") {
      stop?.();
      void join(id);
    }
  });
  stop = () => {
    document.removeEventListener("visibilitychange", back);
    p.destroy();
  };
  return p;
}
function linkOf(c: import("peerjs").DataConnection): Link {
  // shortcut: a connection that died in the background is only noticed once the page is in front again
  const check = () => visible() && !c.open && c.close();
  document.addEventListener("visibilitychange", check);
  c.on("close", () => document.removeEventListener("visibilitychange", check));
  return {
    send: (m) => void c.send(m),
    onMessage: (go) => void c.on("data", go),
    onClose: (go) => void c.on("close", go),
  };
}

/** opens a room; `invite` gets the link that brings a partner into it, at once, while the click still counts for sharing */
export function host(invite: (url: string) => void) {
  const id = crypto.randomUUID();
  invite(`${location.origin}${location.pathname}?room=${id}${location.hash}`);
  return enter(id);
}

/**
 * Goes into room `id`: holds it if it is free (a new room, or the other player is gone), else
 * joins whoever holds it. Whichever player reloads comes back in this way.
 */
export async function enter(id: string) {
  coop.value = "waiting";
  room(id);
  const p = await peer(id);
  if (left()) return stop?.();
  let current: import("peerjs").DataConnection | null = null;
  p.on("connection", (c) => {
    c.on("open", () => {
      // the newest connection wins: a partner coming back may find the old one not yet closed
      // shortcut: so anyone else with the invite link can take the seat, fine while links go to friends
      const old = current;
      current = c;
      connect(linkOf(c), true);
      old?.close();
    });
  });
}

/** joins the room `id`, and keeps knocking while the host is away */
async function join(id: string) {
  coop.value = "waiting";
  say(() => t("coop.joining"));
  const p = await peer();
  if (left()) return stop?.();
  /** gives up after two minutes of knocking in front, with no answer */
  let until = Date.now() + 120_000;
  let knock: import("peerjs").DataConnection | null = null;
  const dial = () => {
    if (coop.value === "on" || !visible()) until = Date.now() + 120_000;
    if (coop.value !== "waiting" || !visible() || p.disconnected || !p.open) return;
    if (Date.now() > until) return end(() => t("coop.failed"));
    // one knock at a time: a late one would take the host's seat from the one that got in
    if (knock && !knock.open) knock.close();
    // the host may be in the background, off the server: "peer-unavailable" then, and the next knock tries again
    const c = (knock = p.connect(id, { reliable: true }));
    c.on("open", () => connect(linkOf(c), false));
  };
  p.on("open", dial);
  const knocking = setInterval(dial, 8000);
  const close = stop;
  stop = () => {
    clearInterval(knocking);
    close?.();
  };
}
