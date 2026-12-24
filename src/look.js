// Every movie gets a "look": a palette and a cut-paper scene. The same movie keeps it across the app.
//   act: buttons and credit blocks, when pop is too dark to carry them
//   on: text placed on the sky color
//   sky: the flood color   fig: big shapes   pop: one loud accent   ground: where the title stands   type: title color
export const PALETTES = [
  { sky: "#ff5a36", fig: "#8f1d2c", pop: "#ffd23f", ground: "#1b1230", type: "#fff1dc" },
  { sky: "#ffc52e", fig: "#cb3220", pop: "#fff6e0", ground: "#12324a", type: "#ffd75e" },
  { sky: "#3cbccd", fig: "#0e5266", pop: "#ffe04d", ground: "#c92c1b", type: "#fff1dc" },
  { sky: "#f79cc0", fig: "#a3275f", pop: "#ff4b2b", ground: "#3b1030", type: "#ffd3e2" },
  { sky: "#2447cf", on: "#fff6e6", fig: "#0f1f73", pop: "#ff7a45", ground: "#f5bb0c", type: "#10163f" },
  { sky: "#84cf55", fig: "#1d6b3a", pop: "#fff04d", ground: "#0f3320", type: "#f4ffd9" },
  { sky: "#f4e3c3", fig: "#d13a1f", pop: "#1d1a2b", act: "#ffb52e", ground: "#1d1a2b", type: "#f4e3c3" },
  { sky: "#6f43d6", on: "#fff6e6", fig: "#2f176b", pop: "#ffb02e", ground: "#ff6f4e", type: "#230f4a" },
];
const SCENES = ["moon", "city", "stairs", "lights", "sea", "forest", "peaks", "desert"];
const HINTS = [
  ["sea", /\b(sea|ocean|river|water|ship|boat|shark|jaws|island|beach|wave|lake|fish|pirates?|titanic)\b/i],
  ["desert", /\b(desert|dunes?|west|western|sand|sun|summer|mars|cowboy|gold)\b/i],
  ["moon", /\b(moon|night|midnight|twilight|space|star|stars|dream|dark|alien|vampire)\b/i],
  ["city", /\b(city|street|house|home|window|town|york|paris|london|metropolis|apartment|casablanca|avenue)\b/i],
  ["forest", /\b(forest|woods?|tree|jungle|park|wild|wolf|oz|garden)\b/i],
  ["peaks", /\b(mountain|snow|ice|winter|king|rings?|castle|everest|cold)\b/i],
  ["lights", /\b(show|singin'?|rain|dance|music|cinema|hollywood|theatre|circus|la la)\b/i],
  ["stairs", /\b(vertigo|stairs?|door|prison|escape|tower|hotel)\b/i],
];
export const hash = (s) => [...String(s)].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
export const seeded = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const looks = new Map();
export function lookOf(movie, before) {
  const id = movie.imdbID;
  if (!looks.has(id)) {
    const h = hash(id), last = before && looks.get(before.imdbID);
    let p = h % PALETTES.length;
    if (last && last.p === p) p = (p + 3) % PALETTES.length; // neighbours never share a color
    const hinted = HINTS.find(([, re]) => re.test(movie.Title || ""))?.[0];
    let scene = hinted || SCENES[(h >>> 8) % SCENES.length];
    if (last?.scene === scene) scene = SCENES[(SCENES.indexOf(scene) + 1 + ((h >>> 12) % 6)) % SCENES.length];
    looks.set(id, { p, scene, seed: h, colors: PALETTES[p] });
  }
  return looks.get(id);
}
export const vars = ({ colors: c }) => ({ "--sky": c.sky, "--fig": c.fig, "--pop": c.pop, "--act": c.act || c.pop, "--ground": c.ground, "--type": c.type, "--on": c.on || "#17131f" });
// The drawn stand-in poster uses a different palette and scene, so it stands out from the backdrop
export const posterLook = (look) => {
  const p = (look.p + 3) % PALETTES.length;
  return { p, scene: SCENES[(SCENES.indexOf(look.scene) + 3) % SCENES.length], seed: look.seed + 9, colors: PALETTES[p] };
};
