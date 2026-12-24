import { afterEach, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import handler from "../netlify/functions/omdb.js";

const realFetch = globalThis.fetch;
let calls;
const omdbSays = (...answers) => {
  globalThis.fetch = async (url) => { calls.push(new URL(url)); return new Response(JSON.stringify(answers.shift())); };
};
const call = async (query) => {
  const res = await handler(new Request(`http://site.test/api/omdb?${query}`));
  return { status: res.status, headers: res.headers, body: await res.json() };
};
beforeEach(() => { calls = []; process.env.OMDB_API_KEY = "secret-key"; });
afterEach(() => { globalThis.fetch = realFetch; });

test("search returns titles and the total, over https", async () => {
  omdbSays({ Response: "True", totalResults: "12", Search: [{ imdbID: "tt1", Title: "Alien", Year: "1979", Type: "movie", Poster: "N/A" }] });
  const r = await call("s=alien&type=movie&page=2");
  assert.equal(r.status, 200);
  assert.equal(r.body.total, 12);
  assert.equal(r.body.items[0].Title, "Alien");
  assert.equal(calls[0].protocol, "https:");
  assert.equal(calls[0].searchParams.get("page"), "2");
  assert.match(r.headers.get("Netlify-CDN-Cache-Control"), /max-age/);
});
test("nothing found is an empty list, not a crash", async () => {
  omdbSays({ Response: "False", Error: "Movie not found!" });
  const r = await call("s=zzzz");
  assert.equal(r.status, 200);
  assert.deepEqual(r.body.items, []);
});
test("a very short search falls back to the exact title", async () => {
  omdbSays({ Response: "False", Error: "Too many results." }, { Response: "True", imdbID: "tt1049413", Title: "Up", Year: "2009", Type: "movie", Poster: "N/A" });
  const r = await call("s=up");
  assert.equal(r.body.items[0].Title, "Up");
  assert.equal(calls[1].searchParams.get("t"), "up");
});
test("problems get a clear code, are not cached, and never leak the key", async () => {
  for (const [Error_, status, code] of [["Request limit reached!", 429, "limit"], ["Invalid API key!", 503, "key"], ["Something odd", 502, "down"]]) {
    omdbSays({ Response: "False", Error: Error_ });
    const r = await call("s=alien");
    assert.equal(r.status, status);
    assert.deepEqual(r.body, { error: code });
    assert.equal(r.headers.get("Netlify-CDN-Cache-Control"), null);
  }
});
test("a missing key says so without calling OMDb", async () => {
  delete process.env.OMDB_API_KEY;
  omdbSays();
  assert.equal((await call("s=alien")).body.error, "key");
  assert.equal(calls.length, 0);
});
test("bad input is refused", async () => {
  omdbSays();
  assert.equal((await call("i=../../x")).status, 400);
  assert.equal((await call("s=")).status, 400);
  assert.equal(calls.length, 0);
});
