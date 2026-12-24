// Talks to our own /api/omdb. Answers are kept for the visit, so going back never reloads.
const answers = new Map();
const DEMO = import.meta.env.MODE === "demo";
export const isDemo = DEMO;

async function load(params) {
  if (DEMO) return (await import("./demo.js")).default(params);
  let res;
  try { res = await fetch(`/api/omdb?${new URLSearchParams(params)}`); } catch { throw new Error("offline"); }
  const data = await res.json().catch(() => ({ error: "down" }));
  if (!res.ok) throw new Error(data.error || "down");
  return data;
}
function get(params) {
  const key = new URLSearchParams(params).toString();
  if (!answers.has(key)) {
    const p = load(params);
    answers.set(key, p);
    p.catch(() => answers.delete(key)); // a failure can be retried
  }
  return answers.get(key);
}

export const search = (s, type, page) => get({ s: s.toLowerCase(), ...(type && { type }), page });
export const details = (id) => get({ i: id });

export const PROBLEMS = {
  key: ["The projector has no key", "The site's OMDb key is missing or was rejected. If this is your site, set OMDB_API_KEY and redeploy."],
  limit: ["That's all for today", "The site has used up its daily OMDb searches. Try again tomorrow."],
  offline: ["No connection", "Check your internet connection, then try again."],
  "not-found": ["We can't find that title", "The link may be wrong. Search for it by name instead."],
  "bad-request": ["We can't find that title", "The link may be wrong. Search for it by name instead."],
  down: ["OMDb isn't answering", "The movie database had a problem. Wait a moment, then try again."],
};
