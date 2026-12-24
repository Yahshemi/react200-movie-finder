import { useLayoutEffect, useRef, useState } from "react";
import { hash, seeded } from "./look.js";

// A title set in cut-out letters, sized to fill the box it's given
export default function Cut({ text, as: Tag = "h2", max = 230, min = 34, ...rest }) {
  const ref = useRef(null), [size, setSize] = useState(null);
  useLayoutEffect(() => {
    const el = ref.current, box = el.parentElement;
    const fit = () => {
      let lo = min, hi = max;
      const wide = box.clientWidth, tall = box.clientHeight;
      if (!wide || !tall) return;
      while (hi - lo > 1) {
        const mid = (lo + hi) / 2;
        el.style.fontSize = mid + "px";
        if (el.scrollWidth <= wide + 1 && el.offsetHeight <= tall) lo = mid; else hi = mid;
      }
      el.style.fontSize = Math.floor(lo) + "px";
      setSize(Math.floor(lo));
    };
    fit();
    let on = true;
    document.fonts?.ready.then(() => on && fit());
    const ro = new ResizeObserver(fit);
    ro.observe(box);
    return () => { on = false; ro.disconnect(); };
  }, [text, max, min]);
  const r = seeded(hash(text));
  let n = 0;
  return (
    <Tag ref={ref} className="cut" aria-label={text} style={size ? { fontSize: size } : undefined} {...rest}>
      {text.split(/\s+/).map((word, i) => (
        <span className="word" key={i} aria-hidden="true">
          {[...word].map((ch, k) => <span key={k} style={{ "--r": `${(r() - 0.5) * 7}deg`, "--y": `${(r() - 0.5) * 0.09}em`, "--i": n++ }}>{ch}</span>)}
        </span>
      ))}
    </Tag>
  );
}
