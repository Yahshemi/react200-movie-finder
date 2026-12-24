import { useSyncExternalStore } from "react";
import { flushSync } from "react-dom";

// Hash routes, so old links like #/movie/tt0078748 still work:
//   #/              home
//   #/?s=alien&type=movie&view=all
//   #/movie/tt0078748
const read = () => window.location.hash.slice(1) || "/";
let current = read(), moves = 0;
const subs = new Set(), scrolls = new Map();
const set = (to) => { scrolls.set(current, window.scrollY); current = to; subs.forEach((f) => f()); };
try { window.history.scrollRestoration = "manual"; } catch { /* sandboxed */ }
window.addEventListener("popstate", () => { const to = read(); if (to !== current) set(to); });

export const savedScroll = (to) => scrolls.get(to) || 0;
export function go(to, { poster, replace } = {}) {
  if (to === current) return;
  const move = () => {
    try { window.history[replace ? "replaceState" : "pushState"](null, "", "#" + to); } catch { /* sandboxed */ }
    if (!replace) moves++;
    scrolls.delete(to);
    set(to);
  };
  // The clicked poster grows into the one on the detail page
  if (poster && document.startViewTransition && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    poster.style.viewTransitionName = "poster";
    document.startViewTransition(() => flushSync(move));
  } else move();
}
export const back = () => (moves > 0 ? (moves--, window.history.back()) : go("/"));

export function useRoute() {
  const path = useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => current);
  const id = path.match(/^\/movie\/(tt\d+)/)?.[1];
  const q = new URLSearchParams(path.split("?")[1] || "");
  return { path, id, s: q.get("s") || "", type: q.get("type") || "", view: q.get("view") === "all" ? "all" : "" };
}
export const searchPath = (s, type, view) => `/?${new URLSearchParams({ ...(s && { s }), ...(type && { type }), ...(view && { view }) })}`.replace(/\?$/, "");
export const linkTo = (to, opts) => ({
  href: "#" + to,
  onClick: (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault();
    go(to, opts?.(e));
  },
});
