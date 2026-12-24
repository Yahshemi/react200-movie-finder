import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { details, isDemo, PROBLEMS, search } from "./api.js";
import { back, go, linkTo, savedScroll, searchPath, useRoute } from "./router.js";
import Marquee, { letters } from "./Marquee.jsx";
import Poster from "./Poster.jsx";

// Home opens on a different word each day, so there are posters before anyone types
const OPENERS = ["moon", "night", "river", "gold", "summer", "king", "city", "star", "house", "road"];
const opener = isDemo ? "classics" : OPENERS[Math.floor(Date.now() / 864e5) % OPENERS.length];
const TYPES = [["", "Everything"], ["movie", "Movies"], ["series", "Series"]];
const KIND = { movie: "Movie", series: "Series", episode: "Episode", game: "Game" };

const has = (v) => v && v !== "N/A";
const lists = new Map(); // finished result lists, kept so Back returns to the same spot
const seen = new Map(); // titles already on screen, so a detail page can start with the poster

function Trouble({ code, retry }) {
  const [title, text] = PROBLEMS[code] || PROBLEMS.down;
  return (
    <div className="trouble" role="alert">
      <h2>{title}</h2>
      <p>{text}</p>
      {retry && code !== "key" && <button type="button" className="btn" onClick={retry}>Try again</button>}
    </div>
  );
}

// ============ SEARCH ============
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
      items.forEach((m) => seen.set(m.imdbID, m));
      lists.set(key, { ...got, items, page, more: got.items.length > 0 && page * 10 < got.total && page < 100 });
      if (live.current === key) setWork({ key, busy: false, error: null });
      else redraw((n) => n + 1);
    } catch (e) {
      if (live.current === key) setWork({ key, busy: false, error: e.message });
    }
  };
  useEffect(() => { if (!lists.has(key)) load(1); }, [key]); // eslint-disable-line
  const mine = work.key === key;
  return { list, busy: mine ? work.busy : !list, error: mine ? work.error : null, more: () => load(list.page + 1), retry: () => load(list ? list.page + 1 : 1) };
}

function Search({ s, type, path }) {
  const [text, setText] = useState(s);
  useEffect(() => setText(s), [s]);
  const input = useRef(null);
  const word = s || opener;
  const { list, busy, error, more, retry } = useResults(word, type);

  useLayoutEffect(() => { window.scrollTo(0, savedScroll(path)); }, [path]);
  useEffect(() => { document.title = s ? `${s} | Movie Finder` : "Movie Finder"; }, [s]);

  const submit = (e) => {
    e.preventDefault();
    const next = text.trim();
    if (!next) return input.current.focus();
    go(searchPath(next, type));
    if (window.matchMedia("(pointer: coarse)").matches) input.current.blur(); // put the phone keyboard away
  };

  const status =
    error && !list ? "Search stopped"
    : !list ? "Searching"
    : !list.items.length ? "Nothing found"
    : !s ? (isDemo ? "Tonight: the classics" : `Tonight: titles with “${word}”`)
    : list.total === 1 ? "1 title" : `${list.total.toLocaleString()} titles`;

  return (
    <>
      <Marquee busy={busy}>
        <form role="search" onSubmit={submit}>
          <div className="line" style={letters(text)}>
            <input ref={input} id="q" type="search" value={text} onChange={(e) => setText(e.target.value)} maxLength={100}
              placeholder="Find a movie" aria-label="Find a movie or series" autoComplete="off" spellCheck="false" enterKeyHint="search" />
          </div>
          <div className="under">
            <p className="status" role="status">{status}</p>
            <button type="submit">Search</button>
          </div>
        </form>
      </Marquee>

      <div className="types" role="group" aria-label="Show">
        {TYPES.map(([k, label]) => (
          <button type="button" key={k} aria-pressed={type === k} onClick={() => go(searchPath(s, k))}>{label}</button>
        ))}
      </div>

      {list && (
        <ul className="grid-posters">
          {list.items.map((m) => (
            <li key={m.imdbID}>
              <a {...linkTo(`/movie/${m.imdbID}`, (e) => ({ poster: e.currentTarget.querySelector(".poster") }))}>
                <Poster movie={m} />
                <span className="name">{m.Title}</span>
                <span className="when">{m.Year}{m.Type !== "movie" && KIND[m.Type] ? `, ${KIND[m.Type].toLowerCase()}` : ""}</span>
              </a>
            </li>
          ))}
        </ul>
      )}
      {!list && !error && <ul className="grid-posters" aria-hidden="true">{Array.from({ length: 10 }, (_, i) => <li key={i}><span className="poster blank" /></li>)}</ul>}
      {list && !list.items.length && (
        <div className="trouble">
          <h2>Nothing called “{word}”</h2>
          <p>{list.tooShort ? "That search is too short. Add another word or a few more letters." : "Check the spelling, or try just one word from the title."}</p>
          {type && <button type="button" className="btn" onClick={() => go(searchPath(s, ""))}>Search everything instead</button>}
        </div>
      )}
      {error && <Trouble code={error} retry={retry} />}
      {list?.more && !error && (
        <p className="more"><button type="button" className="btn" disabled={busy} onClick={more}>{busy ? "Loading" : "Show more"}</button></p>
      )}
    </>
  );
}

// ============ DETAIL ============
const SOURCES = { "Internet Movie Database": "IMDb", "Rotten Tomatoes": "Rotten Tomatoes", Metacritic: "Metacritic" };
const people = (v) => (v.includes(",") ? "s" : "");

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
  useEffect(() => { heading.current?.focus({ preventScroll: true }); }, [id]);

  const mine = got.id === id, movie = (mine && got.movie) || null, m = movie || seen.get(id);
  useEffect(() => { if (m) document.title = `${m.Title} | Movie Finder`; }, [m]);
  const retry = () => { setGot({ id: null }); setTries(tries + 1); };

  const backLink = <button type="button" className="btn back" onClick={back}>Back to results</button>;
  if (mine && got.error && !m) return <>{backLink}<Trouble code={got.error} retry={retry} /></>;

  const facts = movie && [movie.Year, has(movie.Rated) && `Rated ${movie.Rated}`, has(movie.Runtime) && movie.Runtime, has(movie.totalSeasons) && `${movie.totalSeasons} season${movie.totalSeasons === "1" ? "" : "s"}`].filter(Boolean);
  const credits = movie && [["Director", movie.Director], ["Writer", movie.Writer], ["Cast", movie.Actors], ["Country", movie.Country], ["Awards", movie.Awards]].filter(([, v]) => has(v));
  return (
    <article className="detail">
      <div className="side">
        {backLink}
        <div className="hero-poster" style={{ viewTransitionName: "poster" }}>{m ? <Poster key={id + !!movie} movie={m} large={!!movie} /> : <span className="poster blank" />}</div>
      </div>
      <div className="main">
        <Marquee busy={!movie && !got.error} className="small">
          <h1 ref={heading} tabIndex={-1} style={letters(m?.Title || "Loading", 12)}>{m?.Title || "Loading"}</h1>
          <p className="status">{facts ? facts.map((f) => <span key={f}>{f}</span>) : m?.Year}</p>
        </Marquee>
        {mine && got.error && <Trouble code={got.error} retry={retry} />}
        {movie && (
          <>
            {movie.Ratings?.length > 0 && (
              <dl className="ratings">
                {movie.Ratings.map((r) => {
                  const [score, of] = r.Value.split("/");
                  return <div key={r.Source}><dt>{SOURCES[r.Source] || r.Source}</dt><dd>{score}{of && <small> of {of}</small>}</dd></div>;
                })}
              </dl>
            )}
            {has(movie.Plot) && <p className="plot">{movie.Plot}</p>}
            {has(movie.Genre) && <ul className="genres">{movie.Genre.split(", ").map((g) => <li key={g}>{g}</li>)}</ul>}
            <dl className="credits">
              {credits.map(([k, v]) => <div key={k}><dt>{k}{["Director", "Writer"].includes(k) ? people(v) : ""}</dt><dd>{v}</dd></div>)}
            </dl>
            <a className="btn" href={`https://www.imdb.com/title/${id}/`} target="_blank" rel="noreferrer">Open on IMDb</a>
          </>
        )}
      </div>
    </article>
  );
}

export default function App() {
  const { path, id, s, type } = useRoute();
  return (
    <div className="page">
      <header><a {...linkTo("/")}>Movie Finder</a>{isDemo && <p>Sample titles. Live search needs your OMDb key.</p>}</header>
      <main>{id ? <Detail key={id} id={id} path={path} /> : <Search s={s} type={type} path={path} />}</main>
      <footer>Movie data from <a href="https://www.omdbapi.com/">OMDb</a>, licensed <a href="https://creativecommons.org/licenses/by-nc/4.0/">CC BY-NC 4.0</a>. Not affiliated with IMDb.</footer>
    </div>
  );
}
