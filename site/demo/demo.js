"use strict";
// The pages answered from static files, what the service gave for one day, with the visitor's own version of the
// share kept in this browser, and the version they make the group's kept beside it in place of the one the demo holds.
// The visitor's device and what the demo cannot do are said in the pages' language, which lang.js sets in their head.
(() => {
  const root = new URL(document.documentElement.dataset.root, location.href);
  const english = () => document.documentElement.lang === "en";
  const device = () => (english() ? "Demo" : "演示");
  const away = () => (english() ? "The demo has no service behind it, so this step needs a Sycamo service of your own." : "演示版没有连服务，这一步要在你自己的服务上做");
  const jobs = {build: "day", reel: "reel", prepare: "prepare", make: "make"};
  const CHOSEN = ["cover", "look", "order", "drop", "exclude"];
  if (!location.hash) history.replaceState(null, "", "#/day/example/2025-12-05");
  const real = window.fetch.bind(window);
  const reply = (status, body) => new Response(body === undefined ? null : JSON.stringify(body), {status, headers: {"Content-Type": "application/json"}});
  const chosen = version => Object.fromEntries(CHOSEN.filter(k => k in version).map(k => [k, version[k]]));
  window.fetch = async (input, options = {}) => {
    const url = new URL(typeof input === "string" ? input : input.url, location.href);
    if (!url.href.startsWith(root.href)) return real(input, options);
    const path = url.pathname.slice(root.pathname.length), method = (options.method || "GET").toUpperCase(), last = path.split("/").pop();
    const asked = /^(.*\/choice)(?:\/(publish|reset))?$/.exec(path);
    if (asked) {
      // A version is kept by page id with its revision, as the service keeps it. One kept by file before ids is let go.
      const at = asked[1], act = asked[2], given = method === "GET" ? {} : JSON.parse(options.body || "{}");
      localStorage.removeItem("demo:" + at);
      const own = JSON.parse(localStorage.getItem("demo-choice:" + at) || "{}"), revision = own.revision || 0;
      let group = JSON.parse(localStorage.getItem("demo-group:" + at) || "null")
        || await real(new URL(at + ".json", root).href).then(r => (r.ok ? r.json() : null)).catch(() => null);
      // Only the visitor makes a version the group's here, so one a device made the group's is theirs in either language.
      const answer = mine => {
        const shown = mine.look ? mine : group || {}, by = group && /^device-/.test(group.by || "") ? "device-" + device() : group && group.by;
        return reply(200, {...chosen(shown), exclude: shown.exclude || [], revision: mine.revision || 0, version: mine.look ? "mine" : group ? "group" : "day",
          group: group && {by, name: group.name, published: group.published, revision: group.revision || 0}, publishes: true});
      };
      if (method === "GET") return answer(own);
      if (act === "publish") {
        if (!own.look) return reply(409, {error: "you have no version of your own to make the group's"});
        if (given.revision !== revision) return reply(409, {error: "your version of this share was saved on another device since: open it again"});
        group = {...chosen(own), by: "device-" + device(), name: device(), published: new Date().toISOString(), revision: ((group || {}).revision || 0) + 1};
        localStorage.setItem("demo-group:" + at, JSON.stringify(group));
        return answer(own);
      }
      if (given.base !== revision) return reply(409, {error: "your version of this share was saved on another device since: open it again"});
      const kept = act === "reset" ? {revision: revision + 1}
        : {cover: given.cover, look: given.look, order: given.order, drop: given.drop, exclude: given.exclude || [], revision: revision + 1};
      localStorage.setItem("demo-choice:" + at, JSON.stringify(kept));
      return answer(kept);
    }
    if (path === "me") return reply(200, {device: device()});
    if (path.startsWith("jobs/")) return reply(200, {id: last, kind: last, state: "failed", error: away()});
    if (method !== "GET") return jobs[last] ? reply(202, {id: jobs[last], kind: jobs[last], state: "queued"}) : reply(403, {error: away()});
    if (last === "story" || last === "files") return reply(403, {error: away()});
    const file = last === "day.private.json" ? path.replace(/day\.private\.json$/, "day.json") : /\.[a-z0-9]+$/i.test(last) ? path : path + ".json";
    return real(new URL(file, root).href + url.search, options);
  };
})();
