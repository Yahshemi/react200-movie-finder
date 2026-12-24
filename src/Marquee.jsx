import { useEffect, useRef, useState } from "react";

// Bulbs run around the frame; every third one is lit, and they chase while something loads
function Bulbs({ busy }) {
  const ref = useRef(null), [n, setN] = useState(90);
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setN(Math.max(12, Math.round((2 * (e.contentRect.width + e.contentRect.height)) / 26 / 3) * 3)));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return (
    <svg ref={ref} className={"bulbs" + (busy ? " busy" : "")} aria-hidden="true">
      <rect pathLength={n} strokeDasharray="0 1" />
      <rect className="lit" pathLength={n} strokeDasharray="0 3" />
    </svg>
  );
}

export const letters = (text, min = 9) => ({ "--fit": `${(228 / Math.max(text.length, min)).toFixed(2)}cqi` });

export default function Marquee({ busy, children, className = "" }) {
  return (
    <div className={"marquee " + className}>
      <Bulbs busy={busy} />
      <div className="board">{children}</div>
    </div>
  );
}
