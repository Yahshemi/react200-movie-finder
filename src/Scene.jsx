import { useEffect, useMemo, useRef, useState } from "react";
import { seeded } from "./look.js";

// Shapes are cut to fit whatever size they're shown at, with slightly unsteady edges like scissors on paper
function draw({ scene, seed }, w, h, horizon) {
  const r = seeded(seed), u = Math.min(w, h), gh = h * (horizon || (w > h ? 0.5 : 0.56)), out = [];
  const j = u * 0.012;
  const cut = (c, pts, wob = j) => out.push([c, "M" + pts.map(([x, y]) => `${(x + (r() - 0.5) * wob).toFixed(1)} ${(y + (r() - 0.5) * wob).toFixed(1)}`).join("L") + "Z"]);
  const disc = (c, x, y, R, n = 17) => cut(c, Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * 6.283) * R, y + Math.sin((i / n) * 6.283) * R]), R * 0.05);
  const box = (c, x, y, bw, bh, wob) => cut(c, [[x, y], [x + bw, y], [x + bw, y + bh], [x, y + bh]], wob);
  const star = (c, x, y, R) => cut(c, Array.from({ length: 8 }, (_, i) => { const q = i % 2 ? R * 0.3 : R; return [x + Math.cos(i * 0.785) * q, y + Math.sin(i * 0.785) * q]; }), R * 0.2);
  const ridge = (c, top, amp, n) => cut(c, [[-30, h + 30], ...Array.from({ length: n + 1 }, (_, i) => [(i / n) * (w + 60) - 30, top + (r() - 0.5) * amp]), [w + 30, h + 30]]);
  const side = w > h ? 0.36 + r() * 0.2 : 0.3 + r() * 0.4;

  const scenes = {
    moon() {
      disc("pop", w * side, gh - u * 0.24, u * 0.38);
      disc("soft", w * side - u * 0.12, gh - u * 0.36, u * 0.07, 9); disc("soft", w * side + u * 0.1, gh - u * 0.18, u * 0.045, 8);
      for (let i = 0; i < 11; i++) star("pop", w * r(), gh * (0.1 + r() * 0.6), u * (0.012 + r() * 0.022));
      ridge("fig", gh - u * 0.05, u * 0.16, 5);
    },
    city() {
      disc("pop", w * side, gh - u * 0.38, u * 0.17);
      for (let x = -20; x < w; ) { const bw = u * (0.1 + r() * 0.1), bh = u * (0.2 + r() * 0.38); box("soft", x, gh - bh, bw, bh + 60); x += bw * 1.05; }
      for (let x = -u * 0.05; x < w; ) {
        const bw = u * (0.11 + r() * 0.13), bh = u * (0.08 + r() * 0.34);
        box("fig", x, gh - bh, bw, bh + 80);
        if (r() > 0.5) box("fig", x + bw * 0.42, gh - bh - u * 0.07, bw * 0.12, u * 0.09, 2);
        const cols = Math.max(2, Math.round(bw / (u * 0.045))), s = bw / (cols * 2 + 1);
        for (let a = 0; a < cols; a++) for (let b = 0; b * s * 2.6 < bh - s * 3; b++) if (r() > 0.45) box("pop", x + s + a * s * 2, gh - bh + s * 1.4 + b * s * 2.6, s, s * 1.4, 2);
        x += bw + u * (r() * 0.04);
      }
    },
    stairs() {
      const n = 8, sw = u * 0.13, sh = u * 0.075, x0 = w * side - sw * 4;
      cut("soft", [[x0 + n * sw - sw * 0.2, gh - n * sh], [x0 + n * sw + sw * 1.4, gh - n * sh], [x0 + sw * 3, h], [x0 - sw * 4, h]]);
      box("pop", x0 + n * sw - sw * 0.1, gh - n * sh - u * 0.27, sw * 1.35, u * 0.28);
      const pts = [[x0, h]]; for (let i = 0; i < n; i++) pts.push([x0 + i * sw, gh - (i + 1) * sh], [x0 + (i + 1) * sw, gh - (i + 1) * sh]);
      cut("fig", [...pts, [w + 40, gh - n * sh], [w + 40, h]], 3);
    },
    lights() {
      const n = 6; for (let i = 0; i < n; i++) { const bx = (w * (i + 0.5)) / n, t = (r() - 0.5) * w * 0.6, s = u * 0.13; cut(i % 3 === 1 ? "pop" : "soft", [[bx - 6, gh + 20], [bx + 6, gh + 20], [bx + t + s, -20], [bx + t - s, -20]]); }
      for (let i = 0; i < n; i++) { const bx = (w * (i + 0.5)) / n; cut("fig", [[bx - u * 0.05, gh + 30], [bx - u * 0.035, gh - u * 0.04], [bx + u * 0.035, gh - u * 0.04], [bx + u * 0.05, gh + 30]]); }
      for (let i = 0; i < 9; i++) star("pop", w * r(), gh * r() * 0.7, u * 0.02);
    },
    sea() {
      disc("pop", w * side, gh - u * 0.26, u * 0.25);
      const bx = w * (side > 0.45 ? 0.2 : 0.62), by = gh - u * 0.1, b = u * 0.2;
      cut("fig", [[bx - b * 0.55, by], [bx + b * 0.6, by - b * 0.06], [bx + b * 0.36, by + b * 0.3], [bx - b * 0.36, by + b * 0.3]], 3);
      cut("type", [[bx, by - b * 1.25], [bx + b * 0.55, by - b * 0.14], [bx, by - b * 0.1]], 3); cut("type", [[bx - b * 0.08, by - b * 0.95], [bx - b * 0.08, by - b * 0.1], [bx - b * 0.46, by - b * 0.1]], 3);
      const wave = (c, top, a, n) => { const p = [[-40, h]]; for (let i = 0; i <= n; i++) { const x = ((i / n) * (w + 80)) - 40; p.push([x, top + a], [x + (w / n) * 0.6, top - a * 0.6]); } cut(c, [...p, [w + 80, h]], 4); };
      const n = Math.round(w / (u * 0.17)); wave("soft", gh - u * 0.02, u * 0.03, n); wave("fig", gh + u * 0.03, u * 0.035, n);
    },
    forest() {
      disc("pop", w * side, gh - u * 0.34, u * 0.2);
      for (let x = u * 0.02; x < w; x += u * (0.09 + r() * 0.09)) { const t = u * (0.02 + r() * 0.03); cut("soft", [[x, -20], [x + t, -20], [x + t * 1.4, h], [x - t * 0.3, h]]); }
      for (let x = -u * 0.02; x < w; x += u * (0.2 + r() * 0.2)) {
        const t = u * (0.05 + r() * 0.05); cut("fig", [[x, -20], [x + t, -20], [x + t * 1.5, h], [x - t * 0.5, h]]);
        const y = gh * (0.25 + r() * 0.4), d = r() > 0.5 ? 1 : -1; cut("fig", [[x + t * 0.5, y + t], [x + d * u * 0.17, y - u * 0.11], [x + d * u * 0.15, y - u * 0.13], [x + t * 0.5, y]], 3);
        if (r() > 0.35) for (const e of [0, 1]) disc("pop", x + t * (0.28 + e * 0.5), gh * (0.72 + 0.1 * r()), t * 0.13, 7);
      }
    },
    peaks() {
      disc("pop", w * (1 - side), gh * 0.36, u * 0.13);
      const peak = (c, x, ph, pw) => { cut(c, [[x - pw, h], [x - pw, gh + 40], [x, gh - ph], [x + pw, gh + 40], [x + pw, h]]); return () => { const k = 0.3, y = gh - ph, dx = pw * k * (ph / (ph + 40)), dy = (ph + 40) * k; cut("type", [[x, y], [x + dx, y + dy], [x + dx * 0.45, y + dy * 0.72], [x + dx * 0.1, y + dy * 1.12], [x - dx * 0.4, y + dy * 0.75], [x - dx, y + dy]], 3); }; };
      for (let i = 0; i < 5; i++) peak("soft", w * (i / 4), u * (0.2 + r() * 0.2), u * 0.3);
      const n = Math.max(2, Math.round(w / (u * 0.55))); for (let i = 0; i <= n; i++) peak("fig", (w * (i + 0.3 * r())) / n, u * (0.26 + r() * 0.26), u * 0.34)();
    },
    desert() {
      disc("pop", w * side, gh - u * 0.3, u * 0.24);
      for (let i = 0; i < 3; i++) { const x = w * (0.08 + i * 0.36 + r() * 0.1), mw = u * (0.14 + r() * 0.12), mh = u * (0.12 + r() * 0.16); cut("soft", [[x - mw * 1.3, gh + 40], [x - mw, gh - mh], [x + mw, gh - mh * 1.04], [x + mw * 1.4, gh + 40]]); }
      ridge("fig", gh, u * 0.07, 6);
      for (let i = 0; i < 3; i++) { const x = w * (0.14 + 0.3 * i + 0.14 * r()), s = u * (0.1 + r() * 0.1), t = s * 0.2, y = gh + u * 0.03; box("fig", x - t / 2, y - s * 1.7, t, s * 1.9, 3); box("fig", x - t * 2.3, y - s * 0.95, t * 2, t * 0.8, 3); box("fig", x - t * 2.3, y - s * 1.4, t * 0.8, s * 0.55, 3); box("fig", x + t * 0.3, y - s * 0.75, t * 1.9, t * 0.8, 3); box("fig", x + t * 1.5, y - s * 1.2, t * 0.8, s * 0.6, 3); }
    },
  };
  scenes[scene]();
  ridge("ground", gh + u * 0.055, u * 0.045, 5);
  return out;
}

export default function Scene({ look, horizon }) {
  const ref = useRef(null), [size, setSize] = useState(null);
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => { const { width: w, height: h } = e.contentRect; if (w && h) setSize([Math.round(w), Math.round(h)]); });
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  const shapes = useMemo(() => (size ? draw(look, ...size, horizon) : []), [look, size, horizon]);
  return (
    <span ref={ref} className="scene" aria-hidden="true">
      {size && <svg viewBox={`0 0 ${size[0]} ${size[1]}`} width={size[0]} height={size[1]}>{shapes.map(([c, d], i) => <path key={i} className={"c-" + c} d={d} />)}</svg>}
    </span>
  );
}
