"use strict";
const view = document.getElementById("view");
// Where the service answers, unless the page names another place, as a static copy of the pages does.
const ROOT = document.documentElement.dataset.root || "/v1/";
const RULES = {lead: "主图", cover: "封面", featured: "精选", kept: "保留", posted: "投稿里有", chosen: "换上的", "best of the rest": "评分最高"};
const REASONS = {
  "looks like a chosen photograph": "和选中的照片太像", "its moment holds enough chosen photographs": "这个场景选够了",
  "the day is full": "这一天选满了", "its subject is not a traveller": "主角不是旅伴", "it shows food and no traveller": "只有食物，没有旅伴",
  "it shows things and no traveller": "只有物件，没有旅伴", "one shot with a chosen photograph": "和选中的是同一个镜头",
  "the day lists its own picks": "这一天的照片是挑过的"};
const SKIPS = [
  [/^needs (\d+) photographs, the day has (\d+)$/, "要 $1 张照片，这一天精选了 $2 张"],
  [/^no photograph fits slot (\d+) without cutting a person$/, "第 $1 个照片位放不下不切到人的照片"],
  [/^needs (\d+) named stops, the day has (\d+)$/, "要 $1 个有名字的停留点，这一天有 $2 个"],
  [/^no photographs of different named stops fit the slots in the order they were taken$/, "找不到按拍摄先后、各在不同停留点的一组照片"],
  [/^no photographs fit the slots in the order they were taken$/, "找不到按拍摄先后放得下的一组照片"],
  [/^no photograph for slot (\d+) gives its camera's settings$/, "第 $1 个照片位找不到记下相机参数的照片"],
  [/^the day has no words for (.+)$/, "这一天没有可印的字（$1）"]];
const translate = (list, text) => {
  const found = list.find(([pattern]) => pattern.test(text));
  return found ? text.replace(...found) : text;
};
const skip = reason => translate(SKIPS, reason);
// What the service says when a trip, the service or a device has no room for another original.
const FULL = [[/^the trip holds as many originals as it may, (\d+)$/, "这趟旅行最多放 $1 个原片，已经放满了"],
  [/^the trip may hold ([\d.]+) GB of originals and this one goes past it$/, "这趟旅行最多放 $1 GB 原片，再传就超了"],
  [/^the service is short of room: try again later$/, "服务上的空间不够了，过一阵再传"],
  [/^this device has sent as many bytes as it was let send$/, "这台设备能发的都发完了"]];
const SWITCHES = {travellers: ["认出旅伴", "按标过的脸认出谁是旅伴，下面几条都要用到"], held: ["放下路人和物件", "主角是路人、只拍了食物或物件的照片不进精选"],
  shot: ["同一镜头只留一张", "同样的旅伴十秒之内只留一张"], smile: ["看笑容", "旅伴笑得越开心，照片分越高"],
  lead: ["自动选主图", "挑一张旅伴都笑着的照片或一张空镜做海报主图"], food: ["美食页", "没进精选的食物照片拼成一张，放在组图最后，排叙事顺序时放在收尾那张之前"],
  visits: ["按到访切分", "模型目录里有地图数据时，按照片拍到的地方把停留点切成几段到访"],
  essay: ["叙事顺序", "试验中，默认关：领起的那张在前，一幅景色或黄昏收尾，中间每一张都和前一张不同"],
  route: ["路线卡", "第一张之后画出这一天的停留点，住处和住处附近不画"],
  looks: ["样式", "组图在留白、拍立得、胶片等每种样式里各画一遍，挑一种发"],
  video: ["视频", "封面和组图按分享的顺序连成一段视频，实况照片和视频片段在自己的位置动起来，带原声"],
  motion: ["画面动起来", "视频里的静态照片缓缓推近旅途中反复出现的人，照片里没有这样的人就从中间拉远，前后两张交叠着淡入淡出"],
  live: ["实况", "组图里有照片的图都做成实况照片，播放照片自己的动态部分，或者它在视频里的缓缓移动，别的样式在 iPhone 上存进相册时也做成实况"]};
const ASKED = ["essay"];
// The size of a picture of the share, in which a page of the carousel gives the place of its photograph.
const PAGE = [1440, 1920];
const WEEK = "日一二三四五六";
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
const weekday = d => "周" + WEEK[new Date(d + "T12:00:00").getDay()];
const dotted = d => d.slice(5).replace("-", ".");
const sized = n => n >= 1e9 ? (n / 1e9).toFixed(1) + " GB" : n >= 1e6 ? (n / 1e6).toFixed(1) + " MB" : Math.max(1, Math.round(n / 1e3)) + " KB";
const dateOf = iso => { const d = new Date(iso); return `${d.getMonth() + 1}月${d.getDate()}日`; };
const clock = iso => new Date(iso).toTimeString().slice(0, 5);
// Who calls, as the service says: a device of a household, or with accounts a person, their device and what it may do.
let me = null;
const accounts = () => Boolean(me && me.person);
const ROLE = {owner: "发起人", contributor: "参与者", viewer: "观看者"};
const KIND = {browser: "浏览器", phone: "手机", computer: "电脑"};
// A pairing code, ten of the capitals and digits that no one takes for one another.
const PAIRED = /^[A-HJKMNP-Z2-9]{10}$/;

async function api(path, options = {}) {
  const r = await fetch(ROOT + path, {credentials: "same-origin", ...options});
  if (r.status === 401) { signIn(); throw new Error("需要登录"); }
  const kind = r.headers.get("Content-Type") || "";
  const data = kind.startsWith("application/json") && r.status !== 204 ? await r.json() : null;
  if (!r.ok) throw Object.assign(new Error((data && data.error) || String(r.status)), {status: r.status});
  return data;
}
const send = (path, method, body) => api(path, {method, headers: {"Content-Type": "application/json"}, body: JSON.stringify(body || {})});
// Whether the service refused a change to a day's story because what the day shown read of it has changed since.
const elsewhere = err => err.status === 409 && /^the day's story changed/.test(err.message);
const post = (path, body) => send(path, "POST", body);

const enter = (path, body) => fetch(ROOT + path, {method: "POST", credentials: "same-origin", headers: {"Content-Type": "application/json"}, body: JSON.stringify(body)});
// The privacy notice that the service's settings name, linked wherever someone comes in.
async function notice() {
  const r = await fetch(ROOT + "service").catch(() => null), s = r && r.ok ? await r.json().catch(() => ({})) : {}, box = document.getElementById("privacy");
  if (box && /^https?:\/\//.test(s.privacy || "")) box.innerHTML = `这个服务怎样保存和使用你的数据，见<a href="${esc(s.privacy)}" target="_blank" rel="noopener">隐私说明</a>。`;
}

// Signing in, by a pairing code that another device of the person made, by a device's token, or by an invite link pasted here.
function signIn(said = "") {
  me = null;
  document.getElementById("who").textContent = "";
  view.innerHTML = `<img class="mark" src="mark.svg" alt="" width="84" height="48"><h1>登录</h1><p class="quiet">朋友发来的邀请链接，直接打开就能加入。已经有账号的话，在登录着的设备上点右上角你的名字，拿一个配对码填在这里。用自己的服务，就填 <code>sycamo serve 目录 --add-device 名字</code> 给出的口令。这台设备会记住你。</p>
    <form class="box" id="in"><label>配对码或口令</label><input id="token" autocomplete="off" autocapitalize="characters" spellcheck="false">
      <div class="row"><button>登录</button></div><p id="msg" class="quiet">${esc(said)}</p></form><p class="quiet" id="privacy"></p>`;
  notice();
  document.getElementById("in").onsubmit = async e => {
    e.preventDefault();
    const given = document.getElementById("token").value.trim(), msg = document.getElementById("msg");
    const invite = given.match(/#\/join\/([\w-]+)/);
    if (invite) { location.hash = "#/join/" + invite[1]; return; }
    const code = given.replace(/[\s-]/g, "").toUpperCase(), paired = PAIRED.test(code);
    try {
      let r = await enter(paired ? "pair" : "session", paired ? {code} : {token: given});
      // A code made for a phone or a computer gives its token rather than a cookie, which signs this browser in all the same.
      const made = paired && r.ok ? await r.json() : null;
      if (made && made.token) r = await enter("session", {token: made.token});
      if (r.ok) return route();
      msg.textContent = r.status === 429 ? "试错太多次了，十分钟以后再试" : paired ? "配对码不对，或者已经过了十分钟" : r.status === 401 ? "口令不对" : `没登录上（${r.status}）`;
    } catch { msg.textContent = "连不上服务"; }
  };
}

// An invite opened from its link. Someone new comes in under the name they give, and someone signed in joins with the
// account they have. The code leaves the page's address once it is spent.
async function join(code) {
  const r = await fetch(ROOT + "me", {credentials: "same-origin"}).catch(() => null);
  const who = r && r.ok ? await r.json() : null, known = Boolean(who && who.person && (who.scope || "all") === "all");
  me = known ? who : null;
  document.getElementById("who").textContent = known ? who.name : "";
  view.innerHTML = `<div class="start"><img class="mark" src="mark.svg" alt="" width="84" height="48"><h1>你收到了一个邀请</h1>
      <p class="quiet">${known ? `用 ${esc(who.name)} 的账号加入。` : "写下你的名字就能加入，一起旅行的人看到的是这个名字。这个浏览器会记住你。"}</p></div>
    <form class="box centred" id="join">${known ? "" : `<label>你的名字</label><input name="name" maxlength="60" required autocomplete="nickname">`}
      <div class="row"><button>加入</button></div><p id="msg" class="quiet"></p></form><p class="quiet centred" id="privacy"></p>`;
  notice();
  document.getElementById("join").onsubmit = async e => {
    e.preventDefault();
    const msg = document.getElementById("msg"), name = known ? undefined : String(new FormData(e.target).get("name")).trim();
    try {
      const r = await enter("join", {code, name, kind: "browser"}), made = await r.json().catch(() => ({}));
      if (r.ok) { history.replaceState(null, "", made.trip ? "#/trip/" + made.trip : "#/"); return route(); }
      msg.textContent = ({404: "这个邀请不对，或者已经过期了，请邀请你的人再发一个。", 409: "你已经有账号了，这个邀请是给还没有账号的朋友的。",
        429: "试错太多次了，十分钟以后再试。", 400: "名字最多 60 个字。"})[r.status] || made.error || String(r.status);
    } catch { msg.textContent = "连不上服务"; }
  };
}

async function watch(job, then) {
  const bar = document.getElementById("job");
  const names = {prepare: "整理照片", make: "做书", day: "做这一天", post: "收投稿", reel: "做视频", covers: "做封面"};
  bar.hidden = false;
  for (;;) {
    const j = await api("jobs/" + job.id);
    bar.textContent = `${names[j.kind] || j.kind}：${({queued: "排队中", running: "进行中", done: "完成", failed: "没成功"})[j.state]}` +
      (j.state === "running" && j.log ? " · " + j.log.trim().split("\n").pop().slice(0, 60) : "");
    if (j.state === "done" || j.state === "failed") {
      if (j.state === "failed") bar.textContent += ` · ${j.error || "退出码 " + j.exit}`;
      setTimeout(() => { bar.hidden = true; }, j.state === "done" ? 2500 : 12000);
      if (then) then(j);
      return j;
    }
    await new Promise(ok => setTimeout(ok, 2000));
  }
}

// The picture that stands for a day: the cover chosen for its share, else its first poster, as a small copy when it has them.
function face(trip, date, made) {
  const file = made.chosen || made.posters[0] || made.carousel[0];
  if (!file) return "";
  return `${ROOT}trips/${encodeURIComponent(trip)}/days/${date}/${made.previews ? "small/" : ""}${file}?v=${encodeURIComponent(made.made)}`;
}

async function trips() {
  const list = await api("trips");
  const faces = await Promise.all(list.map(async t => {
    if (!t.prepared) return "";
    const found = await api("trips/" + encodeURIComponent(t.trip)).catch(() => null);
    const date = found && !found.withheld && Object.keys(found.days)[0];
    return date ? face(t.trip, date, found.days[date]) : "";
  }));
  // With accounts the service names each trip, and a person starts as many as the invite they came in by allows.
  const starts = !accounts() || list.filter(t => t.role === "owner").length < me.trips;
  view.innerHTML = `<h1>旅行</h1><p class="quiet">每一天自动做好封面、组图和视频，挑一组发出去。</p>
    <div class="cards" style="margin-top:22px">${list.map((t, i) => `<a class="card" href="#/trip/${esc(t.trip)}">
      ${faces[i] ? `<img class="picture" loading="lazy" src="${esc(faces[i])}" alt="">` : `<div class="picture empty">${t.prepared ? "还没做哪一天" : "还没整理"}</div>`}
      <b>${esc(t.title)}</b><span>${esc(t.city)} · ${t.photos} 张照片${t.role === "viewer" ? " · 只能看" : ""}</span></a>`).join("")
      || `<div class="none"><img src="mark.svg" alt="" width="66" height="38"><p class="quiet">${starts ? "还没有旅行。" : "朋友邀请你去的旅行会出现在这里。"}</p></div>`}</div>
    ${starts ? `<details class="fold"><summary>新旅行</summary><form class="box" id="new">
      ${accounts() ? "" : `<label>短名（小写字母、数字和横线，用在网址里）</label><input name="trip" placeholder="lisbon-2026" required pattern="[a-z0-9-]{1,40}">`}
      <label>标题</label><input name="title" required><label>城市</label><input name="city" required>
      <label>时区</label><input name="zone" value="${esc(Intl.DateTimeFormat().resolvedOptions().timeZone)}">
      <label>旅伴（可不填，例如 a=小李, b=小王）</label><input name="members">
      <div class="row"><button>建好</button></div><p id="msg" class="quiet"></p></form></details>`
      : me.trips ? `<p class="quiet">你能建的 ${me.trips} 趟旅行都建好了。</p>` : ""}`;
  if (!starts) return;
  document.getElementById("new").onsubmit = async e => {
    e.preventDefault();
    const f = new FormData(e.target), members = {};
    for (const pair of String(f.get("members") || "").split(/[,，]/)) {
      const [k, v] = pair.split("=").map(s => (s || "").trim());
      if (k && v) members[k] = v;
    }
    try {
      const t = await post("trips", {trip: f.get("trip"), title: f.get("title"), city: f.get("city"), zone: f.get("zone") || null, members});
      location.hash = "#/trip/" + t.trip;
    } catch (err) { document.getElementById("msg").textContent = err.message; }
  };
}

function sendFile(url, file, progress) {
  return new Promise((ok, no) => {
    const x = new XMLHttpRequest();
    x.open("PUT", url);
    x.upload.onprogress = e => progress(e.loaded);
    x.onload = () => {
      if (x.status < 300) return ok(JSON.parse(x.responseText));
      let said = x.responseText;
      try { said = JSON.parse(said).error || said; } catch {}
      no(Object.assign(new Error(said), {status: x.status}));
    };
    x.onerror = () => no(new Error("网络断了"));
    x.send(file);
  });
}

async function upload(trip, files, deviceName, done) {
  // With accounts the service keeps a person's originals under their id and the name of the device.
  const roll = accounts() ? me.person + "." + deviceName : deviceName;
  const have = new Set((await api(`trips/${trip}/files`)).map(f => f.device + "/" + f.name + "/" + f.size));
  const todo = [...files].filter(f => !have.has(roll + "/" + f.name + "/" + f.size));
  const total = todo.reduce((a, f) => a + f.size, 0) || 1, sent = new Map();
  const bar = document.getElementById("up"), msg = document.getElementById("upmsg");
  let next = 0, finished = 0, failed = 0, full = "";
  const show = () => {
    const bytes = [...sent.values()].reduce((a, b) => a + b, 0);
    bar.style.width = (100 * bytes / total).toFixed(1) + "%";
    msg.textContent = `已传 ${finished} / ${todo.length}${failed ? `，${failed} 张没传上` : ""}${files.length - todo.length ? `，${files.length - todo.length} 张已经在了` : ""}${full ? `。${full}` : ""}`;
  };
  async function worker() {
    while (next < todo.length) {
      const f = todo[next++];
      try {
        await sendFile(`${ROOT}trips/${trip}/files?device=${encodeURIComponent(deviceName)}&name=${encodeURIComponent(f.name)}`, f, n => { sent.set(f, n); show(); });
        sent.set(f, f.size); finished++;
      } catch (err) {
        failed++; console.warn(f.name, err);
        // An original refused for want of room leaves none for those after it.
        if (err.status === 507 || err.status === 403) { full = translate(FULL, err.message); next = todo.length; }
      }
      show();
    }
  }
  show();
  // Several uploads at once: a far server gives each connection little, and their sum much more.
  await Promise.all([1, 2, 3, 4].map(worker));
  done(finished);
}

// What the service is doing to a day of a trip: making it, about to, or nothing.
const doing = (t, date) => ({running: "正在做", queued: "排队中"})[(t.making || {})[date]] || "";
// Whether the prepare under way makes the days that wait once it is done.
const waits = t => Boolean(t.preparing && t.prepare_makes_days);

// The days of a trip, each by the picture that stands for it, with what the service is doing to it.
function cards(name, t) {
  const days = t.dates.map(d => {
    const made = t.days[d], src = made && !t.withheld ? face(name, d, made) : "", now = doing(t, d);
    const tag = now || (made && stale(made) ? (waits(t) ? "整理好就重做" : "要重做") : "");
    return `<a class="card" href="#/day/${esc(name)}/${d}">${src ? `<img class="picture" loading="lazy" src="${esc(src)}" alt="">`
        : `<div class="picture empty">${now || (made && t.withheld ? "重新整理以后再看" : waits(t) ? "整理好就做" : t.role === "viewer" ? "还没做" : "点开做这一天")}</div>`}
      <b><span class="date">${dotted(d)}</span> ${weekday(d)}</b><span>${made ? `${esc(made.title || `${made.picks} 张精选`)}${tag ? ` · <i class="tag">${tag}</i>` : ""}` : now || waits(t) ? "" : "还没做"}</span></a>`;
  }).join("");
  return days ? `<div class="cards">${days}</div>`
    : `<p class="quiet">${t.preparing ? "正在整理照片，整理好以后这里按天排出来。" : t.photos ? "整理照片以后，这里按天排出来。" : "先添加照片。"}</p>`;
}

// What the service is doing to a trip, in one line.
function progress(t) {
  const making = Object.keys(t.making || {}).length;
  if (t.preparing) return t.preparing === "queued" ? "整理照片排队中。" : `正在整理照片${t.prepare_makes_days ? "，整理好以后每一天会自己做出来" : ""}。`;
  return making ? `正在做这趟旅行的 ${making} 天，做好一天就出来一天。` : "";
}

let ticking;
// While the service prepares a trip or makes its days, a page follows the trip every few seconds until it is done.
function track(t, then) {
  const here = location.hash;
  clearTimeout(ticking);
  if (!t.preparing && !Object.keys(t.making || {}).length) return;
  ticking = setTimeout(async () => {
    const now = location.hash === here && await api("trips/" + encodeURIComponent(t.trip)).catch(() => null);
    if (now && location.hash === here) then(now);
  }, 4000);
}

// The photograph a file belongs to, as the engine reads a roll: the stem of the original, in any case, which an edit
// gives by the rule of its name, IMG_E1234 for IMG_1234 and name_E for name, and a Live Photo's movie shares.
const family = name => {
  const stem = name.replace(/\.[^.]*$/, ""), apple = stem.match(/^(.*_)E(\d+)(?:~\d{8}T\d{6})?$/), other = stem.match(/^(.+)_E(?:~\d{8}T\d{6})?$/);
  return (apple ? apple[1] + apple[2] : other ? other[1] : stem).toLowerCase();
};
// What a trip says while an original withdrawn from it may still show in what it made, until a prepare ends well.
const held = t => !t.withheld || !t.prepared ? "" : t.preparing ? "撤回了原片，正在不带它重新整理。整理好以前，做好的几天和整本书先不打开。"
  : "撤回了原片，要再整理一次。整理好以前，做好的几天和整本书先不打开。";
const BOOK = {"album.pdf": "画册 PDF", "spreads.pdf": "跨页 PDF", "review.html": "选片和改动", "adjustments.html": "调色前后"};
const books = (name, t) => t.withheld ? "" : t.book.map(f => `<a href="${ROOT}trips/${esc(name)}/book/${f}" target="_blank">${BOOK[f]}</a>`).join(" · ");
const invitesTable = list => list.length ? `<h3>还没用完的邀请</h3><table>${list.map(i => `<tr><td>${ROLE[i.role] || esc(i.role)}</td>
  <td>还能用 ${i.left} 次，${dateOf(i.until)}以前有效</td><td><button class="small light" data-uninvite="${esc(i.id)}">收回</button></td></tr>`).join("")}</table>` : "";

// What a field holds, copied by the clipboard where the page may use it, else as the browser copies what is selected.
async function copy(field, button) {
  const was = button.textContent;
  try {
    if (navigator.clipboard && isSecureContext) await navigator.clipboard.writeText(field.value);
    else { field.select(); if (!document.execCommand("copy")) throw new Error("no copy"); }
    button.textContent = "已复制";
  } catch { field.select(); button.textContent = "已选好，按复制键"; }
  setTimeout(() => { button.textContent = was; }, 1800);
}

async function trip(name) {
  const t = await api("trips/" + name);
  // Every device of a household owns every trip. With accounts a viewer looks, and only the owner makes the book,
  // invites, takes people out and removes the trip.
  const role = t.role || "owner", adds = role !== "viewer", owns = role === "owner";
  const [people, invites] = accounts() ? await Promise.all([api(`trips/${name}/people`), owns ? api(`trips/${name}/invites`) : []]) : [[], []];
  const names = Object.fromEntries(people.map(p => [p.person, p.name]));
  // A roll of originals, which with accounts the service names by the id of the person whose device sent it.
  const roll = d => !accounts() || d[8] !== "." ? d : `${names[d.slice(0, 8)] || "离开了的人"}的 ${d.slice(9)}`;
  const counts = now => `${esc(now.city)} · ${now.photos} 张照片${Object.keys(now.devices).length ? "（" + Object.entries(now.devices).map(([d, n]) => esc(roll(d)) + " " + n).join("，") + "）" : ""}`;
  const deviceName = localStorage.getItem("device:" + name) || "";
  view.innerHTML = `<nav class="crumbs"><a href="#/">‹ 旅行</a></nav><h1>${esc(t.title)}</h1>
    <p class="quiet" id="counts">${counts(t)}</p>
    <div class="notice" id="held"${held(t) ? "" : " hidden"}>${held(t)}</div>
    ${adds ? `<div class="row"><label class="button" for="files">添加照片</label><input id="files" type="file" multiple accept="image/*,video/*,.heic,.heif,.mov,.aae" hidden>
      <button id="prepare" class="light">${t.prepared ? "重新整理" : "整理照片"}</button></div>
    <div id="upbox" hidden><div class="bar"><i id="up"></i></div><p id="upmsg" class="quiet"></p></div>` : ""}
    <p class="quiet progress" id="progress">${progress(t)}</p>
    <h2>每一天</h2><div id="days">${cards(name, t)}</div>
    ${accounts() ? `<details class="fold" id="people"><summary>${owns ? "一起的人和邀请" : "一起的人"}<small>${people.length} 位</small></summary>
      <table>${people.map(p => `<tr><td>${esc(p.name)}${p.you ? "（你）" : ""}</td><td>${ROLE[p.role] || esc(p.role)}</td><td>${p.role !== "owner" && (owns || p.you)
        ? `<button class="small light" data-out="${esc(p.person)}">${p.you ? "离开这趟旅行" : "移出"}</button>` : ""}</td></tr>`).join("")}</table>
      ${owns ? `<h3>邀请朋友</h3><form class="box" id="invite"><label>请朋友来做</label><select name="role">
          <option value="contributor">参与者，能加照片、整理照片、改每一天的字</option><option value="viewer">观看者，能看每一天，下载组图和视频</option></select>
        <div class="row numbers"><label>链接能用几次</label><input name="uses" type="number" min="1" max="20" value="1">
          <label>几天内有效</label><input name="days" type="number" min="1" max="30" value="7"></div>
        <div class="row"><button>生成邀请链接</button></div><div id="invited"></div></form>
        <div id="invites">${invitesTable(invites)}</div>` : ""}</details>` : ""}
    ${adds ? `<details class="fold" id="originals"><summary>原片<small>${owns ? "撤回其中任何一张" : "撤回你发的"}</small></summary><div id="sent"></div></details>` : ""}
    ${adds || t.book.length ? `<details class="fold"><summary>${adds ? "设置和整本书" : "整本书"}</summary>
      ${adds ? `<label>这台设备的名字（相机、手机甲……，同一台设备一直用同一个名字）</label><input id="device" value="${esc(deviceName)}" placeholder="camera">` : ""}
      <div class="row">${owns ? `<button id="make" class="light"${t.prepared && !t.withheld ? "" : " disabled"}>做整本书</button>` : ""}<span id="book">${books(name, t)}</span></div>
      ${adds && t.jobs.length ? `<table><tr><th>最近的任务</th><th>结果</th><th>用时</th></tr>${t.jobs.map(j => `<tr><td>${esc(j.kind)} ${esc(j.options && j.options.date || "")}</td><td>${esc(j.state)}${j.exit ? " · " + j.exit : ""}</td><td>${j.seconds ? j.seconds + " 秒" : ""}</td></tr>`).join("")}</table>` : ""}
      ${owns ? `<div class="row"><button id="drop" class="light danger">删除这趟旅行</button></div>` : ""}
    </details>` : ""}`;
  const $ = id => document.getElementById(id);
  const update = now => {
    $("counts").innerHTML = counts(now);
    $("held").hidden = !held(now);
    $("held").textContent = held(now);
    $("progress").textContent = progress(now);
    $("days").innerHTML = cards(name, now);
    if ($("book")) $("book").innerHTML = books(name, now);
    if ($("make")) $("make").disabled = !now.prepared || Boolean(now.withheld);
    track(now, update);
  };
  if (adds) {
    const deviceInput = $("device");
    deviceInput.onchange = () => localStorage.setItem("device:" + name, deviceInput.value.trim());
    $("files").onchange = e => {
      let d = deviceInput.value.trim();
      if (!d) {
        d = (prompt("这些照片来自哪台设备？例如 camera、phone-a。以后这台设备一直用这个名字。", matchMedia("(pointer: coarse)").matches ? "phone" : "camera") || "").trim();
        if (!d) return;
        deviceInput.value = d; localStorage.setItem("device:" + name, d);
      }
      // With accounts the service puts the person's id before the name, and the two keep within forty letters.
      const most = accounts() ? 31 : 40;
      if (!new RegExp(`^[A-Za-z0-9][A-Za-z0-9._-]{0,${most - 1}}$`).test(d)) { alert(`设备名只用字母、数字、点、横线和下划线，最多 ${most} 个`); return; }
      $("upbox").hidden = false;
      // Photographs sent are sorted at once, and the service then makes each day that waits.
      upload(name, e.target.files, d, async sent => {
        if (sent) await post(`trips/${name}/prepare`).catch(err => { $("upmsg").textContent += `，没能整理：${err.message}`; });
        route();
      });
    };
    $("prepare").onclick = async () => watch(await post(`trips/${name}/prepare`), () => route());
    // The originals the caller may withdraw, each photograph once with its files, read when the fold opens.
    const sent = $("sent"), originals = $("originals");
    const list = async () => {
      const open = new Set([...sent.querySelectorAll("details[open]")].map(d => d.dataset.roll));
      const files = (await api(`trips/${name}/files`)).filter(f => owns || f.person === me.person), rolls = {};
      for (const f of files) ((rolls[f.device] ||= {})[family(f.name)] ||= []).push(f);
      sent.innerHTML = Object.entries(rolls).map(([d, photos]) => `<details class="fold near" data-roll="${esc(d)}"${open.has(d) ? " open" : ""}>
        <summary>${esc(roll(d))}<small>${Object.keys(photos).length} 张</small></summary><table>${Object.values(photos).map(fs => `<tr>
          <td>${fs.map(f => esc(f.name)).join("<br>")}</td><td>${sized(fs.reduce((a, f) => a + f.size, 0))}</td>
          <td><button class="small light" data-sha="${esc(fs[0].sha256)}" data-names="${esc(fs.map(f => f.name).join("、"))}">撤回</button></td></tr>`).join("")}</table></details>`).join("")
        || `<p class="quiet">${owns ? "这趟旅行还没有原片。" : "你还没有发原片到这趟旅行。"}</p>`;
    };
    originals.ontoggle = () => { if (originals.open) list().catch(err => { sent.textContent = "没读到原片：" + err.message; }); };
    sent.onclick = async e => {
      const button = e.target.closest("[data-sha]");
      if (!button || !confirm(`撤回 ${button.dataset.names}？撤回以后就删掉了，用到它的几天和整本书会不带它重新做。`)) return;
      button.disabled = true;
      try {
        await post(`trips/${name}/files/${button.dataset.sha}/remove`);
        await list();
        update(await api("trips/" + name));
      } catch (err) { button.disabled = false; alert("没撤回：" + err.message); }
    };
  }
  if (owns) {
    $("make").onclick = async () => watch(await post(`trips/${name}/make`), () => route());
    $("drop").onclick = async () => {
      const typed = prompt(`删除以后，这趟旅行的原片、做好的每一天和整本书都没有了，找不回来。确定要删，就输入它的标题“${t.title}”。`);
      if (typed === null) return;
      if (typed.trim() !== t.title.trim()) return alert("标题对不上，没有删。");
      try { await post(`trips/${name}/remove`); location.hash = "#/"; }
      catch (err) { alert(err.status === 409 ? "这趟旅行还有任务在排队或进行中，做完以后再删。" : "没删掉：" + err.message); }
    };
  }
  if (accounts()) {
    $("people").onclick = async e => {
      const out = e.target.closest("[data-out]"), back = e.target.closest("[data-uninvite]");
      if (back) {
        back.disabled = true;
        try { await post(`trips/${name}/invites/${back.dataset.uninvite}/remove`); back.closest("tr").remove(); }
        catch (err) { back.disabled = false; alert("没收回：" + err.message); }
        return;
      }
      const p = out && people.find(x => x.person === out.dataset.out);
      if (!p || !confirm(p.you ? "离开以后就看不到这趟旅行了。你发的原片还留在里面，想一起带走的话先在“原片”里撤回。" : `把 ${p.name} 移出这趟旅行？${p.name} 发的原片还留着。`)) return;
      try {
        await post(`trips/${name}/people/${encodeURIComponent(p.person)}/remove`);
        if (p.you) location.hash = "#/"; else route();
      } catch (err) { alert("没成：" + err.message); }
    };
    if (owns) $("invite").onsubmit = async e => {
      e.preventDefault();
      const f = new FormData(e.target), box = $("invited");
      try {
        const made = await post(`trips/${name}/invites`, {role: f.get("role"), uses: +f.get("uses"), days: +f.get("days")});
        // The service gives the link at the address its settings name, which friends outside its private network reach.
        const link = made.link || location.origin + location.pathname + "#/join/" + made.code;
        box.innerHTML = `<p class="quiet">把这个链接发给朋友。它${made.uses > 1 ? `能用 ${made.uses} 次` : "只能用一次"}，${dateOf(made.until)}以前有效，只在这里出现这一次。</p>
          <div class="row"><input class="link" id="link" readonly value="${esc(link)}"><button type="button" class="small" id="copy">复制</button>
          ${navigator.share ? `<button type="button" class="small light" id="share">发给朋友</button>` : ""}</div>`;
        $("copy").onclick = () => copy($("link"), $("copy"));
        if (navigator.share) $("share").onclick = () => navigator.share({title: "梧桐记", text: `${made.role === "viewer" ? "来看看" : "来一起记"}“${t.title}”`, url: link}).catch(() => {});
        $("invites").innerHTML = invitesTable(await api(`trips/${name}/invites`));
      } catch (err) { box.textContent = "没生成：" + err.message; }
    };
  }
  track(t, update);
}

function stale(made) {
  const since = [made.photos_since ? `又收到 ${made.photos_since} 张照片` : made.scan_since ? "照片重新整理过" : "", made.story_since ? "改过故事" : ""].filter(Boolean);
  return since.length ? `做好以后${since.join("，")}。住处的保护和组图都可能变了，重做这一天再分享。` : "";
}

function settingsFold(on, made) {
  return `<details class="fold"><summary>设置</summary>${Object.entries(SWITCHES).map(([k, [label, note]]) =>
      `<label class="switch"><input type="checkbox" data-rule="${k}"${on(k) ? " checked" : ""}> ${label} <small>${note}</small></label>`).join("")}
    <div class="row"><button id="again" class="light">按这些设置${made ? "重做" : "做"}这一天</button></div></details>`;
}

// A ZIP of the pictures as they are, which needs no compression: a JPEG does not get smaller.
const CRC = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();
function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = CRC[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function zip(files, when = new Date()) {
  const names = new TextEncoder(), parts = [], central = [];
  const time = (when.getHours() << 11) | (when.getMinutes() << 5) | (when.getSeconds() >> 1);
  const date = ((when.getFullYear() - 1980) << 9) | ((when.getMonth() + 1) << 5) | when.getDate();
  let offset = 0;
  for (const f of files) {
    const name = names.encode(f.name), crc = crc32(f.data), size = f.data.length;
    const local = new DataView(new ArrayBuffer(30)), entry = new DataView(new ArrayBuffer(46));
    for (const [view, at, values] of [[local, 4, [20, 0x0800, 0, time, date]], [entry, 6, [20, 0x0800, 0, time, date]]]) values.forEach((v, i) => view.setUint16(at + 2 * i, v, true));
    local.setUint32(0, 0x04034b50, true); local.setUint32(14, crc, true); local.setUint32(18, size, true); local.setUint32(22, size, true); local.setUint16(26, name.length, true);
    entry.setUint32(0, 0x02014b50, true); entry.setUint16(4, 20, true); entry.setUint32(16, crc, true); entry.setUint32(20, size, true); entry.setUint32(24, size, true);
    entry.setUint16(28, name.length, true); entry.setUint32(42, offset, true);
    parts.push(local, name, f.data);
    central.push(entry, name);
    offset += 30 + name.length + size;
  }
  const length = central.reduce((a, p) => a + p.byteLength, 0), end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, length, true); end.setUint32(16, offset, true);
  return new Blob([...parts, ...central, end], {type: "application/zip"});
}

// The id of a page of a day's carousel, which a day made before pages had ids gives by what the page shows, or by
// its file when its record keeps no SHA-256 of its photograph.
const page = (record, c) => c.id || (c.number == null ? (c.route ? "route" : "food") : (record.picks.find(p => p.number === c.number) || {}).sha256 || c.file);

// The pages of a share in the order chosen, of those the day as made holds, with each page the day gained since put
// before the page that follows it in the day's own order, or last.
function placed(chosen, own) {
  const order = chosen.filter(id => own.includes(id));
  for (let k = own.length - 1; k >= 0; k--) {
    if (order.includes(own[k])) continue;
    const next = own.slice(k + 1).find(id => order.includes(id));
    order.splice(next ? order.indexOf(next) : order.length, 0, own[k]);
  }
  return order;
}

async function day(name, date) {
  const t = await api("trips/" + name);
  // A viewer looks at a day, keeps a version of its share of their own and downloads it, and changes nothing else.
  const made = t.days[date], can = t.role !== "viewer";
  const saved = JSON.parse(localStorage.getItem("switches:" + name) || "{}");
  const on = k => made ? (ASKED.includes(k) ? made.on.includes(k) : !made.off.includes(k)) : saved[k] ?? !ASKED.includes(k);
  if (made && t.withheld) {
    view.innerHTML = `<nav class="crumbs"><a href="#/trip/${esc(name)}">‹ ${esc(t.title)}</a></nav>
      <div class="start"><p class="eyebrow">${dotted(date)} ${weekday(date)}</p><h1>这一天要重新做</h1>
      <p class="quiet">这趟旅行撤回了原片，${t.preparing ? "正在不带它重新整理，整理好以后再看这一天。" : "要先再整理一次，整理好以后再做这一天。"}</p></div>`;
    const wait = later => (later.withheld ? track(later, wait) : route());
    track(t, wait);
    return;
  }
  if (!made) {
    const now = doing(t, date) || (waits(t) ? "整理好就做" : "");
    view.innerHTML = `<nav class="crumbs"><a href="#/trip/${esc(name)}">‹ ${esc(t.title)}</a></nav>
      <div class="start"><p class="eyebrow">${dotted(date)} ${weekday(date)}</p>
      <h1>${({"正在做": "这一天正在做", "排队中": "这一天排队中", "整理好就做": "正在整理照片"})[now] || "这一天还没做"}</h1>
      <p class="quiet">${now ? ({"正在做": "正在选出这一天最好的照片，做成封面、一组图和视频，一两分钟就好", "排队中": "排在前面的做完就做这一天",
          "整理好就做": "整理好以后就做这一天"})[now] + "，做好以后这里会自己打开。" : can ? "选出这一天最好的照片，做成十几种封面、一组图和一段视频，每种样式各一套，挑一组发。"
          : "参与这趟旅行的人做好这一天以后，就能在这里看。"}</p>${now || !can ? "" : `<button id="go">做这一天</button>`}</div>${can ? settingsFold(on, made) : ""}`;
    if (!now && can) document.getElementById("go").onclick = () => build(name, date);
    if (can) document.getElementById("again").onclick = () => build(name, date);
    const wait = later => (later.days[date] && !doing(later, date) ? route() : track(later, wait));
    track(t, wait);
    return;
  }
  const [record, choice, originals] = await Promise.all([api(`trips/${name}/days/${date}/day.private.json`), api(`trips/${name}/days/${date}/choice`).catch(() => ({})),
    can ? api(`trips/${name}/files`).catch(() => []) : []]);
  const v = "?v=" + encodeURIComponent(record.made.finished);
  const base = `${ROOT}trips/${encodeURIComponent(name)}/days/${date}/`;
  const full = f => base + f + v, small = f => record.previews ? base + "small/" + f + v : full(f);
  const posters = record.posters.filter(p => p.file), skipped = record.posters.filter(p => !p.file);
  // The share chooses pages by id, which a day made again keeps wherever a page stands, and shows them by file.
  const files = record.carousel.map(c => c.file), ids = record.carousel.map(c => page(record, c));
  const looks = record.looks || [{id: "original", name: "原图", files}];
  const lives = record.carousel.filter(c => c.live && c.live.file).length;
  // What each page shows, by the SHA-256 of its photographs. A page of a day made before pages said so shows its
  // own photograph, and the food page its plates.
  const plates = ((record.food || {}).photos || []).map(p => p.sha256).filter(Boolean);
  const showsOf = id => { const c = record.carousel[ids.indexOf(id)] || {}; return c.shows || (c.number != null ? [id] : c.food ? plates : []); };
  const fresh = () => ({cover: (posters[0] || {}).file || null, look: "original", order: [...ids], drop: new Set(), exclude: new Set()});
  const state = fresh();
  // A photograph left out takes with it every page and cover that shows it. A cover that shows one gives its place to
  // the one the service made again without the photographs left out, once it has, and a cover that does not say what
  // it shows counts as showing them all.
  const touches = p => !p.shows || p.shows.some(h => state.exclude.has(h));
  const remade = () => (record.remade || []).find(r => r.without.join() === [...state.exclude].sort().join());
  const offered = () => !state.exclude.size ? posters
    : posters.map(p => (touches(p) ? ((remade() || {}).posters || []).find(q => q.file && q.template === p.template && !touches(q)) : p)).filter(Boolean);
  const coverOf = file => {
    const list = offered(), was = [...posters, ...(record.remade || []).flatMap(r => r.posters)].find(p => p.file === file);
    return file === null ? null : list.some(p => p.file === file) ? file : ((was && list.find(p => p.template === was.template)) || list[0] || {}).file || null;
  };
  const out = id => showsOf(id).some(h => state.exclude.has(h));
  // The pages hidden that the day as made does not hold, which stay hidden if it holds them again, the revision of the
  // caller's own version, which a save names so that it never replaces one saved since on another device, which
  // version the share shows, the group's version, and whether the caller may make theirs the group's.
  let away = [], revision = 0, version = "day", group = null, publishes = false;
  const take = choice => {
    Object.assign(state, fresh());
    state.exclude = new Set(choice.exclude || []);
    state.cover = coverOf("cover" in choice ? choice.cover : state.cover);
    if (looks.some(l => l.id === choice.look)) state.look = choice.look;
    if (choice.order) state.order = placed(choice.order, ids);
    state.drop = new Set((choice.drop || []).filter(id => ids.includes(id)));
    away = (choice.drop || []).filter(id => !ids.includes(id));
    revision = choice.revision || 0;
    version = choice.version || (choice.look ? "mine" : "day");
    group = choice.group || null;
    publishes = Boolean(choice.publishes);
  };
  take(choice);
  const look = () => looks.find(l => l.id === state.look) || looks[0];
  const shown = id => look().files[ids.indexOf(id)] || files[ids.indexOf(id)];
  // The share is the one list that the stage shows and that the download, the movie and the phone's album take.
  const visible = () => state.order.filter(id => !state.drop.has(id) && !out(id));
  const slides = () => [...(state.cover && offered().some(p => p.file === state.cover) ? [state.cover] : []), ...visible().map(shown)];
  const reasons = {};
  for (const p of record.passed) reasons[p.reason] = (reasons[p.reason] || 0) + 1;
  const video = record.video && record.video.file;
  // A city the day was given of its own, apart from the trip's, which the day's pages print when it has one.
  const city = record.city && record.city !== t.city ? record.city : "";
  const said = Object.fromEntries(record.picks.map(p => [p.number, p])), ro = can ? "" : " readonly";
  // Words nobody gave the day show nothing to someone who may only look.
  const unsaid = v => can || v ? "" : " hidden";
  // A square of a page's small picture around its photograph, where the page sets it on paper.
  const square = c => {
    const [l, t, w, h] = c.rect || [0, 0, ...PAGE], side = 48, k = side / Math.min(w, h);
    return `background-image:url("${small(c.file)}");background-size:${PAGE[0] * k}px ${PAGE[1] * k}px;`
      + `background-position:${-(l + (w - side / k) / 2) * k}px ${-(t + (h - side / k) / 2) * k}px`;
  };
  const lines = record.carousel.filter(c => said[c.number]).map((c, k) => {
    const p = said[c.number];
    return `<label class="caption"><i class="thumb" style="${esc(square(c))}"></i>
      <input data-sha="${esc(p.sha256)}" data-was="${esc(p.caption || "")}" value="${esc(p.caption || "")}" placeholder="${esc(p.place || (can ? "写一句" : ""))}"
        maxlength="40" enterkeyhint="done" aria-label="第 ${k + 1} 张照片的一句"${ro}></label>`;
  }).join("");
  view.innerHTML = `<nav class="crumbs"><a href="#/trip/${esc(name)}">‹ ${esc(t.title)}</a></nav>
    <section class="studio">
      <div class="stage"><div class="frame"><div class="slides" id="slides"></div>
        <button class="nav prev" id="prev" aria-label="上一张">‹</button><button class="nav next" id="next" aria-label="下一张">›</button></div>
        <div class="under"><div class="dots" id="dots"></div><span class="counter" id="counter"></span></div>
        <div class="actions"><button id="zip"></button><button id="swap" class="light" hidden>换一张</button></div>
        <div class="acts"><button id="hide" class="small light">隐藏这一页</button><button id="exclude" class="small light">不用这张照片</button>
          <button id="withdraw" class="small light" hidden>撤回原片</button></div>
        <div class="version"><span id="whose" title="改动只存进你自己的版本，用作大家的版本以后，没有自己版本的人看到的就是它"></span>
          <button id="publish" class="small light" hidden>用作大家的版本</button><button id="reset" class="small light" hidden>还原</button></div>
        <p class="quiet note" id="note"></p></div>
      <div class="panel">
        <p class="eyebrow">${dotted(date)} ${weekday(date)} · ${record.picks.length} 张精选${record.food && record.food.photos.length ? ` · 美食 ${record.food.photos.length} 张` : ""}</p>
        <div class="words" id="words"><input id="title" class="title" data-key="title" data-was="${esc(record.title || "")}" value="${esc(record.title || "")}"
            placeholder="${can ? "给这一天起个标题" : ""}" maxlength="40" enterkeyhint="done" aria-label="这一天的标题"${ro}${unsaid(record.title)}>
          <div class="lines"><input class="line latin" data-key="latin" data-was="${esc(record.latin || "")}" value="${esc(record.latin || "")}"
              placeholder="${can ? "外文的一行" : ""}" maxlength="40" enterkeyhint="done" aria-label="外文的一行"${ro}${unsaid(record.latin)}>
            <input class="line" data-key="city" data-was="${esc(city)}" value="${esc(city)}" placeholder="${esc(t.city || "城市")}" maxlength="40"
              enterkeyhint="done" aria-label="城市"${ro}${unsaid(city)}></div>
          ${lines && (can || record.picks.some(p => p.caption)) ? `<details class="fold near"><summary>每张照片写一句<small>印在它那一页上，不写就印地名或城市</small></summary><div class="captions">${lines}</div></details>` : ""}
          <button id="retitle" class="small" hidden>保存文字，重做这一天</button></div>
        <div class="notice" id="remade"${doing(t, date) || stale(made) ? "" : " hidden"}>${doing(t, date) ? `<span>${doing(t, date) === "正在做" ? "正在重做这一天" : "这一天排队重做"}，做好以后在这里换成新的。</span>`
          : stale(made) ? `<span>${stale(made)}</span>${waits(t) || !can ? "" : `<button id="redo" class="small">重做这一天</button>`}` : ""}</div>
        <h3>封面</h3><div class="strip" id="covers"></div>
        <h3>样式</h3><div class="strip" id="looks"></div>
        <h3>页面<small>点一下隐藏或放回，按住拖动换顺序</small></h3><div class="pages" id="pages"></div>
        <h3>视频<small id="filmnote"></small></h3>
        <div class="shapes" id="shapes"><button class="small light" data-shape="3:4">小红书 3:4</button><button class="small light" data-shape="9:16">抖音 9:16</button></div>
        <video class="film" id="film" controls playsinline preload="metadata" hidden></video>
        <div class="row"><button id="filmgo" class="light"></button></div>
        ${can ? settingsFold(on, made) : ""}
        <details class="fold"><summary>为什么这样选</summary><table><tr><th>精选</th><th>时间</th><th>为什么</th></tr>
          ${record.picks.map(p => `<tr><td>#${p.number}</td><td>${esc((p.time || "").slice(11, 16))}</td><td>${esc(RULES[p.rule] || p.rule)}${p.lead ? " · 主图" : ""}</td></tr>`).join("")}</table>
          <p class="quiet">没选的 ${record.passed.length} 张：${Object.entries(reasons).map(([r, n]) => `${esc(REASONS[r] || r)} ${n}`).join("，")}</p>
          ${skipped.length ? `<p class="quiet">这一天没做的封面：${skipped.map(p => `${esc(p.name)}（${esc(skip(p.skipped))}）`).join("，")}</p>` : ""}</details>
      </div>
    </section>
    <dialog class="sheet" id="swapper"><h2>换一张<small id="swapwhat"></small></h2>
      <p class="quiet">从这一天没选的照片里挑一张，换上以后重做这一天，要一两分钟。</p>
      <div class="passed" id="passed"></div>
      <div class="row"><button id="swapgo" disabled>换上这张</button><button id="swapno" class="light">取消</button></div></dialog>`;
  const $ = id => document.getElementById(id);
  const strip = $("slides"), note = $("note");
  const at = () => Math.round(strip.scrollLeft / Math.max(1, strip.clientWidth));
  let current = 0;
  const mark = () => {
    const i = current = at(), total = strip.children.length;
    $("swap").disabled = !photo();
    $("hide").disabled = !inView() || visible().length < 2;
    $("exclude").disabled = !photo() || visible().length < 2;
    $("withdraw").disabled = !mine(photo());
    [...$("dots").children].forEach((d, k) => d.classList.toggle("on", k === i));
    $("counter").textContent = total ? `${Math.min(i + 1, total)} / ${total}` : "";
  };
  const go = i => strip.scrollTo({left: i * strip.clientWidth, behavior: "smooth"});
  function paintStage(keep) {
    const list = slides(), i = keep ? Math.min(at(), list.length - 1) : 0;
    strip.innerHTML = list.map((f, k) => `<figure class="slide"><img src="${esc(full(f))}" alt="" loading="${k < 2 ? "eager" : "lazy"}" decoding="async"></figure>`).join("");
    $("dots").innerHTML = list.map((_, k) => `<i data-i="${k}"></i>`).join("");
    strip.scrollLeft = Math.max(0, i) * strip.clientWidth;
    mark();
    label();
    note.textContent = !lives ? "" : state.look === "original" ? `原图里 ${lives} 张是实况照片，用 iPhone 上的梧桐记存进相册时会动。`
      : `这个样式里 ${lives} 张也会做成实况照片，用 iPhone 上的梧桐记存进相册时会动。`;
    paintFilm();
  }
  // The share as one movie in a shape, when there is one: the one the service made of these pictures, which it keeps for
  // each version among the last few of the shape, or the day's video for the share as the day makes it in 3:4, which
  // shows the same.
  let shape = localStorage.getItem("shape") === "9:16" ? "9:16" : "3:4";
  const same = (a, b) => a.length === b.length && a.every((f, k) => f === b[k]);
  const movie = () => {
    const made = [...(record.movies || []), ...(record.reels && record.reels[shape] ? [{...record.reels[shape], shape}] : [])]
      .find(m => m.shape === shape && same(m.pictures, slides()));
    if (made) return made;
    const own = [...(posters[0] ? [posters[0].file] : []), ...files];
    return shape === "3:4" && video && same(slides(), own) ? record.video : null;
  };
  function paintFilm() {
    const made = movie(), film = $("film");
    [...$("shapes").children].forEach(b => b.classList.toggle("on", b.dataset.shape === shape));
    $("filmnote").textContent = made ? `${Math.round(made.seconds)} 秒${made.sound ? "，带原声" : ""}` : "按这一组的顺序和样式做";
    film.classList.toggle("tall", shape === "9:16");
    if (made && film.getAttribute("src") !== full(made.file)) film.src = full(made.file);
    if (!made && film.hasAttribute("src")) { film.removeAttribute("src"); film.load(); }
    film.hidden = !made;
    $("filmgo").textContent = made ? "下载视频" : "做成视频";
    $("filmgo").hidden = !made && !can;
  }
  const label = () => { $("zip").textContent = `下载这一组 · ${slides().length} 张`; };
  // A page of the share whose photograph may be swapped for one the day passed over: the one in view, when it shows a
  // photograph of the day rather than a cover, the route card or the food page.
  // A day made before the photographs passed over carried their SHA-256 has none to swap until it is made again.
  const choosable = record.passed.filter(p => p.small && p.sha256);
  // The page in view, when it is no cover, and the photograph it shows when it is a page of one photograph of the day.
  const inView = () => visible()[at() - (slides().length - visible().length)];
  function photo() {
    const id = inView(), c = id && record.carousel[ids.indexOf(id)];
    return c && c.number != null ? id : null;
  }
  const marked = id => (out(id) ? "不用" : state.drop.has(id) ? "×" : null);
  function paintPages() {
    let n = 0;
    $("pages").innerHTML = state.order.map(id => `<button class="page${marked(id) ? " out" : ""}${out(id) ? " unused" : ""}${drag && drag.page === id ? " hole" : ""}" data-page="${esc(id)}"
      aria-pressed="${!marked(id)}" title="${out(id) ? "用回这张照片" : state.drop.has(id) ? "放回这一页" : "隐藏这一页"}"><img src="${esc(small(shown(id)))}" alt="" draggable="false">
      <b>${marked(id) || ++n}</b></button>`).join("");
  }
  // Which version the share shows, and what can be done with it.
  function whose() {
    // Made the group's by this caller, keyed as the service keys their own version, it reads as 你, and a name in
    // Chinese takes no space before 定的.
    const caller = me && (me.person ? `person-${me.person}` : `device-${me.device}`);
    const by = group && (group.by && group.by === caller ? "你" : group.name || group.device);
    $("whose").textContent = version === "mine" ? "你的版本"
      : version === "group" ? `大家的版本${by ? `（${by}${/[\u3400-\u9fff]$/.test(by) ? "" : " "}定的）` : ""}` : "自动选的";
    $("publish").hidden = !publishes || version !== "mine";
    $("reset").hidden = version !== "mine";
    $("reset").textContent = group ? "换回大家的版本" : "还原";
  }
  function paint(keep) {
    whose();
    $("covers").innerHTML = offered().map(p => `<button class="tile${state.cover === p.file ? " on" : ""}" data-cover="${esc(p.file)}"><img src="${esc(small(p.file))}" alt="" loading="lazy"><span>${esc(p.name)}</span></button>`).join("") +
      `<button class="tile${state.cover ? "" : " on"}" data-cover=""><div class="none">∅</div><span>不加封面</span></button>`;
    $("looks").innerHTML = looks.map(l => `<button class="tile${state.look === l.id ? " on" : ""}" data-look="${esc(l.id)}"><img src="${esc(small(l.files[ids.indexOf(visible()[0] || ids[0])] || l.files[0]))}" alt="" loading="lazy"><span>${esc(l.name)}</span></button>`).join("");
    paintPages();
    paintStage(keep);
  }
  // Every change is saved into the caller's own version, never the group's. Each save waits for the one before, so
  // that it names the revision that one returned. A save refused because another device of theirs saved their version
  // since takes that version in place of this one, and says so.
  let timer = null, saving = Promise.resolve(), asked = null;
  const standing = () => ({cover: state.cover, look: state.look, order: state.order, drop: [...state.drop, ...away], exclude: [...state.exclude]});
  const opened = given => {
    revision = given.revision; version = given.version; group = given.group; publishes = Boolean(given.publishes);
    whose(); remaking(given.remaking);
  };
  const theirs = async err => {
    const found = err.status === 409 && await api(`trips/${name}/days/${date}/choice`).catch(() => null);
    if (!found) { note.textContent = "没存上：" + err.message; return; }
    take(found); paint(true);
    note.textContent = "另一台设备刚存过你的这一组，这里换成了那边存的。";
  };
  const store = given => (saving = saving.then(async () => {
    try {
      opened(await send(`trips/${name}/days/${date}/choice`, "PUT", {...given, base: revision}));
      if (!note.textContent) note.textContent = "已存进你的版本，别人看到的还是大家的版本。";
    } catch (err) { await theirs(err); }
  }));
  const save = () => {
    clearTimeout(timer);
    timer = setTimeout(() => { timer = null; if (drag) save(); else store(standing()); }, 450);
  };
  // The covers made again without the photographs left out, which the service makes once it is asked, come in when made.
  function remaking(job) {
    if (!job || asked === job.id) return;
    asked = job.id;
    note.textContent = "正在做不带这张照片的封面……";
    watch(job).then(async j => {
      asked = null;
      const again = j.state === "done" && await api(`trips/${name}/days/${date}/day.private.json`).catch(() => null);
      if (!again || again.made.finished !== record.made.finished) { note.textContent = j.state === "done" ? "" : "不带这张照片的封面没做成。"; return; }
      record.remade = again.remade;
      state.cover = coverOf(state.cover);
      paint(true);
      note.textContent = "不带这张照片的封面做好了。";
    });
  }
  $("covers").onclick = e => {
    const tile = e.target.closest("[data-cover]");
    if (!tile) return;
    state.cover = tile.dataset.cover || null; paint(false); save();
  };
  $("looks").onclick = e => {
    const tile = e.target.closest("[data-look]");
    if (!tile) return;
    state.look = tile.dataset.look; paint(true); save();
    if (state.cover && at() === 0 && slides().length > 1) go(1);
  };
  strip.addEventListener("scroll", () => requestAnimationFrame(mark), {passive: true});
  $("dots").onclick = e => { if (e.target.dataset.i) go(+e.target.dataset.i); };
  $("prev").onclick = () => go(Math.max(0, at() - 1));
  $("next").onclick = () => go(Math.min(strip.children.length - 1, at() + 1));
  // Back to the group's version, or to the day as it was made when the group has none, with its movie.
  $("reset").onclick = async () => {
    clearTimeout(timer); timer = null;
    await saving;
    try {
      const found = await post(`trips/${name}/days/${date}/choice/reset`, {base: revision});
      take(found); paint(false); opened(found);
      note.textContent = found.version === "group" ? "换回了大家的版本。" : "还原成了这一天做好时的样子。";
    } catch (err) { await theirs(err); }
  };
  $("publish").onclick = async () => {
    if (timer) { clearTimeout(timer); timer = null; store(standing()); }
    await saving;
    try {
      opened(await post(`trips/${name}/days/${date}/choice/publish`, {revision}));
      note.textContent = "已用作大家的版本，没有自己版本的人打开看到的就是这一组。";
    } catch (err) { note.textContent = "没用上：" + err.message; }
  };
  $("hide").onclick = () => {
    const id = inView();
    if (!id || visible().length < 2) return;
    state.drop.add(id); paint(true); save();
  };
  $("exclude").onclick = () => {
    const id = photo();
    if (!id || visible().length < 2) return;
    for (const h of showsOf(id)) state.exclude.add(h);
    state.cover = coverOf(state.cover);
    paint(true); save();
  };
  $("shapes").onclick = e => {
    const button = e.target.closest("[data-shape]");
    if (!button) return;
    shape = button.dataset.shape; localStorage.setItem("shape", shape); paintFilm();
  };
  $("filmgo").onclick = async () => {
    const button = $("filmgo"), made = movie();
    if (made) {
      const a = document.createElement("a");
      a.href = full(made.file);
      a.download = `梧桐记-${date}-${look().name}-${shape.replace(":", "x")}.mp4`;
      a.click();
      return;
    }
    button.disabled = true; button.textContent = "正在做视频…";
    try {
      const job = await watch(await post(`trips/${name}/days/${date}/reel`, {shape, pictures: slides()}));
      if (job.state !== "done") throw new Error((job.log || "").trim().split("\n").pop() || job.error || "退出码 " + job.exit);
      const again = await api(`trips/${name}/days/${date}/day.private.json`);
      if (again.made.finished !== record.made.finished) throw new Error("这一天在服务上重做过，刷新后再试");
      record.reels = again.reels; record.movies = again.movies;
      if (!movie()) note.textContent = "这一组在做的时候又改过，再点一次“做成视频”。";
    } catch (err) { note.textContent = "视频没做成：" + err.message; }
    button.disabled = false; paintFilm();
  };
  // The photograph in view may be withdrawn from the trip, with the other files of it, by whoever sent it and by the owner.
  function mine(sha) {
    return Boolean(sha) && originals.some(f => f.sha256 === sha && (t.role === "owner" || !accounts() || f.person === me.person));
  }
  $("withdraw").hidden = !record.picks.some(p => mine(p.sha256));
  $("withdraw").onclick = async () => {
    const sha = photo(), first = originals.find(f => f.sha256 === sha);
    if (!mine(sha)) return;
    const parts = originals.filter(f => f.device === first.device && family(f.name) === family(first.name));
    if (!confirm(`从这趟旅行撤回这张照片（${parts.map(f => f.name).join("、")}）？撤回以后它就删掉了，这一天和整本书会不带它重新做。`)) return;
    // The studio goes at once, since what it shows is withheld from the moment the photograph is withdrawn.
    view.innerHTML = `<p class="quiet">正在撤回……</p>`;
    await post(`trips/${name}/files/${sha}/remove`).catch(err => alert("没撤回：" + err.message));
    route();
  };
  const swapper = $("swapper");
  let taking = null;
  $("swap").hidden = !can || !choosable.length;
  $("swap").onclick = () => {
    const page = photo();
    if (!page) return;
    taking = null;
    $("swapwhat").textContent = `第 ${at() + 1} 张`;
    $("passed").innerHTML = choosable.map(p => `<button data-id="${esc(p.sha256)}"><img src="${esc(full(p.small))}" alt="" loading="lazy">
      <span>${esc([(p.time || "").slice(11, 16), p.reason === "the day lists its own picks" ? "" : REASONS[p.reason] || p.reason].filter(Boolean).join(" · "))}</span></button>`).join("");
    $("swapgo").disabled = true;
    swapper.dataset.page = page;
    swapper.showModal();
  };
  $("passed").onclick = e => {
    const tile = e.target.closest("[data-id]");
    if (!tile) return;
    taking = tile.dataset.id;
    [...$("passed").children].forEach(b => b.classList.toggle("on", b === tile));
    $("swapgo").disabled = false;
  };
  $("swapno").onclick = () => swapper.close();
  // The day is made again with these photographs as its picks, named by their SHA-256, and the share keeps its order
  // and its pages left out, with the new photograph's page where the old one's stood.
  $("swapgo").onclick = async () => {
    const out = swapper.dataset.page, taken = taking;
    swapper.close();
    clearTimeout(timer);
    try {
      await post(`trips/${name}/days/${date}/story`, {picks: record.picks.map(p => p.sha256 === out ? taken : p.sha256), base: record.story});
      const kept = standing();
      await store({...kept, order: kept.order.map(id => (id === out ? taken : id)), drop: kept.drop.filter(id => id !== taken)});
      sessionStorage.setItem(`at:${name}/${date}`, taken);
      await build(name, date);
    } catch (err) { note.textContent = elsewhere(err) ? "这一天刚在别处改过，没换成，等它重新做好后再换。" : "没换成：" + err.message; }
  };
  $("zip").onclick = async () => {
    const button = $("zip"), list = slides();
    button.disabled = true; button.textContent = "正在打包…";
    try {
      // Every picture or none, so that no post goes out with one missing.
      const files = await Promise.all(list.map(async (f, k) => {
        const r = await fetch(full(f), {credentials: "same-origin"});
        if (r.status === 409) throw new Error("这一天在服务上重做过，刷新后再下载");
        if (!r.ok) throw new Error(`第 ${k + 1} 张没下载下来（${r.status}）`);
        return {name: `${String(k + 1).padStart(2, "0")}.jpg`, data: new Uint8Array(await r.arrayBuffer())};
      }));
      const a = document.createElement("a");
      a.href = URL.createObjectURL(zip(files));
      a.download = `梧桐记-${date}-${look().name}.zip`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    } catch (err) { note.textContent = "没打包成：" + err.message; }
    button.disabled = false; label();
  };

  // A page is dropped or kept by a tap, and moved by dragging it: at once with a mouse, after a long press on a touch screen.
  let drag = null, press = null;
  const tileAt = (x, y) => { const el = document.elementFromPoint(x, y); return el && el.closest("#pages .page"); };
  function begin(tile, x, y) {
    drag = {page: tile.dataset.page, ghost: tile.cloneNode(true)};
    drag.ghost.classList.add("ghost");
    document.body.append(drag.ghost);
    tile.classList.add("hole");
    follow(x, y);
  }
  function follow(x, y) {
    drag.ghost.style.left = x + "px"; drag.ghost.style.top = y + "px";
    const over = tileAt(x, y);
    if (over && over.dataset.page !== drag.page) {
      // The page dragged takes the place of the page under it, which moves one place towards where the dragged page was.
      // The tiles move rather than being drawn again: a touch goes on reaching the page only while the tile it began on stays in it.
      const from = state.order.indexOf(drag.page), to = state.order.indexOf(over.dataset.page);
      const tile = pagesBox.querySelector(`[data-page="${CSS.escape(drag.page)}"]`);
      state.order.splice(from, 1);
      state.order.splice(to, 0, drag.page);
      if (to > from) over.after(tile); else over.before(tile);
      let n = 0;
      for (const t of pagesBox.children) t.querySelector("b").textContent = marked(t.dataset.page) || ++n;
    }
  }
  function finish(moved) {
    if (drag) { drag.ghost.remove(); drag = null; paint(true); save(); return; }
    if (!moved && press) {
      const f = press.tile.dataset.page;
      if (out(f)) { for (const h of showsOf(f)) state.exclude.delete(h); state.cover = coverOf(state.cover); }
      else if (state.drop.has(f)) state.drop.delete(f); else if (visible().length > 1) state.drop.add(f);
      paint(true); save();
    }
  }
  const pagesBox = $("pages");
  pagesBox.addEventListener("click", e => e.preventDefault());
  pagesBox.addEventListener("keydown", e => {
    const tile = e.target.closest(".page");
    if (!tile || !["ArrowLeft", "ArrowRight"].includes(e.key)) return;
    const f = tile.dataset.page, i = state.order.indexOf(f), j = i + (e.key === "ArrowLeft" ? -1 : 1);
    if (j < 0 || j >= state.order.length) return;
    state.order.splice(i, 1); state.order.splice(j, 0, f);
    paint(true); save();
    pagesBox.querySelector(`[data-page="${CSS.escape(f)}"]`).focus();
  });
  pagesBox.addEventListener("keyup", e => {
    const tile = e.target.closest(".page");
    if (tile && (e.key === "Enter" || e.key === " ")) { press = {tile}; finish(false); press = null; pagesBox.querySelector(`[data-page="${CSS.escape(tile.dataset.page)}"]`).focus(); }
  });
  pagesBox.addEventListener("mousedown", e => {
    const tile = e.target.closest(".page");
    if (!tile || e.button !== 0) return;
    e.preventDefault();
    press = {tile, x: e.clientX, y: e.clientY, moved: false};
    const move = m => {
      if (!drag && Math.hypot(m.clientX - press.x, m.clientY - press.y) > 6) { press.moved = true; begin(press.tile, m.clientX, m.clientY); }
      else if (drag) follow(m.clientX, m.clientY);
    };
    const up = () => { removeEventListener("mousemove", move); removeEventListener("mouseup", up); finish(press.moved); press = null; };
    addEventListener("mousemove", move);
    addEventListener("mouseup", up);
  });
  pagesBox.addEventListener("touchstart", e => {
    const tile = e.target.closest(".page");
    if (!tile || e.touches.length > 1) return;
    if (drag) finish(true);
    const touch = e.touches[0];
    press = {tile, x: touch.clientX, y: touch.clientY, moved: false};
    press.timer = setTimeout(() => { if (press && !press.moved) { navigator.vibrate && navigator.vibrate(8); begin(tile, press.x, press.y); } }, 320);
  }, {passive: true});
  pagesBox.addEventListener("touchmove", e => {
    if (!press) return;
    const touch = e.touches[0];
    if (drag) { e.preventDefault(); follow(touch.clientX, touch.clientY); return; }
    if (Math.hypot(touch.clientX - press.x, touch.clientY - press.y) > 8) { press.moved = true; clearTimeout(press.timer); }
  }, {passive: false});
  const lift = e => {
    if (!press) return;
    clearTimeout(press.timer);
    if (drag || !press.moved) e.preventDefault();
    finish(press.moved);
    press = null;
  };
  pagesBox.addEventListener("touchend", lift);
  pagesBox.addEventListener("touchcancel", e => { if (press) { clearTimeout(press.timer); press.moved = true; lift(e); } });

  // The day's words: its title, its line in Latin letters, its city and a line for each photograph. Only the words
  // changed are sent, a photograph's line by its SHA-256, and the service writes them into the day's entry of the
  // story, so a key the book also reads is left as it was.
  const box = $("words"), retitle = $("retitle"), fields = [...box.querySelectorAll("[data-was]")];
  const changed = () => fields.filter(f => f.value.trim() !== f.dataset.was);
  // Words a save could not keep, as the day changed elsewhere meanwhile, stay on this device under the day and come
  // back into their fields when it is opened again, until they are saved or typed back to the day's own.
  const draft = `words:${name}/${date}`, typed = JSON.parse(sessionStorage.getItem(draft) || "null");
  for (const f of typed && can ? fields : []) {
    const value = f.dataset.sha ? (typed.captions || {})[f.dataset.sha] : typed[f.dataset.key];
    if (value === undefined || value === f.dataset.was) continue;
    f.value = value;
    f.closest("details")?.setAttribute("open", "");
  }
  retitle.hidden = !changed().length;
  box.oninput = () => {
    retitle.hidden = !changed().length;
    if (retitle.hidden) sessionStorage.removeItem(draft);
  };
  box.onkeydown = e => {
    if (e.key !== "Enter" || !e.target.matches("input")) return;
    e.preventDefault();
    if (changed().length) retitle.click(); else e.target.blur();
  };
  retitle.onclick = async () => {
    retitle.disabled = true;
    const told = {}, lines = {};
    for (const f of changed()) {
      if (f.dataset.sha) lines[f.dataset.sha] = f.value.trim(); else told[f.dataset.key] = f.value.trim();
    }
    const said = Object.keys(lines).length ? {...told, captions: lines} : told;
    try {
      await post(`trips/${name}/days/${date}/story`, {...said, base: record.story});
      sessionStorage.removeItem(draft);
      await build(name, date);
    } catch (err) {
      if (elsewhere(err)) sessionStorage.setItem(draft, JSON.stringify(said));
      note.textContent = elsewhere(err) ? "这一天刚在别处改过，你写的字还留着，等它重新做好后看一眼再存。" : "文字没存上：" + err.message;
      retitle.disabled = false;
    }
  };
  if (can) $("again").onclick = () => build(name, date);
  const redo = $("redo");
  if (redo) redo.onclick = () => build(name, date);
  // A day the service makes again replaces this one only when asked, so nothing chosen or typed meanwhile is lost.
  const wait = later => {
    const again = later.days[date];
    if (again && again.made !== made.made && !doing(later, date)) {
      $("remade").hidden = false;
      $("remade").innerHTML = `<span>这一天重新做好了。</span><button id="fresh" class="small">看新的</button>`;
      $("fresh").onclick = () => route();
    } else track(later, wait);
  };
  track(t, wait);
  paint(false);
  remaking(choice.remaking);
  if (choice.recheck) note.textContent = "之前存的页面对不上重做后的这一天，请再看一遍要哪几页。";
  else if (!retitle.hidden) note.textContent = "上次没存上的字还在这里，看一眼再存。";
  const landing = sessionStorage.getItem(`at:${name}/${date}`);
  if (landing) {
    sessionStorage.removeItem(`at:${name}/${date}`);
    const i = ids.includes(landing) ? slides().indexOf(shown(landing)) : -1;
    if (i > 0) { strip.scrollLeft = i * strip.clientWidth; mark(); }
  }
  window.onresize = () => { if (strip.isConnected) strip.scrollLeft = current * strip.clientWidth; };
}

async function build(name, date) {
  const boxes = [...document.querySelectorAll("[data-rule]")];
  localStorage.setItem("switches:" + name, JSON.stringify(Object.fromEntries(boxes.map(b => [b.dataset.rule, b.checked]))));
  const off = boxes.filter(b => !b.checked && !ASKED.includes(b.dataset.rule)).map(b => b.dataset.rule);
  const on = boxes.filter(b => b.checked && ASKED.includes(b.dataset.rule)).map(b => b.dataset.rule);
  const job = await post(`trips/${name}/days/${date}/build`, {off, on});
  await watch(job, () => route());
}

// A person's own page: their devices, a code that lets another device of theirs in, a code for an agent that may only
// send originals to one trip, and leaving the service.
async function account() {
  const [devices, list] = await Promise.all([api("devices"), api("trips")]);
  const titles = Object.fromEntries(list.map(t => [t.trip, t.title])), ours = list.filter(t => t.role !== "viewer");
  view.innerHTML = `<nav class="crumbs"><a href="#/">‹ 旅行</a></nav><h1>${esc(me.name)}</h1>
    <h2>登录着的设备</h2><table id="devices">${devices.map(d => `<tr><td>${KIND[d.kind] || esc(d.kind)}${d.this ? "（这一台）" : ""}</td>
      <td>${d.added ? dateOf(d.added) + "登录" : ""}${d.scope === "upload" ? `<br><small class="quiet">只能往“${esc(titles[d.trip] || d.trip)}”发原片，${dateOf(d.until)}以前${d.bytes ? `，已发 ${sized(d.sent)}，最多 ${sized(d.bytes)}` : ""}</small>` : ""}</td>
      <td><button class="small light" data-forget="${esc(d.name)}">${d.this ? "退出登录" : "移除"}</button></td></tr>`).join("")}</table>
    <h2>让另一台设备登录</h2><p class="quiet">在那台设备上打开梧桐记，登录时填这里给出的配对码。配对码十分钟内有效，只能用一次。</p>
    <div class="row" id="pairs"><button class="light" data-pair="browser">给另一个浏览器</button><button class="light" data-pair="phone">给 iPhone 上的梧桐记</button></div>
    <div id="paired"></div>
    ${ours.length ? `<h2>给 AI 助手的上传码</h2><p class="quiet">拿到这个码的 AI 助手或者电脑上的 <code>sycamo upload</code> 只能往你选的一趟旅行发原片，别的都看不到，到期或者发够了就失效。</p>
      <form class="box" id="agent"><label>发到哪趟旅行</label><select name="trip">${ours.map(t => `<option value="${esc(t.trip)}">${esc(t.title)}</option>`).join("")}</select>
        <div class="row numbers"><label>几天内有效</label><input name="days" type="number" min="1" max="30" value="7">
          <label>最多发多少 GB，可不填</label><input name="gb" type="number" min="0.1" step="0.1"></div>
        <div class="row"><button>生成上传码</button></div><div id="agentcode"></div></form>` : ""}
    <h2>删除账号</h2><p class="quiet">你建的旅行会整个删掉，你发到别人旅行里的原片都会撤回，你也会离开每一趟旅行。删掉以后找不回来。</p>
    <div class="row"><button id="forsake" class="light danger">删除我的账号</button></div>`;
  const $ = id => document.getElementById(id);
  // A code to type on the device to be let in, in two groups of five.
  const shown = (code, line) => `<p class="code">${code.slice(0, 5)} ${code.slice(5)}</p><p class="quiet">${line}</p>`;
  $("devices").onclick = async e => {
    const button = e.target.closest("[data-forget]"), d = button && devices.find(x => x.name === button.dataset.forget);
    if (!d || !confirm(d.this ? "在这台设备上退出登录？" : `移除这台${KIND[d.kind] || "设备"}？它马上就进不来了。`)) return;
    try {
      await post(`devices/${encodeURIComponent(d.name)}/remove`);
      if (d.this) signIn("已经退出登录。"); else route();
    } catch (err) { alert("没成：" + err.message); }
  };
  $("pairs").onclick = async e => {
    const button = e.target.closest("[data-pair]");
    if (!button) return;
    try {
      const made = await post("pairings", {kind: button.dataset.pair});
      $("paired").innerHTML = shown(made.code, `${clock(made.until)}以前，在${button.dataset.pair === "phone" ? " iPhone 上的梧桐记" : "另一个浏览器打开的梧桐记"}里登录时填这个码。`);
    } catch (err) { $("paired").textContent = "没生成：" + err.message; }
  };
  if (ours.length) $("agent").onsubmit = async e => {
    e.preventDefault();
    const f = new FormData(e.target), gb = parseFloat(f.get("gb")), days = +f.get("days");
    try {
      const made = await post("pairings", {kind: "computer", scope: "upload", trip: f.get("trip"), days, bytes: gb > 0 ? Math.round(gb * 1e9) : null});
      $("agentcode").innerHTML = shown(made.code, `把这个码和服务的地址 ${esc(location.origin)} 一起交给 AI 助手。它要在 ${clock(made.until)} 以前用上这个码，之后 ${days} 天里能往“${esc(titles[f.get("trip")])}”发原片。`);
    } catch (err) { $("agentcode").textContent = "没生成：" + err.message; }
  };
  $("forsake").onclick = async () => {
    const typed = prompt(`删除以后找不回来。确定要删，就输入你的名字“${me.name}”。`);
    if (typed === null) return;
    if (typed.trim() !== me.name.trim()) return alert("名字对不上，没有删。");
    try {
      await post("me/remove");
      me = null;
      $("who").textContent = "";
      view.innerHTML = `<div class="start"><h1>账号删掉了</h1><p class="quiet">你建的旅行和你发的原片都删掉了。谢谢你用过梧桐记。</p></div>`;
    } catch (err) { alert(err.status === 409 ? "你的一趟旅行还有任务在排队或进行中，做完以后再删。" : "没删完：" + err.message); }
  };
}

let opened = "";
async function route() {
  clearTimeout(ticking);
  const parts = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean).map(decodeURIComponent);
  try {
    if (parts[0] === "join" && parts[1]) return await join(parts[1]);
    me = await api("me");
    document.getElementById("who").innerHTML = me.person ? `<a href="#/me">${esc(me.name)}</a>` : esc(me.device);
    if (parts[0] === "trip" && parts[1]) await trip(parts[1]);
    else if (parts[0] === "day" && parts[1] && parts[2]) await day(parts[1], parts[2]);
    else if (parts[0] === "me" && accounts()) await account();
    else await trips();
    // A page drawn again in place, as when a day is made, keeps where it was read.
    if (location.hash !== opened) scrollTo(0, 0);
    opened = location.hash;
  } catch (err) {
    if (err.message !== "需要登录") view.innerHTML = `<p class="quiet">${err.status === 410 ? "这趟旅行撤回了原片，这一天正在不带它重新做，过一会儿再打开。" : "出错了：" + esc(err.message)}</p>`;
  }
}
window.addEventListener("hashchange", route);
route();
