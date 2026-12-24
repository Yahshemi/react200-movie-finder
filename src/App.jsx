import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { details, isDemo, PROBLEMS, search } from "./api.js";
import { back, go, linkTo, savedScroll, searchPath, useRoute } from "./router.js";
import { lookOf, PALETTES, vars } from "./look.js";
import Cut from "./Cut.jsx";
import Poster from "./Poster.jsx";
import Scene from "./Scene.jsx";

// Home opens on a different word each day, so there's something on screen before anyone types
const OPENERS = ["moon", "night", "river", "gold", "summer", "king", "city", "star", "house", "road"];
const opener = isDemo ? "classics" : OPENERS[Math.floor(Date.now() / 864e5) % OPENERS.length];
const TYPES = [["", "Everything"], ["movie", "Movies"], ["series", "Series"]];
const KIND = { movie: "Movie", series: "Series", episode: "Episode", game: "Game" };

const has = (v) => v && v !== "N/A";
const lists = new Map(); // finished result lists and the frame you were on, so Back returns to the same spot
const spots = new Map();
const seen = new Map();
const QUIET = { p: 6, scene: "desert", seed: 11, colors: PALETTES[6] }; // messages
const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function useResults(word, type) {
  const key = `${word.toLowerCase()}|${type}`;
  const [, redraw] = useState(0);
  const [work, setWork] = useState({ key: null, busy: false, error: null });
  const live = useRef(key);
  live.current = key;
  const list = lists.get(key);

  const load = async (page) => {
    setWork({ key, busy: true, error: null });
    try {
      const got = await search(word, type, page);
      const old = page > 1 ? lists.get(key).items : [];
      const ids = new Set(old.map((m) => m.imdbID)); // OMDb sometimes repeats a title
      const items = [...old, ...got.items.filter((m) => !ids.has(m.imdbID) && ids.add(m.imdbID))];
      items.forEach((m, i) => { seen.set(m.imdbID, m); lookOf(m, items[i - 1]); });
      lists.set(key, { ...got, items, page, more: got.items.length > 0 && items.length < got.total && page * 10 < got.total && page < 100 });
      if (live.current === key) setWork({ key, busy: false, error: null });
      else redraw((n) => n + 1);
      return items.length > old.length;
    } catch (e) {
      if (live.current === key) setWork({ key, busy: false, error: e.message });
      return false;
    }
  };
  useEffect(() => { if (!lists.has(key)) load(1); }, [key]); // eslint-disable-line
  const mine = work.key === key;
  return { key, list, busy: mine ? work.busy : !list, error: mine ? work.error : null, more: () => load(list.page + 1), retry: () => load(list ? list.page + 1 : 1) };
}

// ============ PIECES ============
function Bar({ s = "", type = "", view = "", path }) {
  const [text, setText] = useState(s);
  useEffect(() => setText(s), [s]);
  const input = useRef(null);
  const submit = (e) => {
    e.preventDefault();
    const next = text.trim();
    if (!next) return input.current.focus();
    go(searchPath(next, type, view));
    if (window.matchMedia("(pointer: coarse)").matches) input.current.blur(); // put the phone keyboard away
  };
  return (
    <header className="bar">
      <a className="brand" {...linkTo("/")}>Movie Finder</a>
      <form role="search" onSubmit={submit}>
        <input ref={input} id="q" type="search" value={text} onChange={(e) => setText(e.target.value)} maxLength={100}
          placeholder="Name a movie" aria-label="Find a movie or series" autoComplete="off" spellCheck="false" enterKeyHint="search" />
        <button type="submit">Find it</button>
      </form>
      {path !== undefined && (
        <nav aria-label="Results">
          {TYPES.map(([k, label]) => <button type="button" key={k} aria-pressed={type === k} onClick={() => go(searchPath(s, k, view))}>{label}</button>)}
          <button type="button" className="view" onClick={() => go(searchPath(s, type, view ? "" : "all"))}>{view ? "One at a time" : "See all"}</button>
        </nav>
      )}
    </header>
  );
}

// The countdown at the head of a reel
function Leader() {
  const [n, setN] = useState(3);
  useEffect(() => { const t = setInterval(() => setN((v) => (v > 1 ? v - 1 : 3)), 600); return () => clearInterval(t); }, []);
  return <div className="leader" role="status" aria-label="Loading"><div className="dial"><span aria-hidden="true">{n}</span></div></div>;
}

function Notice({ title, text, children }) {
  return (
    <section className="stage" style={vars(QUIET)}>
      <Scene look={QUIET} />
      <div className="card notice" role="alert">
        <div className="title-box"><Cut text={title} max={150} /></div>
        <p>{text}</p>
        <div className="acts">{children}</div>
      </div>
    </section>
  );
}
function Trouble({ code, retry }) {
  const [title, text] = PROBLEMS[code] || PROBLEMS.down;
  return <Notice title={title} text={text}>{retry && code !== "key" && <button type="button" className="chip" onClick={retry}>Try again</button>}</Notice>;
}

// ============ ONE AT A TIME ============
function Frame({ m, dir, leaving }) {
  const look = lookOf(m);
  const open = linkTo(`/movie/${m.imdbID}`, () => ({ poster: document.querySelector(".frame:not([inert]) .standee .poster") }));
  return (
    <div className={"frame" + (dir ? " enter" : "")} data-dir={dir} inert={leaving} style={vars(look)}>
      <Scene look={look} />
      <div className="card">
        <div className="title-box"><Cut text={m.Title} /></div>
        <p className="line">{m.Year}{m.Type !== "movie" && KIND[m.Type] ? ` ${KIND[m.Type]}` : ""}</p>
        <div className="acts"><a className="chip" {...open}>Open this one</a></div>
      </div>
      <a className="standee" {...open} tabIndex={-1} aria-hidden="true"><Poster movie={m} large /></a>
    </div>
  );
}

function Reel({ word, s, res }) {
  useLayoutEffect(() => { window.scrollTo(0, 0); }, []);
  const { key, list, busy, more, error, retry } = res;
  const [at, setAt] = useState(() => Math.min(spots.get(key) || 0, list.items.length - 1));
  const [last, setLast] = useState(null); // the frame being covered
  const strip = useRef(null), swipe = useRef(null), wheel = useRef(0);
  const m = list.items[at];

  const show = (i) => {
    if (i === at || i < 0 || !lists.get(key).items[i]) return;
    setLast(still() ? null : { m, dir: i > at ? 1 : -1, id: Date.now() });
    setAt(i);
    spots.set(key, i);
  };
  const step = async (d) => {
    if (d > 0 && at === list.items.length - 1) { if (list.more && !busy && (await more())) show(at + 1); return; }
    show(at + d);
  };
  useEffect(() => { if (!last) return; const t = setTimeout(() => setLast(null), 950); return () => clearTimeout(t); }, [last]);
  useEffect(() => {
    const k = (e) => {
      if (e.target.closest?.("input") || e.metaKey || e.altKey || e.ctrlKey) return;
      if (e.key === "ArrowRight") { e.preventDefault(); step(1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  });
  useLayoutEffect(() => {
    const el = strip.current, f = el.children[at];
    if (f) el.scrollTo({ left: f.offsetLeft - (el.clientWidth - f.offsetWidth) / 2, behavior: last ? "smooth" : "auto" });
  }, [at]); // eslint-disable-line

  return (
    <section className="reel" aria-label="Results, one at a time">
      <div className="stage" style={vars(lookOf(m))} onPointerDown={(e) => { swipe.current = e.pointerType === "mouse" ? null : [e.clientX, e.clientY]; }}
        onPointerUp={(e) => { const p = swipe.current; swipe.current = null; if (p && Math.abs(e.clientX - p[0]) > 45 && Math.abs(e.clientX - p[0]) > Math.abs(e.clientY - p[1])) step(e.clientX < p[0] ? 1 : -1); }}
        onWheel={(e) => { if (Math.abs(e.deltaX) > 25 && Math.abs(e.deltaX) > Math.abs(e.deltaY) && Date.now() - wheel.current > 800) { wheel.current = Date.now(); step(e.deltaX > 0 ? 1 : -1); } }}>
        {last && <Frame key={last.m.imdbID} m={last.m} leaving />}
        <Frame key={m.imdbID} m={m} dir={last?.dir} />
        <button type="button" className="turn prev" disabled={at === 0} onClick={() => step(-1)} aria-label="Previous title"><svg viewBox="0 0 40 40"><path d="M29 3 7 21l21 17 2-11-9-6 9-7z" /></svg></button>
        <button type="button" className="turn next" disabled={at === list.items.length - 1 && !list.more} onClick={() => step(1)} aria-label="Next title"><svg viewBox="0 0 40 40"><path d="M11 3l22 18-21 17-2-11 9-6-9-7z" /></svg></button>
      </div>
      <div className="film">
        <p role="status">{error ? <button type="button" onClick={retry}>Couldn't load more. Try again</button> : <><b>{at + 1}</b> of {list.total.toLocaleString()} {s ? `for “${s}”` : isDemo ? "classics" : `with “${word}” in the title`}</>}</p>
        <div className="strip" ref={strip}>
          {list.items.map((f, i) => (
            <button type="button" key={f.imdbID} aria-current={i === at} aria-label={`${f.Title}, ${f.Year}`} onClick={() => show(i)}><Poster movie={f} small /></button>
          ))}
          {list.more && <button type="button" className="load" disabled={busy} onClick={more}>{busy ? "Loading" : "More"}</button>}
        </div>
      </div>
    </section>
  );
}

// ============ SEE ALL ============
function Sheet({ word, s, res, path }) {
  const { list, busy, more, error, retry } = res;
  useLayoutEffect(() => { window.scrollTo(0, savedScroll(path)); }, [path]);
  return (
    <section className="sheet">
      <h2>{s ? `${list.total.toLocaleString()} for “${s}”` : isDemo ? "The classics" : `Titles with “${word}”`}</h2>
      <ul>
        {list.items.map((m) => (
          <li key={m.imdbID} style={vars(lookOf(m))}>
            <a {...linkTo(`/movie/${m.imdbID}`, (e) => ({ poster: e.currentTarget.querySelector(".poster") }))}>
              <span className="booth"><Poster movie={m} /></span>
              <b>{m.Title}</b><span>{m.Year}{m.Type !== "movie" && KIND[m.Type] ? ` ${KIND[m.Type]}` : ""}</span>
            </a>
          </li>
        ))}
      </ul>
      {error ? <button type="button" className="chip" onClick={retry}>Couldn't load more. Try again</button>
        : list.more && <button type="button" className="chip" disabled={busy} onClick={more}>{busy ? "Loading" : "Show more"}</button>}
    </section>
  );
}

function Search({ s, type, view, path }) {
  const word = s || opener;
  const res = useResults(word, type), { list, error, retry } = res;
  useEffect(() => { document.title = s ? `${s} | Movie Finder` : "Movie Finder"; }, [s]);
  let body;
  if (list?.items.length) body = view ? <Sheet key={res.key} {...{ word, s, res, path }} /> : <Reel key={res.key} {...{ word, s, res }} />;
  else if (error) body = <Trouble code={error} retry={retry} />;
  else if (!list) body = <Leader />;
  else body = (
    <Notice title={`No “${word}”`} text={list.tooShort ? "That search is too short. Add another word or a few more letters." : "Check the spelling, or try just one word from the title."}>
      {type && <button type="button" className="chip" onClick={() => go(searchPath(s, "", view))}>Search everything</button>}
      <button type="button" className="chip" onClick={() => go("/")}>Start over</button>
    </Notice>
  );
  return <><Bar {...{ s, type, view, path }} /><main>{body}</main></>;
}

// ============ ONE MOVIE ============
const SOURCES = { "Internet Movie Database": "IMDb", "Rotten Tomatoes": "Rotten Tomatoes", Metacritic: "Metacritic" };
const outOf100 = (v) => { const [a, b] = v.replace("%", "").split("/").map(Number); return Math.round(b ? (a / b) * 100 : a) || 0; };

function Detail({ id, path }) {
  const [got, setGot] = useState({ id: null });
  const [tries, setTries] = useState(0);
  const heading = useRef(null);
  useEffect(() => {
    let on = true;
    details(id).then((movie) => on && setGot({ id, movie }), (e) => on && setGot({ id, error: e.message }));
    return () => { on = false; };
  }, [id, tries]);
  useLayoutEffect(() => { window.scrollTo(0, 0); }, [path]);
  const movie = got.movie || null, m = movie || seen.get(id);
  useEffect(() => { if (m) document.title = `${m.Title} | Movie Finder`; }, [m]);
  useEffect(() => { heading.current?.focus({ preventScroll: true }); }, [!!m]); // eslint-disable-line
  const retry = () => { setGot({ id: null }); setTries(tries + 1); };

  if (!m) return <><Bar /><main>{got.error ? <Trouble code={got.error} retry={retry} /> : <Leader />}</main></>;
  const look = lookOf(m);
  const facts = movie ? [movie.Year, has(movie.Rated) && `Rated ${movie.Rated}`, has(movie.Runtime) && movie.Runtime, has(movie.totalSeasons) && `${movie.totalSeasons} season${movie.totalSeasons === "1" ? "" : "s"}`].filter(Boolean) : [m.Year];
  const cast = movie && has(movie.Actors) ? movie.Actors.split(", ") : [];
  const small = movie ? [["Written by", movie.Writer], ["Kind", movie.Genre], ["Made in", movie.Country], ["Awards", movie.Awards]].filter(([, v]) => has(v)) : [];
  return (
    <div className="detail" style={vars(look)}>
      <Bar />
      <main>
        <section className="stage">
          <div className="frame">
            <Scene look={look} />
            <div className="card">
              <div className="title-box" ref={(el) => { heading.current = el?.firstChild; }}><Cut as="h1" text={m.Title} tabIndex={-1} /></div>
              <p className="line">{facts.map((f) => <span key={f}>{f}</span>)}</p>
              <div className="acts"><button type="button" className="chip" onClick={back}>Back to results</button></div>
            </div>
            <span className="standee" style={{ viewTransitionName: "poster" }}><Poster movie={m} large /></span>
          </div>
        </section>
        {got.error && <div className="slab ink wide"><h2>{(PROBLEMS[got.error] || PROBLEMS.down)[0]}</h2><p>{(PROBLEMS[got.error] || PROBLEMS.down)[1]}</p><button type="button" className="chip" onClick={retry}>Try again</button></div>}
        {movie && (
          <div className="credits">
            {has(movie.Plot) && <section className="slab plot"><h2>The story</h2><p>{movie.Plot}</p></section>}
            {has(movie.Director) && <section className="slab director"><h2>Directed by</h2><p className="big">{movie.Director.split(", ").map((d) => <span key={d}>{d}</span>)}</p></section>}
            {cast.length > 0 && <section className="slab cast"><h2>With</h2><ul>{cast.map((c, i) => <li key={c} style={{ "--n": i }}><span>{c}</span></li>)}</ul></section>}
            {movie.Ratings?.length > 0 && (
              <section className="slab scores"><h2>What people thought</h2>
                <dl>{movie.Ratings.map((r) => <div key={r.Source} style={{ "--v": outOf100(r.Value) }}><dd>{r.Value.split("/")[0]}{r.Value.includes("/") && <small>/{r.Value.split("/")[1]}</small>}</dd><dt>{SOURCES[r.Source] || r.Source}</dt></div>)}</dl>
              </section>
            )}
            <section className="slab rest">
              <dl>{small.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
              <a className="chip" href={`https://www.imdb.com/title/${id}/`} target="_blank" rel="noreferrer">Open on IMDb</a>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}

export default function App() {
  const { path, id, s, type, view } = useRoute();
  return (
    <>
      {id ? <Detail key={id} id={id} path={path} /> : <Search {...{ s, type, view, path }} />}
      <footer>{isDemo && "This copy shows sample titles only. "}Movie data from <a href="https://www.omdbapi.com/">OMDb</a>, licensed <a href="https://creativecommons.org/licenses/by-nc/4.0/">CC BY-NC 4.0</a>. Not affiliated with IMDb.</footer>
    </>
  );
}
