// The only place that talks to OMDb. The key stays on the server.
//   /api/omdb?s=alien&type=movie&page=1   search
//   /api/omdb?i=tt0078748                 one title in full
const OMDB = "https://www.omdbapi.com/";
const HOUR = 3600;

const reply = (status, body, cacheSeconds = 0) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
      // Repeat searches are served from Netlify's cache, which saves the daily OMDb allowance
      ...(cacheSeconds && { "Netlify-CDN-Cache-Control": `public, durable, max-age=${cacheSeconds}` }),
      "Netlify-Vary": "query=s|type|page|i",
    },
  });

class OmdbError extends Error {}

async function ask(params, key) {
  const url = new URL(OMDB);
  for (const [k, v] of Object.entries({ ...params, apikey: key })) if (v) url.searchParams.set(k, v);
  const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
  const data = await res.json().catch(() => ({ Error: `HTTP ${res.status}` }));
  if (data.Response === "True") return data;
  const why = data.Error || "";
  if (/limit/i.test(why)) throw new OmdbError("limit");
  if (/api key/i.test(why)) throw new OmdbError("key");
  if (/too many/i.test(why)) return { tooMany: true };
  if (/not found|incorrect imdb|error getting data/i.test(why)) return null;
  throw new OmdbError("down");
}

const brief = ({ imdbID, Title, Year, Type, Poster }) => ({ imdbID, Title, Year, Type, Poster });

export default async function handler(req) {
  const key = process.env.OMDB_API_KEY;
  const q = new URL(req.url).searchParams;
  const id = q.get("i");
  const s = (q.get("s") || "").trim().slice(0, 100);
  const type = ["movie", "series"].includes(q.get("type")) ? q.get("type") : "";
  const page = Math.min(100, Math.max(1, parseInt(q.get("page"), 10) || 1));

  if (id ? !/^tt\d{5,12}$/.test(id) : !s) return reply(400, { error: "bad-request" });
  if (!key) return reply(503, { error: "key" });

  try {
    if (id) {
      const movie = await ask({ i: id, plot: "full" }, key);
      return movie ? reply(200, movie, 24 * HOUR) : reply(404, { error: "not-found" });
    }
    const found = await ask({ s, type, page }, key);
    if (found?.tooMany) {
      // OMDb refuses very short searches like "Up". An exact title still works.
      const exact = page === 1 ? await ask({ t: s, type }, key) : null;
      return exact?.imdbID
        ? reply(200, { items: [brief(exact)], total: 1, exact: true }, 6 * HOUR)
        : reply(200, { items: [], total: 0, tooShort: true }, 6 * HOUR);
    }
    return reply(200, { items: (found?.Search || []).map(brief), total: Number(found?.totalResults) || 0 }, 6 * HOUR);
  } catch (e) {
    const code = e instanceof OmdbError ? e.message : "down";
    return reply(code === "limit" ? 429 : code === "key" ? 503 : 502, { error: code });
  }
}

export const config = { path: "/api/omdb" };
