import { useState } from "react";

const INKS = [["#e4572e", "#fff3cf"], ["#f2c230", "#1d1a17"], ["#7fa99b", "#0c2b2c"], ["#24304f", "#f6b7a0"], ["#f3e6c4", "#c8321f"], ["#8c2f39", "#f6d78b"], ["#1f6f78", "#fbe3a1"], ["#f29ca3", "#3a1530"]];
const hash = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

// Drawn when OMDb has no poster, or its link is dead
function PaperPoster({ title, year }) {
  const h = hash(title), [bg, ink] = INKS[h % INKS.length];
  const lines = title.replace(/[:–-]\s/g, " ").split(/\s+/).reduce((out, w) => {
    const last = out[out.length - 1];
    if (last && (last + " " + w).length <= 9) out[out.length - 1] = last + " " + w; else out.push(w);
    return out;
  }, []).slice(0, 6);
  const size = Math.min(205 / Math.max(...lines.map((l) => l.length), 3), 104 / lines.length);
  const art = [
    <circle key="a" cx="50" cy="104" r="34" />,
    <path key="a" d="M0 150 L100 74 V150Z" />,
    <path key="a" d="M0 118h100v7H0zM0 131h100v7H0zM0 144h100v6H0z" />,
    <path key="a" d="M50 150 0 96V150ZM50 150 100 96V150ZM50 150 38 90H62Z" />,
  ][(h >>> 4) % 4];
  return (
    <span className="paper" style={{ background: bg, color: ink }} aria-hidden="true">
      <svg viewBox="0 0 100 150" fill="currentColor" opacity=".2">{art}</svg>
      <span className="paper-title" style={{ fontSize: `${size}cqi` }}>{lines.map((l, i) => <span key={i}>{l}</span>)}</span>
      <span className="paper-year">{year}</span>
    </span>
  );
}

export default function Poster({ movie, large = false }) {
  const url = /^https?:/.test(movie.Poster || "") ? movie.Poster.replace(/^http:/, "https:") : null;
  const big = large && url ? url.replace(/_SX\d+/, "_SX700") : url;
  const [failed, setFailed] = useState([]);
  const src = [big, url].find((u) => u && !failed.includes(u));
  return (
    <span className="poster">
      {src
        ? <img key={src} src={src} alt="" loading={large ? "eager" : "lazy"} decoding="async" onError={() => setFailed([...failed, src])} />
        : <PaperPoster title={movie.Title} year={movie.Year} />}
    </span>
  );
}
