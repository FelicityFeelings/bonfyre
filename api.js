/* api.js: the only file that knows about the YouTube keys.
   Both pages call api(endpoint, params); neither page contains a key. */
(() => {
  const KEYS = [
    "AIzaSyDLoGGd9slnoxhKzx1BBPXI9ijnBnn2MDI",
    "AIzaSyDdi6PbHe80cHlolrQ7mAX4ib-3LweKkw4"
  ];
  const BASE = "https://www.googleapis.com/youtube/v3/";
  const TTL = 6 * 3600 * 1000;      // cached responses stay valid for 6 hours
  const PREFIX = "yt_cache_";
  let keyIndex = 0;

  /* ---------- cache (memory + localStorage) ---------- */
  const mem = new Map();
  window.cache = {
    get(k) {
      let e = mem.get(k);
      if (!e) {
        try { e = JSON.parse(localStorage.getItem(PREFIX + k)); } catch { e = null; }
      }
      if (e && Date.now() - e.t < TTL) { mem.set(k, e); return e.d; }
      return undefined;
    },
    set(k, d) {
      const e = { t: Date.now(), d };
      mem.set(k, e);
      try { localStorage.setItem(PREFIX + k, JSON.stringify(e)); }
      catch { this.prune(); }   // storage full: drop old entries, keep memory copy
    },
    prune() {
      try {
        Object.keys(localStorage).filter(k => k.startsWith(PREFIX)).forEach(k => localStorage.removeItem(k));
      } catch {}
    },
    clear() {
      mem.clear();
      this.prune();
    }
  };

  /* ---------- key rotation ---------- */
  const currentKey = () => KEYS[keyIndex];
  function nextKey() {
    if (keyIndex < KEYS.length - 1) { keyIndex++; return true; }
    return false;
  }

  /* ---------- main request function ---------- */
  window.api = async function api(endpoint, params = {}) {
    if (!KEYS.length || !KEYS[0]) throw new Error("NOKEY");

    // drop empty values so things like pageToken:'' are not sent
    const clean = {};
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== null && v !== "") clean[k] = v;
    }

    const cacheKey = endpoint + "?" + new URLSearchParams(clean).toString();
    const hit = cache.get(cacheKey);
    if (hit !== undefined) return hit;

    while (true) {
      const qs = new URLSearchParams({ ...clean, key: currentKey() });
      let res, data;
      try {
        res = await fetch(BASE + endpoint + "?" + qs.toString());
        data = await res.json();
      } catch (e) {
        throw new Error("Network error. Check your connection and try again.");
      }

      if (res.ok) {
        cache.set(cacheKey, data);
        return data;
      }

      const reason = data?.error?.errors?.[0]?.reason;
      const isQuota = reason === "quotaExceeded" || reason === "dailyLimitExceeded" || reason === "rateLimitExceeded";

      if (isQuota) {
        if (nextKey()) continue;          // try the backup key
        const err = new Error("Daily API quota reached.");
        err.quota = true;
        throw err;
      }

      throw new Error(data?.error?.message || "YouTube API request failed.");
    }
  };

  /* kept for older code */
  window.youtubeRequest = (url, params) => api(String(url).replace(BASE, ""), params);
})();
