import { useState } from "react";
import Cut from "./Cut.jsx";
import Scene from "./Scene.jsx";
import { lookOf, posterLook, vars } from "./look.js";

// Uses OMDb's poster. When there is none, or its link is dead, the app cuts one out of paper.
export default function Poster({ movie, large = false, small = false }) {
  const url = /^https?:/.test(movie.Poster || "") ? movie.Poster.replace(/^http:/, "https:") : null;
  const big = large && url ? url.replace(/_SX\d+/, "_SX700") : url;
  const [failed, setFailed] = useState([]);
  const src = [big, url].find((u) => u && !failed.includes(u));
  if (src) return <span className="poster"><img key={src} src={src} alt="" loading={large ? "eager" : "lazy"} decoding="async" onError={() => setFailed([...failed, src])} /></span>;
  const look = posterLook(lookOf(movie));
  return (
    <span className="poster paper" style={vars(look)} aria-hidden="true">
      <Scene look={look} horizon={0.6} />
      <span className="paper-title"><Cut as="span" text={movie.Title} max={small ? 40 : 120} min={small ? 7 : 12} /></span>
    </span>
  );
}
