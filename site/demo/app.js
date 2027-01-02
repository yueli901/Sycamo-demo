"use strict";
const view = document.getElementById("view");
// Where the service answers, unless the page names another place, as a static copy of the pages does.
const ROOT = document.documentElement.dataset.root || "/v1/";
// The pages' language, which lang.js set in their head.
const EN = document.documentElement.lang === "en";
const say = (zh, en) => (EN ? en : zh);
const LANGS = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ""];
// English dates as the browser's region writes them. A region whose English the browser does not know reads as the
// English of Europe, which puts the day before the month as nearly every region does, rather than as American English.
const REGION = LANGS.map(l => { try { return new Intl.Locale(l).region; } catch { return undefined; } }).find(Boolean);
const LOCALE = !REGION ? "en" : new Intl.DateTimeFormat(`en-${REGION}`).resolvedOptions().locale === "en" ? "en-150" : `en-${REGION}`;
const RULES = say({lead: "主图", cover: "封面", featured: "精选", kept: "保留", posted: "投稿中用到", chosen: "手动替换", "best of the rest": "评分最高"},
  {lead: "Lead photo", cover: "Cover", featured: "Featured", kept: "Kept", posted: "In a post", chosen: "Swapped in", "best of the rest": "Highest score"});
const REASONS = say({
  "looks like a chosen photograph": "与已选照片太相似", "its moment holds enough chosen photographs": "这个时刻已有足够的照片入选",
  "the day is full": "当天的精选照片已达上限", "its subject is not a traveller": "画面主角不是旅伴", "it shows food and no traveller": "只拍到食物，没有旅伴",
  "it shows things and no traveller": "只拍到物品，没有旅伴", "one shot with a chosen photograph": "同一镜头已有照片入选",
  "the day lists its own picks": "当天已手动选片"}, {
  "looks like a chosen photograph": "too similar to a selected photo", "its moment holds enough chosen photographs": "enough photos from this moment are already included",
  "the day is full": "the selection for this day is full", "its subject is not a traveller": "the main subject isn’t a travel companion", "it shows food and no traveller": "only food, no travel companions",
  "it shows things and no traveller": "only objects, no travel companions", "one shot with a chosen photograph": "another photo from the same shot is already included",
  "the day lists its own picks": "the photos for this day were selected manually"});
const SKIPS = [
  [/^needs (\d+) photographs, the day has (\d+)$/, say("需要 $1 张照片，当天精选了 $2 张", "photos required: $1, selected: $2")],
  [/^no photograph fits slot (\d+) without cutting a person$/, say("第 $1 个位置放哪张照片都会裁到人物", "no photo fits slot $1 without cutting through a person")],
  [/^needs (\d+) named stops, the day has (\d+)$/, say("需要 $1 个有名称的停留点，当天只有 $2 个", "named stops required: $1, available: $2")],
  [/^no photographs of different named stops fit the slots in the order they were taken$/, say("不同停留点的照片按拍摄顺序排列后，无法匹配这个版式",
    "photos from different named stops don’t fit this layout in chronological order")],
  [/^no photographs fit the slots in the order they were taken$/, say("按拍摄顺序排列后，没有一组照片适合这个版式", "no set of photos fits this layout in chronological order")],
  [/^no photograph for slot (\d+) gives its camera's settings$/, say("第 $1 个位置没有合适且带拍摄参数的照片", "no photo that fits slot $1 includes camera settings")],
  [/^the day has no words for (.+)$/, say("当天缺少这段文字（$1）", "missing text for $1")]];
const translate = (list, text) => {
  const found = list.find(([pattern]) => pattern.test(text));
  return found ? text.replace(...found) : text;
};
const skip = reason => translate(SKIPS, reason);
// What the service says when a trip, the service or a device has no room for another original.
const FULL = [[/^the trip holds as many originals as it may, (\d+)$/, "这趟旅行的原片已达上限（$1 个）"],
  [/^the trip may hold ([\d.]+) GB of originals and this one goes past it$/, "上传后会超出这趟旅行的存储上限（$1 GB）"],
  [/^the service is short of room: try again later$/, "服务器存储空间不足，请稍后再试"],
  [/^this device has sent as many bytes as it was let send$/, "这台设备的上传额度已用完"]];
// The service's refusals, which the Chinese pages show as they come, as sentences for someone reading English.
const PLAIN = [
  [/^a viewer of the trip may look at it but not change it$/, "You have view-only access to this trip."],
  [/^only the trip's owner may do that$/, "Only the trip owner can do this."],
  [/^only the person who sent a photograph or the trip's owner may change how it is developed$/,
    "Only the person who added this photo or the trip owner can change how it looks."],
  [/^only someone who may change the trip makes a version the group's$/, "Only the trip owner or a contributor can set the group version."],
  [/^you have no version of your own to make the group's$/, "Create your own version before setting it as the group version."],
  [/^your version of this share was saved on another device since: open it again$/, "You saved changes on another device. Reopen this day to see them."],
  [/^the day was made again since: open it again$/, "The highlights have been updated. Reopen this day to see them."],
  [/^the day's story changed since the version shown: open the day again once it is made again$/,
    "This day changed elsewhere. Reopen it once the new highlights are ready."],
  [/^a photograph named is no longer in the trip: open the day again$/, "A photo is no longer available. Reopen this day to continue."],
  [/^a job is running on the trip, try again when it is done$/, "This trip is still processing. Try again when it’s ready."],
  [/^a job of the trip is queued or running: try again when it is done$/, "This trip has a task in progress or in the queue. Try again when it’s finished."],
  [/^too many codes that were not codes: try again in ten minutes$/, "Too many incorrect codes. Try again in 10 minutes."],
  [/^the trip holds as many originals as it may, (\d+)$/, "This trip has reached its limit of $1 originals."],
  [/^the trip may hold ([\d.]+) GB of originals and this one goes past it$/, "This upload would exceed the trip’s $1 GB storage limit."],
  [/^the service is short of room: try again later$/, "The server is low on storage. Try again later."],
  [/^this device has sent as many bytes as it was let send$/, "This device has reached its upload limit."],
  [/^this device may only send originals to one trip$/, "This device may upload originals only to one trip."],
  [/^an original is at most 2 GB$/, "Each file must be 2 GB or smaller."],
  [/^(.+) sent another file named (.+)$/, "$1 has already uploaded a different file named $2."],
  [/^there is a trip of that name$/, "That short name is already taken."],
  [/^you have started as many trips as you may$/, "You’ve reached your trip limit."],
  [/^a trip is a-z, 0-9 and dashes, at most 40$/, "Use up to 40 lowercase letters (a–z), digits (0–9) or hyphens."],
  [/^lang is en or zh$/, "Choose English or Chinese."],
  [/^the time zone is not an IANA zone such as Europe\/Lisbon$/, "Enter a time zone in the format Region/City, such as Europe/London."],
  [/^members map short names to the names the book prints$/, "Enter each traveller as short name=name, for example a=Sam, b=Alex."],
  [/^the owner of a trip leaves it by removing it$/, "As the owner, you can only leave this trip by deleting it."],
  [/^no original of yours in the trip has that SHA-256$/, "This original belongs to someone else or is no longer in the trip."],
  [/^a photograph left the trip since this was made: it is being made again without it$/,
    "A photo is no longer shared with everyone. The highlights are being made again without it."],
  [/^prepare the trip first$/i, "Sort the trip’s photos first."],
  [/^the trip has no photographs yet$/i, "The trip has no photos yet."],
  [/^make the day first$/, "Create this day’s highlights first."],
  [/^not made yet$/, "This isn’t ready yet."],
  [/^no such trip$/, "This trip doesn’t exist or you don’t have access to it."],
  [/^no such person in the trip$/, "That person is no longer in this trip."],
  [/^no such job$/, "This task is no longer available."],
  [/^no trip of yours to send originals to by that name$/, "You can’t upload originals to a trip with that name."],
  [/^a device is at most 31 letters, digits, dots, dashes or underscores$/, "Use up to 31 letters, digits, dots, hyphens or underscores for the device name."],
  [/^a device is a letter or digit, then letters, digits, dots, dashes or underscores$/,
    "Start with a letter or digit. After that, you can also use dots, hyphens and underscores."],
  [/^frames holds the frames of the trip's clips and names no device$/, "The name “frames” is reserved for video frames. Choose another device name."],
  [/^a file needs a plain name$/, "That file name cannot be used."],
  [/^the body ended early$/, "The connection dropped during the upload. Try again."],
  [/^the body does not match its SHA-256$/, "The file was damaged during upload. Try again."],
  [/^too large$/, "This file is too large to upload."],
  [/^that token is not a device's$/, "Invalid device token."],
  [/^no such invite, or its time is up$/, "This invitation is invalid or has expired."],
  [/^no such code, or its time is up$/, "This code is invalid or has expired."],
  [/^no such invite$/, "This invitation is no longer active."],
  [/^no such request waiting$/, "This request is no longer pending."],
  [/^no such request$/, "This request is no longer available."],
  [/^role is contributor or viewer$/, "Choose Contributor or Viewer."],
  [/^this device waits for the trip's owner to answer its request$/, "The trip owner hasn’t reviewed your request yet."],
  [/^the service failed$/, "Something went wrong on the service."],
  [/^the service stopped before the job finished$/, "The service stopped before the task finished."],
  [/^outside the private network$/, "This device is outside the service’s private network."]];
const plain = text => {
  const said = String(text ?? ""), found = PLAIN.find(([pattern]) => pattern.test(said));
  if (found) return said.replace(...found);
  if (/^\d+$/.test(said)) return `The service answered with code ${said}.`;
  return said.charAt(0).toUpperCase() + said.slice(1) + (/[.!?…]$/.test(said) ? "" : ".");
};
// What the service says at a limit of a person or of the service, a word rather than a sentence, in the pages' language.
const LIMITED = say({"storage-full": "你的存储空间已用完。", "too-many-jobs": "今天可以发起的生成任务已用完，请明天再试。",
  "too-many-posts": "今天发送文字的次数已用完，请明天再试。", busy: "服务器正忙，请几分钟后再试。"},
  {"storage-full": "You’ve used all the storage your account has.", "too-many-jobs": "You’ve reached today’s limit for creating highlights, movies and books. Try again tomorrow.",
    "too-many-posts": "You’ve reached today’s limit for sending text. Try again tomorrow.", busy: "The service is busy. Try again in a few minutes."});
const limited = text => (Object.hasOwn(LIMITED, String(text)) ? LIMITED[text] : null);
// Why something failed, as the service or the browser said it.
const why = err => limited(err.message) || (EN ? plain(err.message) : err.message);
// Why a call to the service failed: as the service said, or that the connection dropped when no answer came.
const DROPPED = say("网络连接已断开", "Connection lost.");
const cause = err => (err.status ? why(err) : DROPPED);
const SWITCHES = say({travellers: ["识别旅伴", "根据标记过的人脸识别旅伴。下方部分选片规则需要这项功能。"], held: ["略过路人和静物", "精选时跳过以路人为主的照片，以及只拍了食物或物品的照片。"],
  shot: ["同一镜头只选一张", "10 秒内拍到同一组旅伴时，只选一张。"], smile: ["笑脸优先", "旅伴笑得越开心，照片得分越高。"],
  lead: ["自动选主图", "优先用旅伴都在笑的照片，或没有人物的风景照做主图。"], food: ["美食页", "把未入选的美食照拼成一页，放在组图末尾。按叙事顺序排列时，美食页排在倒数第二页。"],
  visits: ["按地点细分停留", "模型目录中有地图数据时，根据拍摄地点将一次停留细分为几段。"],
  essay: ["叙事顺序", "主图开篇，风景或暮色收尾，中间穿插不同的画面。这项实验功能默认关闭。"],
  route: ["路线卡", "在首页后加一张路线卡，标出当天的停留点，隐去住处及周边地点。"],
  looks: ["样式", "用留白、拍立得、胶片等每种样式各做一组，选一组分享。"],
  video: ["视频", "按分享顺序把封面和组图连成视频，保留实况照片和视频片段的动态画面与原声。"],
  motion: ["动态运镜", "静态照片之间淡入淡出。镜头缓缓推向旅途中多次出镜的人，若画面中没有这些人，则从中心向外拉远。"],
  live: ["实况照片", "把含照片的页面做成实况照片，保留原有动态，或沿用视频中的运镜效果。在 iPhone 上保存其他样式时，也会生成实况照片。"]}, {
  travellers: ["Recognise travel companions", "Uses the faces someone has marked to recognise your travel companions. Some of the options below need it."],
  held: ["Skip bystanders and still life", "Skips photos whose main subject is a stranger, or that show mostly food or objects, when no travel companion’s face is in them."],
  shot: ["One photo per shot", "Keeps one photo of the same travel companions taken within 10 seconds."], smile: ["Favour smiles", "The happier your travel companions look, the higher a photo scores."],
  lead: ["Choose a lead photo", "Picks a photo where every travel companion in it is smiling, or a view with no one in it, to lead the covers."],
  food: ["Food page", "Puts the food photos that were not picked on one page at the end of the carousel. In story order, that page comes just before the closing photo."],
  visits: ["Split stops into visits", "When the model folder holds map data, splits each stop into visits by where its photos were taken."],
  essay: ["Story order", "Opens with the lead photo, makes each photo differ most from the one before and ends with a view or a photo at dusk. This experimental option is off by default."],
  route: ["Route card", "Adds a card after the first page that draws the day’s stops. The card leaves out where you stay and the places near it."],
  looks: ["Looks", "Draws the carousel in every look, such as White space, Instant and Film, so you can choose one to share."],
  video: ["Movie", "Joins the cover and the carousel into one movie in sharing order. Live Photos and video clips move and keep their sound."],
  motion: ["Motion", "In the movie, still photos fade into each other and slowly zoom in on people who appear throughout the trip, or zoom out from the centre when none are in them."],
  live: ["Live Photos", "Turns each page with a photo into a Live Photo that plays the photo’s own motion or its slow move from the movie. Other looks also become Live Photos when you save them on iPhone."]});
const ASKED = ["essay"];
// The size of a picture of the share, in which a page of the carousel gives the place of its photograph.
const PAGE = [1440, 1920];
const WEEK = "日一二三四五六";
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
const weekday = d => "周" + WEEK[new Date(d + "T12:00:00").getDay()];
const dotted = d => d.slice(5).replace("-", ".");
// A day's date, which is a date of the calendar: read in English at its midnight in UTC, so that no zone moves it a day.
const dated = d => (EN ? new Date(d + "T00:00:00Z").toLocaleDateString(LOCALE, {weekday: "short", day: "numeric", month: "short", timeZone: "UTC"})
  : `${dotted(d)} ${weekday(d)}`);
const sized = n => n >= 1e9 ? (n / 1e9).toFixed(1) + " GB" : n >= 1e6 ? (n / 1e6).toFixed(1) + " MB" : Math.max(1, Math.round(n / 1e3)) + " KB";
const dateOf = iso => { const d = new Date(iso); return EN ? d.toLocaleDateString(LOCALE, {day: "numeric", month: "short"}).replace(" ", "\u00a0") : `${d.getMonth() + 1}月${d.getDate()}日`; };
const clock = iso => (EN ? new Date(iso).toLocaleTimeString(LOCALE, {hour: "numeric", minute: "2-digit"}) : new Date(iso).toTimeString().slice(0, 5));
// A count in English with its noun, one or more of it.
const many = (n, one, more = one + "s") => `${n} ${n === 1 ? one : more}`;
// The name of a look or a cover in the pages' language, the Chinese one where a day made before English names has none.
const named = x => (EN && x.name_en) || x.name;
// Who calls, as the service says: a device of a household, or with accounts a person, their device and what it may do.
let me = null;
const accounts = () => Boolean(me && me.person);
const ROLE = say({owner: "发起人", contributor: "参与者", viewer: "观看者"}, {owner: "Trip owner", contributor: "Contributor", viewer: "Viewer"});
const KIND = say({browser: "浏览器", phone: "手机", computer: "电脑"}, {browser: "Browser", phone: "Phone", computer: "Computer"});
// A pairing code, ten of the capitals and digits that no one takes for one another.
const PAIRED = /^[A-HJKMNP-Z2-9]{10}$/;
// A trip's join code, six digits that its organiser shows, and the digits typed, full-width ones too, without gaps.
const SIX = /^[0-9]{6}$/;
const digitsOf = s => String(s ?? "").normalize("NFKC").replace(/[\s\u2010-\u2015-]/g, "");
// Six boxes over one real field, as the phone shows a code: the field keeps a code's autofill from a message, a paste
// with a space or a dash in it and what a screen reader says, while the boxes show each digit and where the next goes.
const boxes = field => `<div class="boxes"><input class="digits" inputmode="numeric" maxlength="13" spellcheck="false" ${field}>${"<span aria-hidden=\"true\"></span>".repeat(6)}</div>`;
// Shows the digits of input in its boxes, and once six are in and they are new, calls full.
function boxed(input, full) {
  const cells = [...input.parentElement.querySelectorAll("span")];
  let sent = "";
  const show = () => {
    const digits = digitsOf(input.value).replace(/\D/g, "").slice(0, 6), at = document.activeElement === input;
    if (input.value !== digits) input.value = digits;
    cells.forEach((cell, i) => { cell.textContent = digits[i] || ""; cell.classList.toggle("at", at && i === Math.min(digits.length, 5)); });
    if (full && digits.length === 6 && digits !== sent) { sent = digits; full(); }
    if (digits.length < 6) sent = "";
  };
  ["input", "focus", "blur"].forEach(kind => input.addEventListener(kind, show));
  show();
}

// The switch to the other language, which this browser remembers until the switch brings back the browser's own
// language, which the pages then follow again, as lang.js reads it.
(() => {
  const other = document.getElementById("lang");
  other.textContent = say("English", "中文");
  other.lang = say("en", "zh-CN");
  other.hidden = false;
  const own = LANGS.map(l => { const first = String(l).toLowerCase().split(/[-_]/)[0]; return first === "yue" ? "zh" : first; })
    .find(l => l === "zh" || l === "en") || "en";
  // A link's ?lang= is followed over what the browser remembers, so it changes with the switch, as it does where the
  // browser remembers nothing, and goes with a choice the browser forgets.
  other.onclick = () => {
    const next = say("en", "zh"), at = new URL(location.href);
    let kept = true;
    try { next === own ? localStorage.removeItem("lang") : localStorage.setItem("lang", next); } catch { kept = false; }
    if (next === own && kept) at.searchParams.delete("lang");
    else if (!kept || at.searchParams.has("lang")) at.searchParams.set("lang", next);
    history.replaceState(null, "", at);
    location.reload();
  };
})();

// The canvas is made here rather than in the markup, since the service's page and the website's demo each have
// markup of their own.
const D = 480, EASE = "cubic-bezier(.22,.8,.24,1)";
const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const byId = id => document.getElementById(id);
const topbar = document.querySelector("header");
const crumb = Object.assign(document.createElement("nav"), {id: "crumb", className: "crumb"});
crumb.setAttribute("aria-label", say("返回上一级", "Up one level"));
topbar.querySelector(".brand").after(crumb);
const [TIMELY, PLACED] = say(["时间", "地点"], ["Time", "Place"]);
const lenses = Object.assign(document.createElement("div"), {id: "lenses", className: "lenses", hidden: true});
lenses.setAttribute("role", "group");
lenses.setAttribute("aria-label", say("按时间或地点查看", "See by time or by place"));
lenses.innerHTML = `<button type="button" data-lens="time">${TIMELY}</button><button type="button" data-lens="place">${PLACED}</button>`;
topbar.querySelector(".end").before(lenses);
const journal = Object.assign(document.createElement("div"), {id: "journal"});
view.before(journal);
journal.innerHTML = `<div id="grip"><button type="button" class="handle" aria-label="${say("切换时间与地点", "Switch between Time and Place")}"></button><p id="fit"></p></div>`;
journal.append(view);
const ADD = say("添加", "Add"), MAKE = say("制作", "Make"), CLOSE = say("关闭", "Close"), UNDERWAY = say("进行中", "Under way");
const dock = Object.assign(document.createElement("div"), {id: "dock", className: "dock", hidden: true});
dock.innerHTML = `<button type="button" id="dockway"><span class="pie"></span><span class="count"></span></button><span class="sep"></span><button type="button" id="dockadd" class="plus" aria-label="${ADD}"><span aria-hidden="true">+</span></button><span class="sep"></span><button type="button" id="dockmake">${MAKE}</button>`;
const atlas = Object.assign(document.createElement("section"), {id: "atlas"});
atlas.setAttribute("aria-label", say("地图", "Map"));
atlas.innerHTML = `<svg aria-hidden="true"><g class="world"><path class="land"/><path class="lake"/><path class="river"/><path class="river minor"/><path class="coast"/></g><path class="order"/><path class="walk"/></svg><div class="pins"></div><div class="far"></div><div class="scale" hidden><i></i><span></span></div>`;
journal.after(dock, atlas);
new ResizeObserver(() => document.documentElement.style.setProperty("--bar", topbar.offsetHeight + "px")).observe(topbar);

let lens = sessionStorage.getItem("lens") === "place" ? "place" : "time";
function lensed() {
  document.documentElement.dataset.lens = lens;
  for (const b of lenses.children) b.setAttribute("aria-pressed", String(b.dataset.lens === lens));
}
lensed();
function flip(next) {
  if (next === lens) return;
  const before = journal.getBoundingClientRect();
  lens = next;
  sessionStorage.setItem("lens", lens);
  lensed();
  if (!document.body.hasAttribute("data-mapped")) return;
  const after = journal.getBoundingClientRect();
  if (!still()) journal.animate([{transform: `translate(${before.left - after.left}px, ${before.top - after.top}px)`}, {transform: "none"}], {duration: D, easing: EASE});
  refit();
}
lenses.onclick = e => { const b = e.target.closest("[data-lens]"); if (b) flip(b.dataset.lens); };
const handle = journal.querySelector(".handle");
handle.onclick = () => { if (handle.dragged) handle.dragged = false; else flip(lens === "place" ? "time" : "place"); };
handle.onpointerdown = e => {
  const from = e.clientY;
  handle.setPointerCapture(e.pointerId);
  handle.onpointerup = u => {
    handle.onpointerup = null;
    if (Math.abs(u.clientY - from) < 30) return;
    handle.dragged = true;
    flip(u.clientY > from ? "place" : "time");
  };
};

// A place the service holds back, as one near where someone stays, never comes, and a stop a day lists as hidden is
// never drawn, even when the record still gives its centre.
const Q = 262144, EDGE = 85.0511287798;
const unit = ([lat, lon]) => {
  const f = Math.max(-EDGE, Math.min(EDGE, lat)) * Math.PI / 180;
  return [(lon + 180) / 360 * Q, (1 - Math.log(Math.tan(Math.PI / 4 + f / 2)) / Math.PI) / 2 * Q];
};
const latOf = y => Math.atan(Math.sinh(Math.PI * (1 - 2 * y / Q))) * 180 / Math.PI;
const perUnit = y => 40075016.686 * Math.cos(latOf(y) * Math.PI / 180) / Q;
const apart = ([a, b], [c, d]) => {
  const r = Math.PI / 180, h = Math.sin((c - a) * r / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin((d - b) * r / 2) ** 2;
  return 12742000 * Math.asin(Math.min(1, Math.sqrt(h)));
};
const placeable = c => Array.isArray(c) && c.length === 2 && c.every(Number.isFinite);
const kms = m => (m < 10000 ? (m / 1000).toFixed(1).replace(/\.0$/, "") : Math.round(m / 1000).toLocaleString(EN ? LOCALE : "zh-CN"));
const spanned = m => (m < 1000 ? say(`${Math.max(10, Math.round(m / 10) * 10)} 米`, `${Math.max(10, Math.round(m / 10) * 10)} m`) : say(`${kms(m)} 公里`, `${kms(m)} km`));
const widest = places => places.reduce((most, a) => Math.max(most, ...places.map(b => apart(a, b))), 0);
const svg = atlas.querySelector("svg"), worldG = svg.querySelector(".world"), pinsBox = atlas.querySelector(".pins"), farBox = atlas.querySelector(".far");
const ruler = atlas.querySelector(".scale");
// The coastline: the land's outline but for the edges the projection cut it along, at the antimeridian and the foot of
// the world.
const shore = rings => rings.map(r => {
  let x = r[0], y = r[1], d = "", on = false;
  for (let k = 2; k + 1 < r.length; k += 2) {
    const nx = x + r[k], ny = y + r[k + 1];
    if ((x === nx && (x <= 1 || x >= Q - 1)) || (y === ny && y >= Q - 1)) on = false;
    else { d += on ? ` ${r[k]} ${r[k + 1]}` : `M${x} ${y}l${r[k]} ${r[k + 1]}`; on = true; }
    x = nx; y = ny;
  }
  return d;
}).join("");
let world = null, cam = null, gliding = 0, shown = null;
function readWorld() {
  world ||= Promise.all(["land", "lakes", "rivers"].map(f => fetch(new URL(`atlas/${f}.json`, document.baseURI))
    .then(r => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))))
    .then(([land, lakes, rivers]) => {
      const rings = list => list.filter(r => r.length >= 6).map(r => `M${r[0]} ${r[1]}l${r.slice(2).join(" ")}z`).join("");
      const lines = list => list.filter(r => r.length >= 5).map(r => `M${r[1]} ${r[2]}l${r.slice(3).join(" ")}`).join("");
      const [ground, water, major, minor, coast] = worldG.children;
      ground.setAttribute("d", rings(land.rings));
      water.setAttribute("d", rings(lakes.rings));
      major.setAttribute("d", lines(rivers.lines.filter(r => r[0] <= 5)));
      minor.setAttribute("d", lines(rivers.lines.filter(r => r[0] > 5)));
      coast.setAttribute("d", shore(land.rings));
    }, err => { world = null; throw err; });
  return world;
}
function room() {
  const w = atlas.clientWidth || innerWidth, h = atlas.clientHeight || innerHeight, side = Math.min(80, w * .14);
  const over = innerWidth < 1024 && lens === "place" ? journal.offsetHeight : 0, top = topbar.offsetHeight + 84;
  return {left: side, right: Math.max(side + 80, w - side - Math.min(70, w * .12)), top, bottom: Math.max(top + 80, h - Math.max(over + 40, 112))};
}
function aim(units, least) {
  const a = room(), xs = units.map(u => u[0]), ys = units.map(u => u[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const span = least / perUnit(cy), s = Math.min((a.right - a.left) / Math.max(x1 - x0, span), (a.bottom - a.top) / Math.max(y1 - y0, span));
  return {s, x: (a.left + a.right) / 2 - cx * s, y: (a.top + a.bottom) / 2 - cy * s};
}
const eased = p => {
  let t = p;
  for (let k = 0; k < 8; k++) {
    const x = 3 * .22 * t * (1 - t) ** 2 + 3 * .24 * t * t * (1 - t) + t ** 3 - p, slope = 3 * .22 * (1 - t) ** 2 + 6 * .02 * t * (1 - t) + 3 * .76 * t * t;
    if (Math.abs(x) < 1e-5 || slope < 1e-6) break;
    t = Math.min(1, Math.max(0, t - x / slope));
  }
  return 3 * .8 * t * (1 - t) ** 2 + 3 * t * t * (1 - t) + t ** 3;
};
// The scale moves on a log scale, so a zoom from the world down to a street keeps an even pace.
function glide(to, now) {
  cancelAnimationFrame(gliding);
  if (now || !cam || still()) { cam = to; draw(); return; }
  const from = cam, a = room(), c = [(a.left + a.right) / 2, (a.top + a.bottom) / 2], at = k => [(c[0] - k.x) / k.s, (c[1] - k.y) / k.s];
  const f = at(from), g = at(to), begun = performance.now();
  const step = time => {
    const p = Math.min(1, (time - begun) / D), e = eased(p), s = from.s * (to.s / from.s) ** e;
    const w = Math.abs(to.s - from.s) < 1e-9 ? e : (1 - from.s / s) / (1 - from.s / to.s), u = [f[0] + (g[0] - f[0]) * w, f[1] + (g[1] - f[1]) * w];
    cam = p < 1 ? {s, x: c[0] - u[0] * s, y: c[1] - u[1] * s} : to;
    draw();
    if (p < 1) gliding = requestAnimationFrame(step);
  };
  gliding = requestAnimationFrame(step);
}
const curve = pts => pts.slice(0, -1).reduce((d, b, i) => {
  const a = pts[i - 1] || b, c = pts[i + 1], e = pts[i + 2] || c, n = v => v.toFixed(1);
  return d + `C${n(b[0] + (c[0] - a[0]) / 6)} ${n(b[1] + (c[1] - a[1]) / 6)} ${n(c[0] - (e[0] - b[0]) / 6)} ${n(c[1] - (e[1] - b[1]) / 6)} ${n(c[0])} ${n(c[1])}`;
}, `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`);
const NICE = [10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000, 100000];
function draw() {
  if (!cam || !shown) return;
  const {s, x, y} = cam, at = u => [u[0] * s + x, u[1] * s + y], a = room();
  worldG.setAttribute("transform", `matrix(${s} 0 0 ${s} ${x} ${y})`);
  worldG.children[2].setAttribute("visibility", s * Q > 6000 ? "visible" : "hidden");
  worldG.children[3].setAttribute("visibility", s * Q > 60000 ? "visible" : "hidden");
  // An earlier pin matters more, the latest trip or the first day, so a later name that would cover it shows only
  // when pointed at.
  const W = atlas.clientWidth, taken = [], meets = (r, o) => r[0] < o[2] && o[0] < r[2] && r[1] < o[3] && o[1] < r[3];
  for (const p of shown.pins) {
    const [px, py] = at(p.u), qx = px + (p.dx || 0), qy = py + (p.dy || 0);
    p.el.style.transform = `translate(${qx.toFixed(1)}px, ${qy.toFixed(1)}px)`;
    p.q = [qx, qy];
    p.box = p.src ? [qx - 27, qy - 66, qx + 27, qy - 12] : [qx - 5, qy - 5, qx + 5, qy + 5];
  }
  shown.pins.forEach((p, i) => {
    if (p.kind === "moment") return;
    const [qx, qy] = p.q, w = p.lw, h = p.lh, before = shown.pins.slice(0, i);
    const right = [qx + 34, qy - 54, qx + 34 + w, qy - 54 + h], left = [qx - 34 - w, qy - 54, qx - 34, qy - 54 + h];
    const free = r => r[0] >= 4 && r[2] <= W - 4 && !taken.some(o => meets(r, o)) && !before.some(o => meets(r, o.box));
    const side = free(right) ? right : free(left) ? left : null;
    p.el.classList.toggle("left", side === left);
    p.el.classList.toggle("mute", !side);
    if (side) taken.push(side);
  });
  const line = (shown.line || []).map(at);
  svg.querySelector(".order").setAttribute("d", shown.kind === "trip" && line.length > 1 ? curve(line) : "");
  svg.querySelector(".walk").setAttribute("d", shown.kind === "day" && line.length > 1 ? curve(line) : "");
  ruler.hidden = shown.kind !== "day";
  if (!ruler.hidden) {
    const across = perUnit(((a.top + a.bottom) / 2 - y) / s) / s, length = NICE.find(n => n / across >= 56) || NICE.at(-1);
    ruler.firstChild.style.width = Math.round(length / across) + "px";
    ruler.lastChild.textContent = spanned(length);
    ruler.style.transform = `translate(${Math.round(a.left)}px, ${Math.round(a.bottom + 14)}px)`;
  }
  const c = [(a.left + a.right) / 2, (a.top + a.bottom) / 2], waiting = [];
  for (const f of shown.far || []) {
    const [px, py] = at(f.u), dx = px - c[0], dy = py - c[1], w = f.el.offsetWidth, h = f.el.offsetHeight;
    const l = 8 + w / 2, r = Math.max(l, W - 8 - w / 2), t = topbar.offsetHeight + 8 + h / 2, b = Math.max(t, a.bottom + 40 - h / 2);
    const k = Math.min(dx > 0 ? (r - c[0]) / dx : dx < 0 ? (l - c[0]) / dx : Infinity, dy > 0 ? (b - c[1]) / dy : dy < 0 ? (t - c[1]) / dy : Infinity);
    const box = [Math.max(l, Math.min(r, c[0] + dx * k)) - w / 2, Math.max(t, Math.min(b, c[1] + dy * k)) - h / 2];
    for (const o of waiting.sort((m, n) => m[1] - n[1])) if (box[0] < o[0] + o[2] + 6 && o[0] < box[0] + w + 6 && box[1] < o[1] + o[3] + 6 && o[1] < box[1] + h + 6) box[1] = o[1] + o[3] + 6;
    waiting.push([box[0], box[1], w, h]);
    f.el.style.transform = `translate(${Math.round(box[0])}px, ${Math.round(box[1])}px)`;
  }
}
function chart(spec, again) {
  shown = spec;
  pinsBox.innerHTML = spec.pins.map(p => `<a class="pin${p.kind ? " " + p.kind : ""}" href="${p.href}" aria-label="${esc(p.name)}">${p.src
    ? `<img class="thumb" src="${esc(p.src)}" alt="" data-fly="${esc(p.key)}" decoding="async">` : ""}<span class="stem"></span>${p.count > 1 ? `<span class="n">${p.count}</span>` : ""}<span class="lab">${esc(p.label)}${p.small
    ? `<small>${esc(p.small)}</small>` : ""}</span></a>`).join("");
  spec.pins.forEach((p, i) => {
    p.el = pinsBox.children[i];
    p.el.style.setProperty("--z", spec.pins.length - i);
    if (p.open) p.el.onclick = e => { e.preventDefault(); p.open(); };
    const lab = p.el.querySelector(".lab");
    [p.lw, p.lh] = [lab.offsetWidth, lab.offsetHeight];
  });
  farBox.innerHTML = (spec.far || []).map((f, i) => `<button type="button" class="chip" data-far="${i}">${f.src ? `<img src="${esc(f.src)}" alt="">` : ""}<span>${esc(f.name)}<small>${esc(say(`相距 ${spanned(f.gap)}`,
    `${spanned(f.gap)} away`))}</small></span></button>`).join("");
  (spec.far || []).forEach((f, i) => { f.el = farBox.children[i]; });
  byId("fit").textContent = spec.note;
  readWorld().catch(() => {});
  glide(aim(spec.pins.map(p => p.u), spec.least), again);
  if (!again && !still()) {
    spec.pins.forEach((p, i) => [...p.el.children].forEach(part => part.animate([{scale: ".9", opacity: 0}, {}],
      {duration: 260, delay: Math.min(i, 6) * 20, easing: EASE, fill: "backwards"})));
  }
}
farBox.onclick = e => { const chip = e.target.closest("[data-far]"); if (chip && shown && shown.onfar) shown.onfar(shown.far[+chip.dataset.far]); };
const refit = () => { if (shown && document.body.hasAttribute("data-mapped")) glide(aim(shown.pins.map(p => p.u), shown.least)); };
addEventListener("resize", () => { if (shown && document.body.hasAttribute("data-mapped")) glide(aim(shown.pins.map(p => p.u), shown.least), true); });

let level = {level: ""};
const UP_TRIPS = say("‹ 旅行", "‹ Trips");
const arrivals = (a, n) => say(`已收到 ${a} / ${n} 个原片`, `${a} of ${n} originals arrived`);
function docked([a, n]) {
  const way = byId("dockway");
  way.querySelector(".pie").style.setProperty("--share", n ? (a / n).toFixed(4) : "0");
  way.querySelector(".count").textContent = a < n ? `${a}/${n}` : String(n);
  way.setAttribute("aria-label", arrivals(a, n));
}
function canvas(at) {
  level = at;
  document.body.dataset.level = at.level;
  crumb.innerHTML = at.up ? `<a href="${at.up[0]}"><span>${at.up[1]}</span></a>` : "";
  dock.hidden = !at.arrived;
  if (at.arrived) {
    docked(at.arrived);
    byId("dockadd").hidden = !at.add;
    byId("dockmake").hidden = !at.make;
  }
  const mapped = Boolean(at.map && at.map.pins.length);
  document.body.toggleAttribute("data-mapped", mapped);
  lenses.hidden = !mapped;
  if (mapped) chart(at.map, at.again);
  else { shown = null; byId("fit").textContent = ""; }
}
// + at a day opens the trip's Add sheet and Make at a moment the day's, once the level that holds it is drawn.
let wanted = null;
dock.onclick = e => {
  const b = e.target.closest("button"), box = b && byId({dockway: "waysheet", dockadd: "addsheet", dockmake: "makesheet"}[b.id]);
  if (box) return rise(box, b);
  const there = b && {dockadd: level.adds, dockmake: level.makes}[b.id];
  if (there) { wanted = {dockadd: "addsheet", dockmake: "makesheet"}[b.id]; location.hash = there; }
};
// The policy refuses style attributes, so a pie's share goes in through its custom property once it is drawn.
const shares = box => box.querySelectorAll(".pie[data-share]").forEach(p => p.style.setProperty("--share", p.dataset.share));

// A sheet sends "sheet" as it opens and closes, which is when the people and the settings in it are read again.
const sheet = (id, title, body) => `<dialog class="sheet" id="${id}" aria-labelledby="${id}-title"><div class="top"><button type="button" class="shut" data-shut aria-label="${CLOSE}">✕</button>
  <h2 id="${id}-title">${title}</h2></div>${body}</dialog>`;
function rise(box, from, again = false) {
  if (!box || box.open) return;
  box.from = from || document.activeElement;
  box.classList.toggle("again", again);
  box.showModal();
  box.dispatchEvent(new Event("sheet"));
}
function sink(box) {
  if (!box || !box.open || box.sinking) return;
  box.sinking = true;
  const gone = () => { box.sinking = false; if (box.open) box.close(); };
  const moved = still() ? box.animate([{opacity: 1}, {opacity: 0}], {duration: 200})
    : box.animate([{transform: "none"}, {transform: "translateY(100%)"}], {duration: 300, easing: "cubic-bezier(.4,0,.8,.4)"});
  moved.onfinish = gone;
}
document.addEventListener("click", e => {
  const shut = e.target.closest("[data-shut]"), opens = e.target.closest("[data-sheet]"), scope = e.target.closest("[data-scope]");
  if (shut) return sink(shut.closest("dialog"));
  if (opens) return rise(byId(opens.dataset.sheet), opens);
  if (scope) {
    const box = scope.closest("dialog");
    for (const b of box.querySelectorAll("[data-scope]")) b.setAttribute("aria-pressed", String(b === scope));
    for (const pane of box.querySelectorAll("[data-scoped]")) pane.hidden = pane.dataset.scoped !== scope.dataset.scope;
    return;
  }
  if (e.target.matches("dialog.sheet[open]:not(#swapper)")) {
    const r = e.target.getBoundingClientRect();
    if (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right) sink(e.target);
  }
});
document.addEventListener("cancel", e => { if (e.target.matches("dialog.sheet:not(#swapper)")) { e.preventDefault(); sink(e.target); } }, true);
document.addEventListener("close", e => {
  const box = e.target;
  if (!box.matches || !box.matches("dialog.sheet")) return;
  box.classList.remove("again");
  box.dispatchEvent(new Event("sheet"));
  if (box.from && box.from.isConnected && box.from !== document.body) box.from.focus({preventScroll: true});
  if (box.id === "settingssheet" && location.hash === "#/me") { history.replaceState(null, "", "#/"); opened = "#/"; }
}, true);
// The mark links to the trips for pages without a canvas, and opens the settings where a level has them.
topbar.querySelector(".brand").addEventListener("click", e => {
  const box = byId("settingssheet");
  if (box) { e.preventDefault(); rise(box, e.currentTarget); }
});
byId("who").addEventListener("click", e => {
  const box = byId("settingssheet"), link = e.target.closest("a");
  if (box && link) { e.preventDefault(); rise(box, link); }
});
addEventListener("keydown", e => {
  if (e.defaultPrevented || document.querySelector("dialog[open]")) return;
  const field = e.target.closest && e.target.closest("input, select, textarea");
  if (e.key === "Escape") {
    if (field) return field.blur();
    const up = crumb.querySelector("a");
    if (up) { e.preventDefault(); up.click(); }
    return;
  }
  if (!field && document.body.dataset.level === "photo" && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
    const next = view.querySelector(`[data-step="${e.key === "ArrowLeft" ? "prev" : "next"}"]`);
    if (next) { e.preventDefault(); next.click(); }
  }
});

// The hash change that opens a level does not say what was tapped, so the click before it is kept.
let tapped = null, finishFlight;
document.addEventListener("click", e => { tapped = e.target.closest("a, button"); }, true);
function takeoff() {
  const from = tapped;
  tapped = null;
  if (still()) return null;
  const down = from && from.isConnected && !crumb.contains(from) ? (from.matches("img[data-fly]") ? from : from.querySelector("img[data-fly]")) : null;
  const img = down || [...view.querySelectorAll("img[data-head]")].find(i => i.getClientRects().length);
  if (!img || !img.complete || !img.naturalWidth) return null;
  const r = img.getBoundingClientRect();
  if (r.width < 8 || r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) return null;
  const style = getComputedStyle(img);
  return {img, r, radius: style.borderTopLeftRadius, fit: style.objectFit, key: img.dataset.fly, down: Boolean(down)};
}
function land(f) {
  if (!f || still()) return;
  const seen = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth; };
  const to = [...view.querySelectorAll(f.down ? "img[data-head]" : "img[data-fly]")].find(i => i.dataset.fly === f.key && seen(i));
  if (!to) return;
  // Use the decoded print from the outgoing page. A map pin can still belong to the live atlas.
  const ghost = f.img.isConnected ? f.img.cloneNode() : f.img;
  const w = f.img.naturalWidth, h = f.img.naturalHeight;
  if (!w || !h) return;
  const pose = (r, radius, fit) => {
    const s = (fit === "contain" ? Math.min : Math.max)(r.width / w, r.height / h);
    const x = (r.width - w * s) / 2, y = (r.height - h * s) / 2;
    return {transform: `translate(${r.left + x}px, ${r.top + y}px) scale(${s})`,
      clipPath: `inset(${Math.max(0, -y / s)}px ${Math.max(0, -x / s)}px round ${parseFloat(radius) / s}px)`};
  };
  const style = getComputedStyle(to);
  const start = pose(f.r, f.radius, f.fit), end = pose(to.getBoundingClientRect(), style.borderTopLeftRadius, style.objectFit);
  ghost.className = "flight";
  ghost.alt = "";
  ghost.removeAttribute("data-head");
  ghost.removeAttribute("data-fly");
  for (const effect of ghost.getAnimations()) effect.cancel();
  document.body.append(ghost);
  const motion = ghost.animate([start, end], {duration: 360, easing: EASE, fill: "both"});
  const reveal = to.animate([{opacity: 0}, {}], {delay: 220, duration: 140, fill: "backwards"});
  let timer;
  const done = () => {
    if (finishFlight !== done) return;
    clearTimeout(timer);
    removeEventListener("scroll", done, true);
    removeEventListener("resize", done);
    motion.cancel();
    reveal.cancel();
    ghost.remove();
    finishFlight = null;
  };
  finishFlight = done;
  motion.onfinish = () => {
    if (finishFlight !== done) return;
    // A small cover may arrive well before the full page. Never leave it floating over a scroll.
    addEventListener("scroll", done, true);
    addEventListener("resize", done);
    timer = setTimeout(done, 1200);
    const fade = () => {
      if (finishFlight === done) ghost.animate([{opacity: 1}, {opacity: 0}], {duration: 90, fill: "forwards"}).onfinish = done;
    };
    if (to.complete || !to.decode) fade();
    else to.decode().then(fade, done);
  };
  return to;
}
function unfold(target) {
  if (still()) return;
  const units = [...view.querySelectorAll(".lede, .card, .stack, .item, .viewer, .studio, .start, .ways")]
    .filter(u => !u.closest("dialog") && !(target && u.contains(target)) && u.getClientRects().length).slice(0, 12);
  units.forEach((u, i) => u.animate([{opacity: 0, transform: "translateY(7px)"}, {opacity: 1, transform: "none"}],
    {duration: 260, delay: Math.min(i, 6) * 18, easing: EASE, fill: "backwards"}));
}

const NOTICED = say("隐私说明", "Privacy notice");
const SETTINGS = say("设置与隐私", "Settings and privacy");
function settings(extra = "") {
  return sheet("settingssheet", SETTINGS, `${accounts() ? `<div id="account"><p class="quiet" role="status">${say("正在加载账号…", "Loading account…")}</p></div>` : ""}
    <div class="row"><button type="button" class="light small" data-sheet="privacysheet">${NOTICED}</button>${me?.operator
      ? `<a class="button light small" href="#/reports">${say("审核举报", "Review reports")}</a>` : ""}</div>${extra}`)
    + sheet("privacysheet", NOTICED, `<div class="promise">
      <p><b>${say("不用外部 AI", "No outside AI")}</b> ${say("照片和文字都不发给 AI 公司，也不交给大语言模型，所有处理都在运行梧桐记的服务器上完成。",
        "No photograph or word goes to an AI company or a large language model. The work is done on the server that runs Sycamo.")}</p>
      <p><b>${say("不卖，不外传", "Not sold or passed on")}</b> ${say("你发来的东西不卖、不交给别人用，也不拿去训练 AI 模型。", "Nothing you send is sold or given to anyone else to use, and none of it trains an AI model.")}</p></div>
    <p class="quiet" id="privacy"></p>`);
}
function settle() {
  const box = byId("settingssheet"), told = byId("privacysheet");
  if (box && accounts()) {
    const mine = () => account(byId("account")).catch(err => {
      if (err.message !== SIGNED_OUT && byId("account")) failure(byId("account"), say(`无法加载账号。${cause(err)}。`, `Couldn’t load your account. ${cause(err)}`), err, mine);
    });
    box.addEventListener("sheet", () => { if (box.open) mine(); });
  }
  if (told) {
    const read = () => service().then(s => {
      notice(s);
      if (!byId("privacy").innerHTML) byId("privacy").textContent = say("这个服务没有提供隐私说明的链接。", "This service gives no link to a privacy notice.");
    }, err => unnoticed(err, read));
    told.addEventListener("sheet", () => { if (told.open) read(); });
  }
}

const SIGNED_OUT = say("需要登录", "Sign-in needed");
// A call that got no answer says that the connection dropped, as an original sent does.
async function api(path, options = {}) {
  const r = await fetch(ROOT + path, {credentials: "same-origin", ...options}).catch(() => { throw new Error(DROPPED); });
  if (r.status === 401) { signIn(); throw new Error(SIGNED_OUT); }
  const kind = r.headers.get("Content-Type") || "";
  const data = kind.startsWith("application/json") && r.status !== 204 ? await r.json() : null;
  if (!r.ok) throw Object.assign(new Error((data && data.error) || String(r.status)), {status: r.status, left: data && data.left});
  return data;
}
const send = (path, method, body) => api(path, {method, headers: {"Content-Type": "application/json"}, body: JSON.stringify(body || {})});
// Whether the service refused a change to a day's story because what the day shown read of it has changed since.
const elsewhere = err => err.status === 409 && /^the day's story changed/.test(err.message);
const post = (path, body) => send(path, "POST", body);

const enter = (path, body) => fetch(ROOT + path, {method: "POST", credentials: "same-origin", headers: {"Content-Type": "application/json"}, body: JSON.stringify(body)});
// What the service's settings tell anyone before they sign in: whether it keeps accounts, its privacy notice, whether
// people sign in by passkeys and by email, and whether someone new may register by email.
const service = () => fetch(ROOT + "service").then(async r => {
  if (r.ok) return r.json();
  throw Object.assign(new Error((await r.json().catch(() => ({}))).error || String(r.status)), {status: r.status});
});
// The privacy notice that the service's settings name, linked wherever someone comes in.
function notice(s) {
  const box = document.getElementById("privacy");
  if (box) box.innerHTML = /^https?:\/\//.test(s.privacy || "") ? say(`<a href="${esc(s.privacy)}" target="_blank" rel="noopener">隐私说明</a>`,
    `<a href="${esc(s.privacy)}" target="_blank" rel="noopener">Privacy notice</a>`) : "";
}
// The settings that could not be read are said where the privacy notice goes, with a way to try again.
const unnoticed = (err, again) => unread(document.getElementById("privacy"), say(`无法加载隐私说明。${cause(err)}。`,
  `Couldn’t load the privacy notice. ${cause(err)}`), again);

// Bytes as base64url without padding, as the service reads a passkey's, and back.
const packed = data => btoa(String.fromCharCode(...new Uint8Array(data))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unpacked = text => Uint8Array.from(atob(text.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
// Whether this browser makes passkeys and the service signs in by them, as GET /v1/service says.
const passkeyed = s => Boolean(s && s.passkeys && window.PublicKeyCredential && navigator.credentials);
// A call to a route that needs no token, refused with what the service says and, for a wrong code, the tries it has left.
async function entered(path, body) {
  const r = await enter(path, body);
  const made = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(made.error || String(r.status)), {status: r.status, left: made.left});
  return made;
}
// A call to the passkeys' routes.
const keyed = (path, body) => entered("passkeys/" + path, body);
// The next passkey of the account signed in, made at the browser's prompt from the options the service gives.
async function makePasskey() {
  const o = await keyed("register/options", {});
  const made = await navigator.credentials.create({publicKey: {...o, challenge: unpacked(o.challenge), user: {...o.user, id: unpacked(o.user.id)},
    excludeCredentials: o.excludeCredentials.map(c => ({...c, id: unpacked(c.id)}))}});
  return keyed("register", {challenge: o.challenge, id: packed(made.rawId), clientDataJSON: packed(made.response.clientDataJSON),
    attestationObject: packed(made.response.attestationObject), kind: "browser"});
}
// Signing this browser in by any passkey of the service's site that the browser's prompt offers.
async function passkeySignIn() {
  const o = await keyed("signin/options", {});
  const used = await navigator.credentials.get({publicKey: {challenge: unpacked(o.challenge), rpId: o.rpId, timeout: o.timeout,
    userVerification: o.userVerification, allowCredentials: []}});
  const r = used.response;
  return keyed("signin", {challenge: o.challenge, id: packed(used.rawId), clientDataJSON: packed(r.clientDataJSON),
    authenticatorData: packed(r.authenticatorData), signature: packed(r.signature), userHandle: r.userHandle ? packed(r.userHandle) : null, kind: "browser"});
}
// What the service says when a passkey does not sign in or is not made, as the pages tell it.
const UNKEYED = [
  [/^no account has this passkey$/, say("找不到对应账号，请换一个通行密钥。", "No matching account. Try another passkey.")],
  [/^too many (codes that were not codes|passkey requests)/, say("尝试次数过多，请 10 分钟后再试。", "Too many attempts. Try again in 10 minutes.")],
  [/^this passkey is kept already$/, say("这个通行密钥已经添加过了。", "This passkey has already been added.")],
  [/^sign in first to add a passkey$/, say("请先登录再添加通行密钥。", "Sign in first to add a passkey.")]];
// Why a passkey did not sign in or was not made: its prompt was closed, the device holds one of the account's
// already, the service said why, or the service could not be reached.
const unkeyed = err => (err.name === "NotAllowedError" ? say("未完成验证，请重试。", "Verification didn’t finish. Try again.")
  : err.name === "InvalidStateError" ? say("这台设备上已有这个账号的通行密钥。", "This device already has a passkey for this account.")
  : err.status ? (UNKEYED.find(([pattern]) => pattern.test(err.message)) || [null, why(err)])[1]
  : err instanceof TypeError ? say("无法连接到服务。", "Couldn’t reach the service.") : String(err.message || err));

// What the service says when a code sent by email is not sent, does not sign in, makes no account or is not added, as
// the pages tell it.
const UNMAILED = [
  [/^registration is closed$/, say("暂未开放注册。", "Sign-ups are closed for now.")],
  [/^registration is full$/, say("新账号名额已满。", "All beta spots are taken.")],
  [/^as many accounts as may be made/, say("今日注册名额已满，请稍后再试。", "Today’s sign-up limit has been reached. Try again later.")],
  [/^name is how the trips you join know you, at most 40 letters$/, say("名字最多可填 40 个字符。", "Enter a name of up to 40 characters.")],
  [/^email is an address such as/, say("请输入有效的邮箱地址。", "Enter a valid email address.")],
  [/^wait a minute before asking for another code$/, say("请稍等一分钟再获取验证码。", "Wait a minute before asking for another code.")],
  [/^too many codes for this address/, say("这个邮箱获取验证码的次数过多，请稍后再试。", "Too many codes for this email. Try again later.")],
  [/^too many codes from this network/, say("当前网络获取验证码的次数过多，请稍后再试。", "Too many codes from this network. Try again later.")],
  [/^the service sends no more codes today/, say("今天的验证码已发完，请明天再试。", "No more codes can be sent today. Try again tomorrow.")],
  [/^the code could not be sent/, say("验证码发送失败，请重试。", "The code couldn’t be sent. Try again.")],
  [/^no such code, or its time is up/, say("验证码已过期，请重新获取。", "This code has expired. Get a new one.")],
  [/^code is the six digits/, say("请输入 6 位数字验证码。", "Enter the 6-digit code.")],
  [/^another account uses this email$/, say("这个邮箱已用于另一个账号。", "Another account uses this email.")]];
// Why a code sent by email was not sent or did not sign in: a wrong code, with the tries it has left, what else the
// service said, as for a passkey, or that the service could not be reached.
const unmailed = err => (err.message === "wrong code" ? (err.left ? say(`验证码不正确，还可以再试 ${err.left} 次。`, `That code isn’t right. ${many(err.left, "try", "tries")} left.`)
    : say("验证码不正确，请重新获取。", "That code isn’t right. Get a new one."))
  : err.status ? ([...UNMAILED, ...UNKEYED].find(([pattern]) => pattern.test(err.message)) || [null, why(err)])[1]
  : err instanceof TypeError ? say("无法连接到服务。", "Couldn’t reach the service.") : String(err.message || err));
// A button's work, the button held while it runs, with why it failed said in msg.
async function tried(button, msg, work) {
  button.disabled = true;
  msg.textContent = "";
  try { await work(); } catch (err) { msg.textContent = unmailed(err); }
  if (button.isConnected) button.disabled = false;
}
// The two steps of a code sent by email, drawn into form: the address, then the six digits sent to it, with the address
// they went to, a way to change it, where to look for a code that did not come and Resend, which waits out the minute
// the service asks for. done takes the address and the digits typed, and why a step failed is said in msg.
function emailed(form, msg, done, address = "") {
  let timer = 0;
  const ask = () => {
    clearInterval(timer);
    form.innerHTML = `<label for="mailto">${say("邮箱", "Email")}</label><input id="mailto" type="email" autocomplete="email" maxlength="254" required
        spellcheck="false" autocapitalize="off" value="${esc(address)}"><div class="row"><button>${say("继续", "Continue")}</button></div>`;
    form.onsubmit = e => {
      e.preventDefault();
      address = byId("mailto").value.trim();
      tried(form.querySelector("button"), msg, start);
    };
  };
  const start = async () => coded((await entered("email/start", {email: address, lang: EN ? "en" : "zh"})).wait || 60);
  const coded = wait => {
    form.innerHTML = `<p class="quiet mailbox">${say(`验证码已发送至 <b>${esc(address)}</b>`, `Code sent to <b>${esc(address)}</b>`)}
        <button type="button" class="small light" id="mailchange">${say("更换邮箱", "Change email")}</button></p>
      <p class="quiet">${say("没收到？请查看垃圾邮件。", "Didn’t get it? Check your spam folder.")}</p>
      <label for="mailcode">${say("验证码", "Code")}</label>${boxes(`id="mailcode" autocomplete="one-time-code" required`)}
      <div class="row"><button id="mailgo">${say("继续", "Continue")}</button></div>
      <div class="row"><button type="button" class="light" id="mailagain" disabled></button></div>`;
    const again = byId("mailagain"), until = Date.now() + wait * 1000;
    const tick = () => {
      const left = Math.ceil((until - Date.now()) / 1000);
      if (left <= 0 || !again.isConnected) clearInterval(timer);
      again.disabled = left > 0;
      again.textContent = left > 0 ? say(`重新发送（${left} 秒）`, `Resend in ${left} s`) : say("重新发送", "Resend");
    };
    clearInterval(timer);
    timer = setInterval(tick, 1000);
    tick();
    byId("mailchange").onclick = () => { msg.textContent = ""; ask(); byId("mailto").focus(); };
    again.onclick = () => tried(again, msg, async () => { await start(); msg.textContent = say("新的验证码已发送。", "A new code is on its way."); });
    form.onsubmit = e => {
      e.preventDefault();
      const code = digitsOf(byId("mailcode").value);
      if (byId("mailgo").disabled) return;
      if (!SIX.test(code)) { msg.textContent = say("请输入 6 位数字验证码。", "Enter the 6-digit code."); return; }
      tried(byId("mailgo"), msg, () => done(address, code));
    };
    boxed(byId("mailcode"), () => form.requestSubmit());
    byId("mailcode").focus();
  };
  ask();
}

// Why there is no code for a phone to scan: as many were asked for from this network as may be, the service said why
// otherwise, or it could not be reached.
const unscanned = err => (/^too many sign-in codes from this network/.test(err.message)
  ? say("这个网络获取登录二维码的次数过多，请稍后再试。", "Too many sign-in codes from this network. Try again later.")
  : err.status ? why(err) : say("无法连接到服务。", "Couldn’t reach the service."));
// Signing in by the phone, in panel: the QR code of the link of a code the service gives, which the app's scanner reads,
// and how it stands, asked every few seconds, as many as the service says, while the page is in view. A code scanned
// says so until the phone answers, and one the phone approves has signed this browser in, which signedIn goes on from.
// A code whose time is up gives way to a new one by itself, and one cancelled on the phone, or none to be had, to a new
// one when asked.
function scanning(panel, signedIn) {
  const box = panel.querySelector(".qrbox"), msg = panel.querySelector("[role=status]"), again = panel.querySelector(".row");
  // A page left alone shows six codes, the first and five after it, about twelve minutes, then waits to be asked for
  // another, so that it does not use up what its network may start in an hour.
  let key = null, ends = 0, wait = 2000, seen = false, held = false, busy = false, timer = 0, shown = 0;
  const live = () => panel.isConnected, viewed = () => document.visibilityState === "visible";
  const hold = text => {
    key = null;
    held = true;
    panel.classList.remove("scanned");
    box.innerHTML = "";
    msg.textContent = text;
    again.hidden = false;
  };
  const step = async () => {
    clearTimeout(timer);
    if (busy || held || !live() || !viewed()) return;
    busy = true;
    const given = Date.now() < ends ? key : null;
    try {
      if (!given) {
        if (shown >= 6) return hold(say("二维码已过期。", "This code has expired."));
        shown += 1;
        const made = await entered("qr/start", {});
        if (!live()) return;
        [key, ends, wait, seen] = [made.poll, Date.now() + (made.until || 120) * 1000, (made.wait || 2) * 1000, false];
        panel.classList.remove("scanned");
        box.innerHTML = drawn(location.origin + location.pathname + "#/signin/" + made.code, say("登录二维码", "Sign-in QR code"));
        msg.textContent = "";
      } else {
        const r = await enter("qr/poll", {poll: given});
        if (!live() || given !== key) return;
        if (r.status === 200) return signedIn();
        // A code scanned and gone well before its time is up was declined on the phone, as one goes by itself only as
        // its time is up, which the page's clock may put a few seconds later. One gone otherwise, as a code is that a
        // restart of the service forgot, gives way to a new one.
        if (r.status === 404 && seen && Date.now() < ends - 5000) return hold(say("已在手机上取消。", "Cancelled on your phone."));
        if (r.status === 404) key = null;
        else if (r.status === 202 && (await r.json()).state === "scanned" && !seen) {
          seen = true;
          panel.classList.add("scanned");
          msg.textContent = say("已扫码，请在手机上确认。", "Scanned. Confirm on your phone.");
        }
      }
    } catch (err) {
      if (!given && live()) return hold(unscanned(err));
    } finally {
      busy = false;
    }
    if (live() && !held) timer = setTimeout(step, key ? wait : 0);
  };
  again.querySelector("button").onclick = () => {
    held = false;
    shown = 0;
    again.hidden = true;
    msg.textContent = "";
    step();
  };
  const woke = () => (!live() ? document.removeEventListener("visibilitychange", woke) : viewed() ? step() : clearTimeout(timer));
  document.addEventListener("visibilitychange", woke);
  step();
}

// The address of the join page that shows the sign-in in its place, whose join goes on once someone signs in there.
let rejoin = null;
// Signing in. With email, by a code sent to the person's address, which alone makes an account for someone new, while
// the service lets them register, and under Other ways to sign in by a passkey or by a pairing code that another device
// of the person made. Without it, by a passkey an account keeps, and under Other ways by a pairing code, which is the
// only way when the service has no passkeys either. Beside them, with accounts, by the phone, which scans the QR code
// the page shows. A household's service lets a device in by the token its command line gives. A pairing link opened in
// a browser fills its code in and opens the fold, and signs in only when asked, as the code may be meant for an iPhone
// that lacks the app. Joining a trip is a page of its own, linked apart, which shows this sign-in in its place to
// someone not signed in, under the heading joins gives, and says whether the join then carries on by itself, with the
// code joins gives, or asks for the join code.
async function signIn(said = "", code = "", joins = null) {
  me = null;
  rejoin = joins ? location.hash : null;
  document.getElementById("who").textContent = "";
  const s = await service().catch(failed => ({failed})), keys = passkeyed(s), mails = Boolean(s.email), household = s.accounts === false;
  const heading = joins ? joins.title : mails && s.register ? say("登录或注册", "Sign in or create an account") : say("登录", "Sign in");
  const first = mails && s.register ? say("请先登录或注册", "Sign in or create an account first") : say("请先登录", "Sign in first");
  const lede = !joins ? "" : `<p class="quiet centred">${joins.code ? say(`${first}，之后会自动申请加入。发起人同意后，你就可以查看这趟旅行。`,
    `${first}, and your request to join is sent right after. You’ll have access once the trip owner approves.`)
    : say(`${first}，然后输入发起人提供的六位加入码。`, `${first}, then enter the six-digit code from the trip owner.`)}</p>`;
  canvas({level: "gate"});
  const passkey = keys ? `<div class="row"><button type="button" id="passkey"${mails ? ` class="light"` : ""}>${say("通行密钥登录", "Sign in with a passkey")}</button></div>
    <p id="keymsg" class="quiet" role="status">${mails ? "" : esc(said)}</p>` : "";
  const pairing = `<form class="box" id="in"><label for="token">${say("配对码", "Pairing code")}</label><input id="token" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${esc(code)}">
      <p class="quiet">${code ? say("配对码已填好。点“登录”即可在这个浏览器中登录。要登录 iPhone 上的梧桐记 App，请在装有 App 的 iPhone 上打开这个链接。",
        "The pairing code is filled in. Select Sign in to sign in on this browser. To sign in to the Sycamo app instead, open this link on an iPhone that has the app.")
        : say("在已登录的网页上点右上角的名字，获取配对码。", "In a browser where you’re signed in, select your name at the top right to get a code.")}</p>
      <div class="row"><button>${say("登录", "Sign in")}</button></div><p id="msg" class="quiet" role="status">${mails || keys ? "" : esc(said)}</p></form>`;
  const scan = s.qr ? `<section class="scan" id="scan" aria-labelledby="scantitle"><h2 id="scantitle">${say("手机扫码登录", "Scan with your phone")}</h2>
      <div class="qrbox"></div><p class="quiet">${say("打开梧桐记 App，在「设置」里点「扫码登录网页」，扫描这个二维码。",
        "Open Sycamo on your iPhone, tap Sign in on the web in Settings, and scan this code.")}</p>
      <p class="quiet" role="status"></p><div class="row" hidden><button type="button" class="light">${say("获取新二维码", "Get a new code")}</button></div></section>` : "";
  view.innerHTML = household ? `<img class="mark" src="mark.svg" alt="" width="84" height="48"><h1>${say("登录", "Sign in")}</h1>
    <p class="quiet">${say("如果你自己搭建了服务，请在服务器上运行 <code>sycamo serve 目录 --add-device 名字</code>，然后在这里输入生成的设备令牌。这台设备会保持登录。",
      "If you host Sycamo yourself, run <code>sycamo serve FOLDER --add-device NAME</code> on your server and enter the device token here. You’ll stay signed in on this device.")}</p>
    <form class="box" id="in"><label for="token">${say("设备令牌", "Device token")}</label><input id="token" autocomplete="off" spellcheck="false">
      <div class="row"><button>${say("登录", "Sign in")}</button></div><p id="msg" class="quiet" role="status">${esc(said)}</p></form><p class="quiet" id="privacy"></p>`
    : `<img class="mark" src="mark.svg" alt="" width="84" height="48"><h1>${heading}</h1>${lede}
    <div class="doors"><div>${mails ? `<form class="box" id="mailin"></form><p id="mailmsg" class="quiet" role="status">${esc(said)}</p>` : passkey}
    ${mails || keys ? `<details class="fold"${code ? " open" : ""}><summary>${say("其他登录方式", "Other ways to sign in")}</summary>${mails ? passkey : ""}${pairing}</details>` : pairing}</div>
    ${scan}</div>${joins ? "" : `<p class="quiet centred"><a href="#/join">${say("加入旅行", "Join a trip")}</a></p>`}<p class="quiet" id="privacy"></p>`;
  if (s.failed) unnoticed(s.failed, () => signIn(said, code, joins)); else notice(s);
  const signedIn = () => {
    if (location.hash.startsWith("#/pair/")) history.replaceState(null, "", "#/");
    return route();
  };
  if (scan) scanning(byId("scan"), signedIn);
  // Someone new gives the name the people in their trips see, and the same code then makes their account. A code whose
  // time ran out meanwhile is asked for again from the address.
  const newcomer = (address, given) => {
    const form = byId("mailin"), msg = byId("mailmsg");
    view.querySelector("h1").textContent = say("创建账号", "Create your account");
    form.innerHTML = `<label for="newname">${say("你的名字", "Your name")}</label><input id="newname" maxlength="40" required autocomplete="nickname">
      <p class="quiet">${say("旅伴会看到这个名字。", "Your travel companions will see this name.")}</p><div class="row"><button>${say("创建账号", "Create account")}</button></div>`;
    form.onsubmit = e => {
      e.preventDefault();
      tried(form.querySelector("button"), msg, async () => {
        try {
          await entered("email/verify", {email: address, code: given, kind: "browser", name: byId("newname").value.trim()});
        } catch (err) {
          if (err.status === 404) { view.querySelector("h1").textContent = heading; emailed(form, msg, verified, address); }
          throw err;
        }
        return signedIn();
      });
    };
    byId("newname").focus();
  };
  const verified = async (address, given) => ((await entered("email/verify", {email: address, code: given, kind: "browser"})).person
    ? signedIn() : newcomer(address, given));
  if (mails) emailed(byId("mailin"), byId("mailmsg"), verified);
  if (keys) byId("passkey").onclick = async e => {
    e.target.disabled = true;
    try {
      await passkeySignIn();
      return signedIn();
    } catch (err) { byId("keymsg").textContent = unkeyed(err); }
    e.target.disabled = false;
  };
  byId("in").onsubmit = async e => {
    e.preventDefault();
    const msg = byId("msg"), given = byId("token").value.trim(), paired = given.normalize("NFKC").replace(/[\s\u2010-\u2015-]/g, "").toUpperCase();
    if (!household && !PAIRED.test(paired)) { msg.textContent = say("配对码是 10 位字母和数字。", "A pairing code has 10 letters and digits."); return; }
    try {
      let r = await enter(household ? "session" : "pair", household ? {token: given} : {code: paired});
      // A code made for a phone or a computer gives its token rather than a cookie, which signs this browser in all the same.
      const made = !household && r.ok ? await r.json() : null;
      if (made && made.token) r = await enter("session", {token: made.token});
      if (r.ok) return signedIn();
      msg.textContent = r.status === 429 ? say("尝试次数过多，请 10 分钟后再试", "Too many attempts. Try again in 10 minutes.")
        : !household ? say("配对码有误或已过期，有效期为 10 分钟", "The pairing code is incorrect or has expired. Codes are valid for 10 minutes.")
        : r.status === 401 ? say("设备令牌有误", "Invalid device token.") : say(`登录失败（${r.status}）`, `Couldn’t sign in (${r.status}).`);
    } catch { msg.textContent = say("无法连接到服务", "Couldn’t reach the service."); }
  };
}

// What the service says to someone asking to join, as the join page tells them.
const JOINING = [
  [/^no such invite, or its time is up$/, say("邀请无效或已过期，请对方重新发送邀请。", "This invitation is invalid or has expired. Ask for a new one.")],
  [/^no trip has that code just now: enter the one its owner shows$/, say("加入码无效，请输入发起人当前显示的六位数字。", "This code isn’t valid. Enter the six digits currently shown on the trip owner’s screen.")],
  [/^two trips have that code just now: enter the next one it changes to$/, say("两趟旅行恰好用了同一个加入码。请等下一分钟，输入更新后的加入码。", "Two trips have the same code this minute. Wait for the code to change and enter the new one.")],
  [/^this device gave too many wrong codes: try again in ten minutes$/, say("这台设备输入错误次数过多，请 10 分钟后再试。", "Too many incorrect codes on this device. Try again in 10 minutes.")],
  [/^too many wrong codes were given for this trip's code: try again in ten minutes$/, say("这趟旅行的加入码输入错误次数过多，请 10 分钟后再试。",
    "Too many incorrect codes for this trip. Try again in 10 minutes.")],
  [/^too many codes that were not codes: try again in ten minutes$/, say("尝试次数过多，请 10 分钟后再试。", "Too many attempts. Try again in 10 minutes.")],
  [/^the trip has as many requests waiting as it may: try again once its owner has answered them$/, say("等待加入的人太多了，请等发起人处理后再试。",
    "This trip has too many pending requests. Try again once the trip owner has reviewed them.")],
  [/^sign in first to join a trip$/, say("请先登录再加入旅行。", "Sign in first to join a trip.")]];
const joining = text => (JOINING.find(([pattern]) => pattern.test(text)) || [null, EN ? plain(text) : text])[1];

// A request of the person signed in to join a trip, from a form that holds, unless it came by an invite link whose code
// is given, the digits of a join code. A request goes to the page that waits on it, and someone let in at once, by an
// invite made before links asked, to the trip.
async function joinBy(form, msg, code) {
  const f = new FormData(form), typed = f.has("code"), given = typed ? digitsOf(f.get("code")) : code;
  if (typed && !SIX.test(given)) { msg.textContent = say("请输入六位数字加入码。", "Enter the six-digit join code."); return; }
  try {
    const r = await enter("join", {code: given});
    const made = await r.json().catch(() => ({}));
    if (r.ok) { history.replaceState(null, "", r.status === 202 ? "#/wait/" + made.id : made.trip ? "#/trip/" + made.trip : "#/"); return route(); }
    msg.textContent = joining(made.error || String(r.status));
  } catch { msg.textContent = say("无法连接到服务", "Couldn’t reach the service."); }
}

// Joining a trip, by an invite link opened with its code in the page's address, or by a join code typed on the page,
// last, since it changes each minute. Someone not signed in signs in first, by the sign-in that makes an account for
// someone new, which keeps the page's address and comes back to it, and the join then goes on by itself with the code
// the address gave. A person asks with the account they have, and the organiser lets them in. The code leaves the
// page's address once it is spent, and a device that waits on its request goes back to it.
async function join(code = "") {
  const typed = !code || SIX.test(code), title = typed ? say("加入旅行", "Join a trip") : say("你收到了一份邀请", "You’re invited");
  const r = await fetch(ROOT + "me", {credentials: "same-origin"}).catch(err => err);
  // Whether someone is signed in cannot be told when no answer came, or the service failed, which the page says, with
  // a way to try again, rather than take them for someone signed out.
  if (r instanceof Error || r.status >= 500) {
    canvas({level: "gate"});
    view.innerHTML = `<div class="start"><img class="mark" src="mark.svg" alt="" width="84" height="48"><h1>${title}</h1>
      <p class="quiet" id="unjoined"></p></div>`;
    const err = r instanceof Error ? r : Object.assign(new Error((await r.json().catch(() => ({}))).error || String(r.status)), {status: r.status});
    return unread(document.getElementById("unjoined"), say(`暂时无法加入。${cause(err)}。`, `Couldn’t join the trip. ${cause(err)}`), () => join(code));
  }
  const who = r.ok ? await r.json() : null, known = Boolean(who && who.person && (who.scope || "all") === "all");
  if (who && who.request) { history.replaceState(null, "", "#/wait/" + who.request); return route(); }
  if (!who) return signIn("", "", {title, code});
  // A device that joins nothing, as a household's, goes to the trips it has.
  if (!known) { history.replaceState(null, "", "#/"); return route(); }
  me = who;
  document.getElementById("who").textContent = who.name;
  canvas({level: "gate"});
  view.innerHTML = `<div class="start"><img class="mark" src="mark.svg" alt="" width="84" height="48"><h1>${title}</h1>
      <p class="quiet">${say(`你将以 ${esc(who.name)} 的身份申请加入。发起人同意后，你就可以查看这趟旅行。`, `Request to join as ${esc(who.name)}. You’ll have access once the trip owner approves.`)}</p></div>
    <form class="box centred" id="join">${typed ? `<label>${say("六位加入码（由发起人提供，每分钟更新）", "Six-digit code from the trip owner (changes every minute)")}</label>
        ${boxes(`name="code" autocomplete="off" required value="${esc(code)}"`)}` : ""}
      <div class="row"><button>${say("申请加入", "Ask to join")}</button></div><p id="msg" class="quiet"></p></form><p class="quiet centred" id="privacy"></p>`;
  const settings = () => service().then(notice, err => unnoticed(err, settings));
  settings();
  const form = document.getElementById("join"), msg = document.getElementById("msg"), button = form.querySelector("button");
  if (form.elements.code) boxed(form.elements.code);
  form.onsubmit = e => { e.preventDefault(); joinBy(form, msg, code); };
  const carried = code && rejoin === location.hash;
  rejoin = null;
  if (!carried) return;
  button.disabled = true;
  await joinBy(form, msg, code);
  if (button.isConnected) button.disabled = false;
}

// The link of a code to scan opened in a browser, as a phone's Camera opens it, which signs this browser in to nothing
// and says where the code is read.
function scanLink() {
  canvas({level: "gate"});
  view.innerHTML = `<div class="start"><img class="mark" src="mark.svg" alt="" width="84" height="48"><h1>${say("手机扫码登录", "Scan with your phone")}</h1>
    <p class="quiet">${say("请用梧桐记 App 扫描网页上的二维码。", "Scan the code on the web page with the Sycamo app.")}</p></div>`;
}

// A time of today by the clock, and of another day with its date.
const timed = iso => (new Date(iso).toDateString() === new Date().toDateString() ? clock(iso) : say(`${dateOf(iso)} ${clock(iso)}`, `${dateOf(iso)}, ${clock(iso)}`));
const DECIDED = say({waiting: "等待发起人审批", approved: "已加入旅行", declined: "申请未通过", lapsed: "申请已过期", gone: "申请已失效"},
  {waiting: "Waiting for approval", approved: "You’ve joined the trip", declined: "Request declined", lapsed: "Request expired", gone: "Request unavailable"});
// The page of someone who asked to join a trip, which asks the service every few seconds how the request stands until
// the organiser answers or its time is up, and says so. Until then a device of someone new can do nothing else.
function pending(id) {
  const here = location.hash, round = paging, path = "requests/" + encodeURIComponent(id), current = () => round === paging && location.hash === here;
  // Asking again starts from the trips of someone signed in, and for someone new from the join page.
  const again = accounts() ? "#/" : "#/join";
  canvas({level: "gate"});
  view.innerHTML = `<div class="start"><img class="mark" src="mark.svg" alt="" width="84" height="48"><h1 id="state">${DECIDED.waiting}</h1>
    <p class="quiet" id="told"></p><p id="then"></p></div>`;
  const $ = key => document.getElementById(key);
  // A request withdrawn, or cleared away once answered, signs out the device of someone new that waited on it.
  const drop = async button => {
    button.disabled = true;
    const r = await fetch(ROOT + path + "/remove", {method: "POST", credentials: "same-origin"}).catch(err => err);
    if (r instanceof Error || r.status >= 500) { button.disabled = false; return alert(say("操作失败，请再试一次。", "Something went wrong. Please try again.")); }
    location.hash = again;
  };
  const draw = r => {
    const role = () => ROLE[r.role] || r.role, by = () => (r.way === "code" ? clock(r.until) : timed(r.until));
    const who = r.owner || say("发起人", "the trip owner");
    $("state").textContent = r.state === "waiting" && r.owner ? say(`等待 ${r.owner} 审批`, `Waiting for ${r.owner}’s approval`) : DECIDED[r.state];
    $("told").innerHTML = (r.state === "waiting" ? `<span class="pie unknown" role="progressbar" aria-valuetext="${DECIDED.waiting}"></span>` : "") + esc({
      waiting: () => say(`你于 ${timed(r.asked)} 申请以${role()}身份加入${r.owner ? `${r.owner}的旅行` : "这趟旅行"}。${who}处理后，结果会显示在这里。如果到 ${by()} 仍未收到回复，申请将自动过期。`,
        `You asked at ${timed(r.asked)} to join ${r.owner ? `${r.owner}’s trip ` : "this trip "}as a ${role().toLowerCase()}. You’ll see the decision here when ${who} responds. Your request expires at ${by()}.`),
      approved: () => say(`你现在是这趟旅行的${role()}。`, `You’ve joined this trip as a ${role().toLowerCase()}.`),
      declined: () => say(`${who}拒绝了你的申请。如需重新申请，请向${who}索取新的邀请链接或加入码。`, `${r.owner || "The trip owner"} declined your request. Ask for a new link or join code to try again.`),
      lapsed: () => say(`截至 ${by()} 仍未收到回复，申请已过期。请向发起人索取新的加入码或链接，再次申请。`,
        `Your request expired at ${by()} without a response. Ask the trip owner for a new code or link to try again.`),
      gone: () => say("申请已撤回，或这趟旅行已被删除。", "This request was withdrawn, or the trip was deleted.")}[r.state]());
    $("then").innerHTML = r.state === "waiting" ? `<button class="light" id="drop">${say("撤回申请", "Withdraw request")}</button>`
      : r.state === "approved" ? `<a class="button" href="#/trip/${encodeURIComponent(r.trip)}">${say("打开旅行", "Open trip")}</a>`
      : `<button class="light" id="again">${say("重新开始", "Start again")}</button>`;
    if ($("drop")) $("drop").onclick = e => drop(e.target);
    if ($("again")) $("again").onclick = e => (r.state === "gone" ? (location.hash = again) : drop(e.target));
  };
  // Drawn again only when the answer changes, so that the pie turns on and the buttons stay as they are.
  let was = "";
  (async () => {
    while (current()) {
      const r = await fetch(ROOT + path, {credentials: "same-origin"}).catch(err => err);
      if (!current()) return;
      if (r instanceof Error || r.status >= 500) unheard(r instanceof Error ? {} : Object.assign(new Error(String(r.status)), {status: r.status}));
      else {
        heard();
        const found = r.ok ? await r.json() : {state: "gone"};
        if (!current()) return;
        if (found.state !== was) { was = found.state; draw(found); }
        if (found.state !== "waiting") return;
      }
      await new Promise(ok => setTimeout(ok, 3000));
    }
  })();
}

// A short line in place of what could not be read, which says why, with a way to try again.
function unread(box, text, again) {
  box.innerHTML = `<span class="unread"><span>${esc(text)}</span><button class="small light">${say("再试一次", "Try again")}</button></span>`;
  box.hidden = false;
  const button = box.querySelector(".unread button");
  button.onclick = () => { button.disabled = true; again(); };
}
// A failure said in its place, a refusal of the service as it is, as the website's demo gives, and a call that got no
// answer, or failed on the service, with a way to try again.
function failure(box, text, err, again) {
  if (err.status && err.status < 500) { box.textContent = text; box.hidden = false; } else unread(box, text, again);
}

// The polls of a trip and of its jobs that failed in a row, which a line at the foot of the window says from the third
// on, until one is answered.
let misses = 0;
const offline = Object.assign(document.createElement("p"), {id: "offline", className: "notice", hidden: true});
offline.setAttribute("role", "status");
document.getElementById("job").after(offline);
const unheard = err => {
  if (++misses < 3) return;
  offline.textContent = err.status ? say(`无法获取进度。${why(err)}。正在重试…`, `Couldn’t check progress. ${why(err)} Retrying…`)
    : say("网络连接已断开，正在重试…", "Connection lost. Reconnecting…");
  offline.hidden = false;
};
const heard = () => { misses = 0; offline.hidden = true; };

const JOBS = say({prepare: "整理照片", make: "制作旅行纪念册", day: "生成当天作品", post: "接收投稿", reel: "制作视频", covers: "生成封面"},
  {prepare: "Sorting photos", make: "Creating the book", day: "Creating this day’s highlights", post: "Receiving posts", reel: "Creating the movie", covers: "Creating covers"});
const STATES = say({queued: "排队中", running: "进行中", done: "已完成", failed: "失败"}, {queued: "queued", running: "under way", done: "done", failed: "failed"});
// Why a job failed, as the service said, or by the code it exited with.
const ended = j => (j.error ? (EN ? plain(j.error) : j.error) : say("退出码 ", "exit code ") + j.exit);
// The steps a job's command says it is at, in words, as docs/serve.md lists them.
const STEPS = say({frames: "提取视频画面", inventory: "清点照片", clock: "校对相机时间", scan: "读取照片", likeness: "比对照片", insights: "分析照片内容",
  selection: "按时刻分组", stops: "识别停留点", pages: "页面排版", develop: "处理照片", render: "生成 PDF", checks: "检查纪念册", picks: "挑选照片",
  posters: "生成封面", carousel: "生成组图", live: "生成实况照片", looks: "生成其他样式", video: "生成视频"}, {
  frames: "Extracting video frames", inventory: "Counting photos", clock: "Checking camera clocks", scan: "Reading the photos",
  likeness: "Comparing the photos", insights: "Analysing photos", selection: "Grouping photos by moment", stops: "Finding the stops",
  pages: "Laying out the pages", develop: "Developing the photos", render: "Creating the PDF", checks: "Checking the book", picks: "Choosing the photos",
  posters: "Creating covers", carousel: "Creating the carousel", live: "Creating Live Photos", looks: "Preparing other looks", video: "Creating the movie"});
const stepped = p => [p.total ? `${Math.min(p.done, p.total)}/${p.total}` : "", STEPS[p.step] || p.step].join(" ").trim();
const spoken = p => {
  const words = STEPS[p.step] || p.step;
  return p.total ? say(`${words} ${p.done}/${p.total}`, `${words}, ${p.done} of ${p.total}`) : words;
};
// The wedge is set through a custom property, since the pages' policy refuses any style written into their markup.
function gauge(pie, p) {
  const known = Boolean(p && p.total), done = known ? Math.min(p.done, p.total) : 0;
  pie.classList.toggle("unknown", !known);
  pie.style.setProperty("--share", known ? (done / p.total).toFixed(4) : "0");
  for (const [key, value] of [["aria-valuemax", known && p.total], ["aria-valuenow", known && done]]) {
    if (value === false) pie.removeAttribute(key); else pie.setAttribute(key, value);
  }
  pie.setAttribute("aria-valuetext", p ? spoken(p) : say("进行中", "In progress"));
}
// The pie stays from one call to the next, so that its wedge grows from where it stood. A space parts it from the line
// before it, where the step goes on to a line of its own when the two do not fit on one.
function report(box, text, on, p, lead = "") {
  if (!box.querySelector(":scope > .step > .pie")) {
    const pie = Object.assign(document.createElement("span"), {className: "pie"}), step = Object.assign(document.createElement("span"), {className: "step"});
    pie.setAttribute("role", "progressbar");
    step.append(pie, Object.assign(document.createElement("span"), {className: "what"}));
    box.replaceChildren(Object.assign(document.createElement("span"), {className: "said"}), " ", step);
  }
  const [said, step] = box.children, [pie, what] = step.children;
  said.textContent = text;
  step.hidden = !on;
  if (on) gauge(pie, p);
  what.textContent = on && p ? stepped(p) + (lead ? ` · ${lead}` : "") : "";
  step.classList.toggle("bare", !what.textContent);
  box.hidden = !text && !on;
}
// The pages of a day drawn so far while the day is made, as small copies, each added once, so that a poll fetches
// only the new ones. A page that will not load stays hidden rather than being fetched again at every poll.
function sofar(box, name, date, files) {
  const have = new Set([...box.children].map(img => img.dataset.file));
  const shown = () => { box.hidden = ![...box.children].some(img => !img.hidden); };
  for (const file of files || []) {
    if (have.has(file)) continue;
    const img = Object.assign(document.createElement("img"), {alt: "", decoding: "async"});
    img.dataset.file = file;
    img.onerror = () => { img.hidden = true; shown(); };
    img.src = `${ROOT}trips/${encodeURIComponent(name)}/days/${date}/drawing/${file}?small=1`;
    box.append(img);
  }
  shown();
}
// A job's line at the foot of the window, with its pie while it waits or runs and where it says it is, which goes a
// while after the job ends.
let hiding;
function tell(j, more = "") {
  const box = document.getElementById("job"), on = j.state === "queued" || j.state === "running", p = j.state === "running" ? j.progress : null;
  clearTimeout(hiding);
  report(box, `${JOBS[j.kind] || j.kind}${p ? "" : say("：", ": ") + STATES[j.state] + more}`, on, p);
  if (j.state === "done" || j.state === "failed") hiding = setTimeout(() => { box.hidden = true; }, j.state === "done" ? 2500 : 12000);
}
// A job followed until it ends. A poll that gets no answer, or one that says the service failed, is made again after
// the pause, as a poll of the trip is, and a job the service no longer knows has ended for the page.
async function watch(job, follow = false) {
  const seen = new Set([job.id]);
  tell(job);
  for (;;) {
    const j = await api("jobs/" + job.id).catch(err => {
      if (err.message === SIGNED_OUT) throw err;
      if (err.status && err.status < 500) return {...job, state: "failed", error: err.message};
      unheard(err);
      return null;
    });
    if (j) {
      heard();
      if (follow && j.state === "done" && j.next && !seen.has(j.next)) {
        seen.add(j.next);
        job = {...j, id: j.next, state: "queued"};
        continue;
      }
      if (j.state === "done" || j.state === "failed") {
        tell(j, j.state === "failed" ? " · " + ended(j) : "");
        return j;
      }
      tell(j, j.state === "running" && j.log ? " · " + j.log.trim().split("\n").pop().slice(0, 60) : "");
    }
    await new Promise(ok => setTimeout(ok, 2000));
  }
}

// The picture that stands for a day: the cover chosen for its share, else its first poster, as a small copy when it has them
// and the picture is not drawn large.
function face(trip, date, made, large = false) {
  const file = made.chosen || made.posters[0] || made.carousel[0];
  if (!file) return "";
  return `${ROOT}trips/${encodeURIComponent(trip)}/days/${date}/${made.previews && !large ? "small/" : ""}${file}?v=${encodeURIComponent(made.made)}`;
}

async function trips() {
  const round = paging;
  const list = await api("trips");
  if (round !== paging) return;
  // The picture that stands for each trip, none while it has none, or why the trip could not be read for it.
  const found = await Promise.all(list.map(t => (t.prepared ? api("trips/" + encodeURIComponent(t.trip)).catch(err => err) : null)));
  if (round !== paging) return;
  const pick = (f, i, large) => {
    if (!f) return "";
    if (f instanceof Error) return f;
    const date = !f.withheld && Object.keys(f.days).at(-1);
    return date ? face(list[i].trip, date, f.days[date], large) : "";
  };
  // The first card spans the page, wider than a small copy is.
  const faces = found.map((f, i) => pick(f, i, false)), wides = found.map((f, i) => pick(f, i, true));
  const unknown = faces.filter(f => f instanceof Error);
  if (unknown.some(err => err.message === SIGNED_OUT)) return;
  // With accounts the service names each trip, and a person starts as many as their account allows.
  const starts = !accounts() || list.filter(t => t.role === "owner" && !t.recovery).length < me.trips;
  const began = list.map((t, i) => (found[i] && !(found[i] instanceof Error) && found[i].dates[0]) || (t.created || "").slice(0, 10));
  const order = list.map((t, i) => i).sort((a, b) => began[b].localeCompare(began[a]));
  let year = "";
  const JOIN = say("加入旅行", "Join a trip");
  const years = [...new Set(began.filter(Boolean).map(d => d.slice(0, 4)))].sort();
  const intro = list.length > 1 ? [say(`${list.length} 趟旅行`, many(list.length, "trip")), years.length > 1 ? years[0] + "–" + years.at(-1) : years[0]].filter(Boolean).join(" · ")
    : say("梧桐记会把每天的照片做成封面、组图和视频，选一组即可分享。", "Sycamo turns each day’s photos into covers, a carousel and a movie. Choose one to share.");
  view.innerHTML = `<h1>${say("旅行", "Trips")}</h1><p class="quiet">${esc(intro)}</p>
    ${accounts() ? `<div class="row"><button type="button" class="small light" data-sheet="joinsheet">${JOIN}</button></div>` : ""}
    <p class="quiet" id="unknown" hidden></p>
    <div class="cards spaced trips">${order.map((i, k) => {
      const t = list[i], y = began[i].slice(0, 4), heading = k && y && y !== year ? `<h2 class="year">${y}</h2>` : "";
      if (k) year = y;
      return heading + `<a class="card" href="#/trip/${esc(t.trip)}">
      ${faces[i] instanceof Error ? `<div class="picture empty">${say("加载失败", "Couldn’t load")}</div>`
        : faces[i] ? `<img class="picture" loading="lazy" src="${esc(k ? faces[i] : wides[i])}" alt="" data-fly="trip:${esc(t.trip)}">` : `<div class="picture empty">${t.prepared ? say("还没有生成作品", "No highlights yet") : say("尚未整理", "Not sorted yet")}</div>`}
      <b>${esc(t.title)}</b><span>${esc(t.city)} · ${say(`${t.photos} 张照片`, many(t.photos, "photo"))}${t.role === "viewer" ? say(" · 仅可查看", " · View\u00a0only") : ""}</span></a>`;
    }).join("")
      || `<div class="none"><img src="mark.svg" alt="" width="66" height="38"><p class="quiet">${starts ? say("还没有旅行。", "No trips yet.")
        : say("加入朋友邀请的旅行后，就能在这里看到。", "Trips you join will appear here.")}</p></div>`}</div>
    ${sheet("addsheet", say("新旅行", "New trip"), starts ? `<form class="box" id="new">
      ${accounts() ? "" : `<label>${say("旅行短名（用于网址，仅限小写英文字母、数字和连字符）", "Short name for the URL (lowercase letters, digits and hyphens)")}</label><input name="trip" placeholder="lisbon-2026" required pattern="[a-z0-9-]{1,40}">`}
      <label>${say("标题", "Title")}</label><input name="title" required><label>${say("城市", "City")}</label><input name="city" required>
      <label>${say("时区", "Time zone")}</label><input name="zone" value="${esc(Intl.DateTimeFormat().resolvedOptions().timeZone)}">
      <label>${say("旅伴（选填，例如 a=小李, b=小王）", "Travellers (optional, for example a=Sam, b=Alex)")}</label><input name="members">
      <div class="row"><button>${say("创建旅行", "Create trip")}</button></div><p id="msg" class="quiet"></p></form>`
      : me.trips ? `<p class="quiet">${say(`已达到旅行数量上限（${me.trips} 趟旅行）。`, me.trips === 1 ? "You’ve reached your limit of one trip." : `You’ve reached your limit of ${me.trips} trips.`)}</p>` : "")}
    ${accounts() ? sheet("joinsheet", JOIN, `<form class="box" id="joining">
      <label>${say("六位加入码（由发起人提供，每分钟更新）", "Six-digit code from the trip owner (changes every minute)")}</label>
      ${boxes(`name="code" autocomplete="off" required`)}
      <div class="row"><button>${say("申请加入", "Ask to join")}</button></div><p id="joinmsg" class="quiet"></p></form>`) : ""}
    ${sheet("waysheet", UNDERWAY, `<div class="ways">${order.map(i => {
      const t = list[i], n = t.photos || 0, a = n - (t.previews || 0), doing = found[i] && !(found[i] instanceof Error) ? progress(found[i]) : "";
      return `<a href="#/trip/${esc(t.trip)}"><span class="pie" data-share="${n ? (a / n).toFixed(4) : 0}" role="img" aria-label="${esc(arrivals(a, n))}"></span>
        <b>${esc(t.title)}${doing ? `<br><small>${esc(doing)}</small>` : ""}</b><span class="count">${a < n ? `${a}/${n}` : n}</span></a>`;
    }).join("")}</div>`)}
    ${settings()}`;
  shares(view);
  const pins = order.filter(i => placeable(list[i].centre)).map(i => ({at: list[i].centre, u: unit(list[i].centre), href: `#/trip/${esc(list[i].trip)}`,
    key: `trip:${list[i].trip}`, src: typeof faces[i] === "string" ? faces[i] : "", name: list[i].title, label: list[i].title, small: began[i].slice(0, 4)}));
  const around = anchor => {
    const near = pins.filter(p => apart(p.at, anchor.at) <= 4000e3);
    return {kind: "trips", pins: near, least: 1500e3, far: pins.filter(p => !near.includes(p)).map(p => ({...p, gap: apart(p.at, anchor.at)})),
      note: near.length < pins.length ? say("较远的旅行标在地图边缘", "Distant trips are marked at the edge") : say("按所有旅行缩放", "Fitted to every trip"), onfar: f => chart(around(f))};
  };
  const count = list.reduce((n, t) => n + (t.photos || 0), 0), come = list.reduce((n, t) => n + (t.photos || 0) - (t.previews || 0), 0);
  canvas({level: "trips", arrived: [come, count], add: starts || Boolean(me && me.trips), map: pins.length ? around(pins[0]) : null});
  settle();
  if (accounts()) {
    boxed(document.getElementById("joining").elements.code);
    document.getElementById("joining").onsubmit = e => { e.preventDefault(); joinBy(e.target, document.getElementById("joinmsg")); };
  }
  if (unknown.length) {
    unread(document.getElementById("unknown"), say(`有 ${unknown.length} 趟旅行加载失败。${cause(unknown[0])}。`,
      `${unknown.length === 1 ? "A trip" : `${unknown.length} trips`} couldn’t be loaded. ${cause(unknown[0])}`), () => route());
  }
  if (!starts) return;
  let pendingKey, lastRequest;
  document.getElementById("new").onsubmit = async e => {
    e.preventDefault();
    const form = e.currentTarget, button = form.querySelector("button");
    if (button.disabled) return;
    const f = new FormData(form), members = {};
    for (const pair of String(f.get("members") || "").split(/[,，]/)) {
      const [k, v] = pair.split("=").map(s => (s || "").trim());
      if (k && v) members[k] = v;
    }
    const body = {trip: f.get("trip"), title: f.get("title"), city: f.get("city"), zone: f.get("zone") || null, members,
      lang: EN ? "en" : "zh"};
    if (accounts()) {
      const request = JSON.stringify(body);
      if (request !== lastRequest) pendingKey = packed(crypto.getRandomValues(new Uint8Array(16)));
      lastRequest = request;
      body.key = pendingKey;
    }
    button.disabled = true;
    button.setAttribute("aria-busy", "true");
    const message = document.getElementById("msg");
    message.textContent = say("正在创建…", "Creating…");
    try {
      const t = await post("trips", body);
      if (round === paging) location.hash = "#/trip/" + t.trip;
    } catch (err) {
      message.textContent = cause(err);
      button.disabled = false;
      button.removeAttribute("aria-busy");
    }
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
    x.onerror = () => no(new Error(DROPPED));
    x.send(file);
  });
}

async function upload(trip, files, deviceName, visible, done) {
  // With accounts the service keeps a person's originals under their id and the name of the device.
  const roll = accounts() ? me.person + "." + deviceName : deviceName;
  const bar = document.getElementById("up"), msg = document.getElementById("upmsg");
  // The originals the trip holds already are not sent again, so nothing is sent until they are read.
  const listed = await api(`trips/${trip}/files`).catch(err => err);
  if (listed instanceof Error) {
    if (listed.message === SIGNED_OUT || !msg.isConnected) return;
    return failure(msg, say(`无法读取已有的原片，未上传任何文件。${cause(listed)}。`, `Couldn’t check the existing originals. Nothing was uploaded. ${cause(listed)}`),
      listed, () => upload(trip, files, deviceName, visible, done));
  }
  const have = new Set(listed.map(f => f.device + "/" + f.name + "/" + f.size));
  const todo = [...files].filter(f => !have.has(roll + "/" + f.name + "/" + f.size));
  const total = todo.reduce((a, f) => a + f.size, 0) || 1, sent = new Map();
  let next = 0, finished = 0, failed = 0, full = "";
  const show = () => {
    const bytes = [...sent.values()].reduce((a, b) => a + b, 0);
    bar.style.width = (100 * bytes / total).toFixed(1) + "%";
    msg.textContent = say(`已上传 ${finished} / ${todo.length}${failed ? `，${failed} 张上传失败` : ""}${files.length - todo.length ? `，${files.length - todo.length} 张已存在` : ""}${full ? `。${full}` : ""}`,
      `Uploaded ${finished} of ${todo.length}${failed ? `, ${failed} failed` : ""}${files.length - todo.length ? `, ${files.length - todo.length} already uploaded` : ""}${full ? `. ${full}` : ""}`);
  };
  async function worker() {
    while (next < todo.length) {
      const f = todo[next++];
      try {
        await sendFile(`${ROOT}trips/${trip}/files?device=${encodeURIComponent(deviceName)}&name=${encodeURIComponent(f.name)}&again=1${visible === "author" ? "&visible=author" : ""}`,
          f, n => { sent.set(f, n); show(); });
        sent.set(f, f.size); finished++;
      } catch (err) {
        failed++; console.warn(f.name, err);
        // An original refused for want of room leaves none for those after it.
        if (err.status === 507 || err.status === 403 || err.message === "storage-full") {
          full = limited(err.message) || (EN ? plain(err.message) : translate(FULL, err.message));
          next = todo.length;
        }
      }
      show();
    }
  }
  show();
  // Several uploads at once: a far server gives each connection little, and their sum much more.
  await Promise.all([1, 2, 3, 4].map(worker));
  done(finished, failed);
}

// What the service is doing to a day of a trip: making it, about to, or nothing.
const stage = (t, date) => (t.making || {})[date];
const doing = (t, date) => ({running: say("正在生成", "Creating…"), queued: say("排队中", "Queued")})[stage(t, date)] || "";
// Whether the prepare under way makes the days that wait once it is done.
const waits = t => Boolean(t.preparing && t.prepare_makes_days && (t.jobs || []).some(j =>
  j.kind === "prepare" && ["queued", "running"].includes(j.state) && !j.options?.book && !j.options?.maintenance && !j.options?.dates));
const booking = t => (t.jobs || []).find(j => j.kind === "make" && ["queued", "running"].includes(j.state));
// The parts a day leaves for later, named in a line, in Chinese with 和 before the last and in English with "and".
const PART = say({live: "实况照片", looks: "其他样式", video: "视频"}, {live: "the Live Photos", looks: "the other looks", video: "the movie"});
const parted = parts => {
  const names = parts.map(p => PART[p]), joined = names.length > 1 ? names.slice(0, -1).join(say("、", ", ")) + say("和", " and ") + names.at(-1) : names[0] || "";
  return EN ? joined.charAt(0).toUpperCase() + joined.slice(1) : joined;
};

// Private previews can be served with no-store. Keep only images still present in the fresh response.
function refreshPictures(panel, html) {
  const old = new Map([...panel.querySelectorAll("img")].map(img => [img.getAttribute("src"), img]));
  const next = document.createElement("template");
  next.innerHTML = html;
  const fragment = document.adoptNode(next.content);
  for (const img of fragment.querySelectorAll("img")) {
    const previous = old.get(img.getAttribute("src"));
    if (previous && previous.naturalWidth) img.replaceWith(previous);
  }
  panel.replaceChildren(fragment);
}

// The days of a trip, each by the picture that stands for it, with what the service is doing to it.
function cards(name, t) {
  const days = t.dates.map(d => {
    const made = t.days[d], src = made && !t.withheld ? face(name, d, made) : "", now = doing(t, d);
    const tag = now || (made && stale(made, t) ? (waits(t) ? say("等待更新", "Update pending") : say("需要更新", "Update needed"))
      : made && made.waits ? say("等待原片", "Waiting for originals") : "");
    return `<a class="card" href="#/day/${esc(name)}/${d}">${src ? `<img class="picture" loading="lazy" src="${esc(src)}" alt="" data-fly="day:${d}">`
        : `<div class="picture empty">${now || (made && t.withheld ? say("重新整理后可查看", "Available after sorting") : waits(t) ? say("等待生成", "Creation pending")
          : t.role === "viewer" ? say("尚未生成", "Not ready yet") : say("点此生成当天作品", "Create highlights"))}</div>`}
      <b>${say(`<span class="date">${dotted(d)}</span> ${weekday(d)}`, `<span class="date">${dated(d)}</span>`)}</b><span>${made
        ? `${esc(made.title || say(`${made.picks} 张精选`, many(made.picks, "pick")))}${tag ? ` · <i class="tag">${tag}</i>` : ""}` : now || waits(t) ? "" : say("尚未生成", "Not ready yet")}</span></a>`;
  }).join("");
  return days ? `<div class="cards">${days}</div>`
    : `<p class="quiet">${t.preparing ? say("正在整理照片，完成后各天会按日期显示在这里。", "Sorting photos. The days will appear here once that’s done.")
      : t.photos ? say("点「制作」生成每日作品或纪念册。", "Choose Make to create daily highlights or a book.") : say("先添加照片吧。", "Add photos to get started.")}</p>`;
}

// What the service is doing to a trip, in one line.
function progress(t) {
  const making = Object.keys(t.making || {}).length;
  if (t.preparing) return t.preparing === "queued" ? say("照片已加入整理队列。", "Your photos are queued for sorting.")
    : say("正在整理照片。", "Sorting photos.");
  if (booking(t)) return booking(t).state === "queued" ? say("纪念册排队中。", "Book queued.") : say("正在制作纪念册。", "Creating your book…");
  return making ? say(`正在为 ${making} 天的行程生成作品，完成一天就会在这里显示一天。`, `Creating highlights for ${many(making, "day")}. Each day will appear here as soon as it’s ready.`) : "";
}
function busy(box, t) {
  const text = progress(t), p = t.progress && t.progress.kind === (t.preparing ? "prepare" : booking(t) ? "make" : "day") ? t.progress : null;
  report(box, text, Boolean(text), p, p && p.date ? dated(p.date) : "");
}

// The timer of the next poll of the trip, and how many follows have begun, so that only the latest goes on.
let ticking, tracking = 0;
// How many pages have opened, so that the polls of a page stop once another opens.
let paging = 0;
// While the service prepares a trip or makes its days, or what the day of date leaves for later, a page follows the
// trip every few seconds until it is done. A poll that fails is made again at the next tick.
function track(t, then, date) {
  const here = location.hash, round = ++tracking;
  clearTimeout(ticking);
  if (!t.preparing && !booking(t) && !Object.keys(t.making || {}).length && !(date && (t.later || {})[date])) return;
  const current = () => round === tracking && location.hash === here;
  const tick = () => {
    ticking = setTimeout(async () => {
      if (!current()) return;
      const now = await api("trips/" + encodeURIComponent(t.trip)).catch(err => err);
      if (!current()) return;
      if (!(now instanceof Error)) { heard(); then(now); } else if (now.message !== SIGNED_OUT) { unheard(now); tick(); }
    }, 4000);
  };
  tick();
}

// The photograph a file belongs to, as the engine reads a roll: the stem of the original, in any case, which an edit
// gives by the rule of its name, IMG_Ennnn for IMG_nnnn and name_E for name, and a Live Photo's movie shares.
const family = name => {
  const stem = name.replace(/\.[^.]*$/, ""), apple = stem.match(/^(.*_)E(\d+)(?:~\d{8}T\d{6})?$/), other = stem.match(/^(.+)_E(?:~\d{8}T\d{6})?$/);
  return (apple ? apple[1] + apple[2] : other ? other[1] : stem).toLowerCase();
};
// What a trip says while an original withdrawn from it may still show in what it made, until a prepare ends well.
const held = t => !t.withheld || !t.prepared ? "" : t.preparing
  ? say("有原片被撤回，正在整理剩余照片。发起人可以重新制作纪念册。",
    "An original was withdrawn, and the remaining photos are being sorted again. The trip owner can create a new book.")
  : say("有原片被撤回，照片需要重新整理。整理完成前，每日作品和纪念册暂不开放。",
    "An original was withdrawn, so the photos need sorting again. Until then, the daily highlights and the book stay closed.");
// The language of the words a trip's pictures and book print beside its own: Chinese for a trip made before trips had one.
const lang = t => t.lang || "zh";
const LANG = say({zh: "中文", en: "英文"}, {zh: "Chinese", en: "English"});
const BOOK = say({"album.pdf": "纪念册 PDF", "spreads.pdf": "跨页 PDF", "review.html": "选片与调整", "adjustments.html": "调色前后对比"},
  {"album.pdf": "Book PDF", "spreads.pdf": "Spreads PDF", "review.html": "Review selections and edits", "adjustments.html": "Before and after colour adjustments"});
const books = (name, t) => t.withheld ? "" : t.book.map(f => `<a href="${ROOT}trips/${esc(name)}/book/${f}" target="_blank">${BOOK[f]}</a>`).join(" · ");
// A QR code of a text drawn as SVG, each row's runs of dark modules as rectangles of one path on its quiet zone, which
// the pages' styles colour.
const drawn = (text, label = say("邀请二维码", "Invitation QR code")) => {
  const rows = qr(text), n = rows.length;
  let d = "";
  rows.forEach((row, y) => {
    for (let x = 0; x < n; x++) {
      if (!row[x]) continue;
      let w = 1;
      while (row[x + w]) w++;
      d += `M${x} ${y}h${w}v1h-${w}z`;
      x += w - 1;
    }
  });
  return `<svg class="qr" viewBox="-4 -4 ${n + 8} ${n + 8}" role="img" aria-label="${label}"><rect x="-4" y="-4" width="${n + 8}" height="${n + 8}" rx="2"/><path d="${d}"/></svg>`;
};
// The service gives a link at the address its settings name, which friends outside its private network reach.
const linked = i => i.link || location.origin + location.pathname + "#/join/" + i.code;
// A trip's invite links, the latest first, each with its QR code, then the invites made before links asked, which let
// people in at once, with the uses they have left.
const invitesList = list => {
  const links = list.filter(i => i.asks).sort((a, b) => b.until.localeCompare(a.until)), before = list.filter(i => !i.asks);
  return (links.length ? `<h3>${say("邀请链接", "Invitation links")}</h3>${links.map(i => `<div class="invite">${drawn(linked(i))}<div class="about">
      <p>${ROLE[i.role] || esc(i.role)} · ${say(`有效期至 ${dateOf(i.until)}`, `valid until ${dateOf(i.until)}`)}</p>
      <div class="row"><input class="link" readonly value="${esc(linked(i))}"><button type="button" class="small" data-copy>${say("复制", "Copy")}</button>
        ${navigator.share ? `<button type="button" class="small light" data-share="${esc(i.role)}">${say("发给朋友", "Share")}</button>` : ""}
        <button type="button" class="small light" data-uninvite="${esc(i.id)}">${say("撤销链接", "Revoke link")}</button></div></div></div>`).join("")}` : "")
    + (before.length ? `<h3>${say("之前的邀请", "Previous invitations")}</h3><table>${before.map(i => `<tr><td>${ROLE[i.role] || esc(i.role)}</td>
      <td>${say(`还可使用 ${i.left} 次，有效期至 ${dateOf(i.until)}`, `${many(i.left, "use")} left, valid until ${dateOf(i.until)}`)}</td>
      <td><button class="small light" data-uninvite="${esc(i.id)}">${say("撤销链接", "Revoke link")}</button></td></tr>`).join("")}</table>` : "");
};
const WAY = say({link: "用链接", code: "用加入码"}, {link: "by link", code: "by code"});
// The requests to join a trip that wait for its organiser, the oldest first.
const askingTable = list => list.length ? `<h3>${say("待审批", "Pending requests")}</h3><table class="asks">${list.map(r => `<tr>
  <td><b>${esc(r.name)}</b><br><small>${[KIND[r.kind] || esc(r.kind), timed(r.asked), WAY[r.way] || esc(r.way), ROLE[r.role] || esc(r.role)].join(" · ")}</small></td>
  <td class="answers"><button class="small" data-answer="approve" data-id="${esc(r.id)}">${say("同意", "Approve")}</button><button class="small light" data-answer="decline" data-id="${esc(r.id)}">${say("拒绝", "Decline")}</button></td></tr>`).join("")}</table>` : "";

// What a field holds, copied by the clipboard where the page may use it, else as the browser copies what is selected.
async function copy(field, button) {
  const was = button.textContent;
  try {
    if (navigator.clipboard && isSecureContext) await navigator.clipboard.writeText(field.value);
    else { field.select(); if (!document.execCommand("copy")) throw new Error("no copy"); }
    button.textContent = say("已复制", "Copied");
  } catch { field.select(); button.textContent = say("已选中，请复制", "Selected. Copy it now."); }
  setTimeout(() => { button.textContent = was; }, 1800);
}

// A roll of originals, which with accounts the service names by the id of the person whose device sent it. A name
// in Chinese takes no space before 的, as before 定的.
const rolled = (d, names) => {
  if (!accounts() || d[8] !== ".") return d;
  const who = names[d.slice(0, 8)];
  return who ? say(`${who}${/[\u3400-\u9fff]$/.test(who) ? "" : " "}的 ${d.slice(9)}`, `${who}’s ${d.slice(9)}`)
    : say(`已离开成员的 ${d.slice(9)}`, `${d.slice(9)} (former member)`);
};
const initial = name => ([...String(name || "").trim()][0] || "?").toUpperCase();
const spanOf = dates => !dates.length ? "" : `${dates.length > 1 ? `${dated(dates[0])} – ${dated(dates.at(-1))}` : dated(dates[0])} · ${say(`${dates.length} 天`, many(dates.length, "day"))}`;
function underway(name, t, roll) {
  const n = t.photos || 0, a = n - (t.previews || 0), doing = progress(t), ready = t.withheld ? [] : t.dates.filter(d => t.days[d]);
  return `<div class="ways"><div><span class="pie" data-share="${n ? (a / n).toFixed(4) : 0}"></span><b>${esc(arrivals(a, n))}</b></div>
    ${roll ? Object.entries(t.devices || {}).map(([d, k]) => `<div><b>${esc(roll(d))}</b><span class="count">${k}</span></div>`).join("") : ""}</div>
    ${doing ? `<p class="progress">${esc(doing)}</p>` : ""}
    ${ready.length ? `<h2>${say("已生成", "Ready")}</h2><div class="ways">${ready.map(d => {
      const src = face(name, d, t.days[d]);
      return `<a href="#/day/${esc(name)}/${d}">${src ? `<img src="${esc(src)}" alt="">` : ""}<b>${esc(dated(d))}</b><small>${esc(t.days[d].title || "")}</small></a>`;
    }).join("")}</div>` : ""}
    ${books(name, t) ? `<p>${books(name, t)}</p>` : ""}`;
}
const bookRow = (name, t, owns) => `<div class="row">${owns ? `<button id="make" class="light"${booking(t) ? " disabled" : ""}>${say("制作纪念册", "Create book")}</button>` : ""}<span id="book">${books(name, t)}</span></div>
      ${owns ? `<p class="quiet" id="unbooked" hidden></p>` : `<p class="quiet">${say("纪念册由发起人制作。", "The trip owner creates the book.")}</p>`}`;
function requestMake(name, button, message, query, failed, done) {
  const ask = async () => {
    if (button.disabled) return;
    button.disabled = true;
    message.hidden = true;
    const job = await post(`trips/${name}/prepare${query}`).catch(err => err);
    if (!button.isConnected) return;
    if (job instanceof Error) {
      button.disabled = false;
      if (job.message !== SIGNED_OUT) failure(message, failed + cause(job), job, ask);
      return;
    }
    sink(button.closest("dialog"));
    const result = await watch(job, Boolean(query)).catch(() => null);
    if (!button.isConnected) return;
    button.disabled = false;
    if (result?.state === "done") done();
  };
  button.onclick = ask;
}
function booker(name, done = () => route()) {
  requestMake(name, byId("make"), byId("unbooked"), "?book=1", say("纪念册制作失败。", "Couldn’t create the book. "), done);
}

// What a photograph of the journal says of being sensitive: to everyone but its sender a blurred copy, which a tap
// shows unless it shows a child with nudity, and to its sender why others see it so, with a button that clears the
// check's flag or their own, or sets again what they cleared. One the operator hid says so and why to its sender.
function flagOf(r) {
  const s = r.sensitive, button = (value, label) => `<button type="button" class="small light" data-sensitive="${value}">${label}</button>`;
  if (r.held) return `<p class="flag">${say("运营者隐藏了这张照片，其他人看不到它。理由：", "The operator hid this photo, and nobody else sees it. The reason: ")}${esc(r.held.reason || "")}</p>`;
  if (!s) return "";
  if (s.blurred) return s.locked ? `<p class="flag">${say("这张照片已被隐藏。", "This photo is held back.")}</p>`
    : `<button type="button" class="small light reveal" data-reveal>${say("可能令人不适，轻点查看", "May be sensitive. Tap to see it")}</button>`;
  if (s.locked) return `<p class="flag">${say("这张照片可能有儿童裸露，其他人看不到它，作品里也不会用它。", "This photo may show a child with nudity. Nobody else sees it, and nothing the trip makes uses it.")}</p>`;
  if (s.cleared) return `<p class="flag">${say("你已取消敏感标记。", "You cleared the sensitive flag.")}</p>${button("null", say("重新标为敏感", "Mark sensitive again"))}`;
  return `<p class="flag">${s.by === "sender" ? say("你标为敏感。", "You marked this sensitive. ") : say("自动检查认为这张照片可能敏感。", "The automatic check found this photo may be sensitive. ")}${say("其他人看到的是模糊图，作品里不会用它。", "Others see it blurred, and nothing the trip makes uses it.")}</p>
    ${button(s.by === "sender" ? "null" : "false", s.by === "sender" ? say("取消标记", "Unmark") : say("不是敏感照片", "It isn’t sensitive"))}`;
}

let stopRecording = () => {};
window.addEventListener("pagehide", () => stopRecording());

function recordGrid(name, records, names, canMake) {
  const labels = say({photo: "照片", clip: "视频", voice: "录音", words: "文字", place: "地点"},
    {photo: "Photo", clip: "Video", voice: "Voice note", words: "Note", place: "Place"});
  const voice = duration => {
    const seconds = Number.isFinite(duration) && duration > 0 ? Math.max(1, Math.round(duration)) : 0;
    const label = seconds ? say(`录音，${seconds} 秒`, `Voice note, ${many(seconds, "second")}`) : labels.voice;
    return `<button type="button" class="voice-note" data-play="audio" aria-label="${say("播放", "Play ")}${label}"><span data-seconds="${seconds}">
      <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" stroke="currentColor" stroke-width="2" stroke-linecap="round">
        <path d="M4 8Q6 10 4 12 M8 5Q13 10 8 15 M12 2Q20 10 12 18"/></svg></span>
      ${seconds ? `<time datetime="PT${seconds}S">${seconds}″</time>` : labels.voice}</button>`;
  };
  const groups = new Map();
  for (const r of records) {
    const date = /^\d{4}-\d{2}-\d{2}/.exec(r.at)?.[0] || "";
    if (!groups.has(date)) groups.set(date, []);
    groups.get(date).push(r);
  }
  const tile = r => {
    const time = /^\d{4}-\d{2}-\d{2}[T ](\d{2}:\d{2})/.exec(r.at)?.[1];
    const who = r.mine ? say("我", "Me") : names[r.person];
    const stamp = [time, who, r.visible === "author" && say("仅自己可见", "Only me")].filter(Boolean).map(esc).join(" · ");
    const label = labels[r.kind] || say("记录", "Entry");
    const picture = r.kind === "photo" && /^[0-9a-f]{32}$/.test(r.id);
    return `<li data-entry="${esc(r.id)}"${picture && r.sensitive?.blurred ? ' class="blurred"' : ""}>${picture
      ? `<img loading="lazy" decoding="async" src="${ROOT}trips/${esc(name)}/records/${esc(encodeURIComponent(r.id))}" alt="${esc(label)}">`
      : r.kind === "voice" ? voice(r.seconds)
      : r.kind === "clip" ? `<button type="button" class="light" data-play="video">▶ ${say("播放视频", "Play video")}</button>`
      : `<div class="entry"><b>${esc(label)}</b>${r.text ? `<p>${esc(r.text)}</p>` : ""}</div>`}
      ${picture ? flagOf(r) : ""}<small>${stamp}</small></li>`;
  };
  return [...groups.keys()].sort().reverse().map(date => {
    const items = groups.get(date).sort((a, b) => String(a.at).localeCompare(String(b.at)));
    const visual = items.some(r => r.kind === "photo" || r.kind === "clip");
    return `<section class="record-day"><div class="row"><h2>${date ? esc(dated(date)) : say("日期不详", "Date unknown")}<small>${items.length}</small></h2>
      ${date && visual && canMake ? `<button class="small light" data-create-day="${date}">${say("制作这一天", "Make this day")}</button>` : ""}</div>
      <p class="quiet" role="status" hidden></p><ul class="record-grid">${items.map(tile).join("")}</ul></section>`;
  }).join("") || `<p class="quiet">${canMake ? say("还没有记录。点 + 添加照片或视频。", "No entries yet. Use + to add photos or videos.") : say("还没有共享记录。", "No shared entries yet.")}</p>`;
}

function recordMap(name, records, panel) {
  const located = records.filter(r => r.mine && placeable(r.gps) && /^[0-9a-f]{32}$/.test(r.id));
  if (!located.length) return null;
  const points = located.map(r => unit(r.gps)), fit = aim(points, 180), pins = [];
  for (const r of located) {
    const u = unit(r.gps);
    const near = pins.find(p => Math.hypot(p.u[0] - u[0], p.u[1] - u[1]) * fit.s < 76);
    if (near) { near.count++; continue; }
    const label = dated(r.at.slice(0, 10)), time = r.at.slice(11, 16);
    pins.push({u, href: "#/trip/" + encodeURIComponent(name), key: "entry:" + r.id, count: 1,
      label, small: time, name: label + " " + time, src: r.kind === "photo" ? ROOT + "trips/" + name + "/records/" + r.id : "",
      open() {
        flip("time");
        panel.querySelector(`[data-entry="${r.id}"]`)?.scrollIntoView({block: "center", behavior: still() ? "instant" : "smooth"});
      }});
  }
  return {kind: "trip", pins, least: 180, line: points,
    note: say("按记录时间连线，仅自己可见", "Your locations, connected in time order")};
}

function tripMap(name, t) {
  if (t.withheld) return null;
  const days = t.dates.filter(d => t.days[d] && placeable(t.days[d].centre)), groups = [];
  for (const d of days) {
    const at = t.days[d].centre, near = groups.find(g => apart(g.at, at) < 3000);
    if (near) near.days.push(d); else groups.push({at, days: [d]});
  }
  const pins = groups.map(g => ({at: g.at, u: unit(g.at), href: `#/day/${esc(name)}/${g.days[0]}`, key: `day:${g.days[0]}`, src: face(name, g.days[0], t.days[g.days[0]]),
    name: g.days.map(dated).join(", "), label: dated(g.days[0]), small: g.days.length > 1 ? "" : t.days[g.days[0]].title || "", count: g.days.length}));
  const spread = spanned(widest(groups.map(g => g.at)));
  return {kind: "trip", pins, line: days.map(d => unit(t.days[d].centre)), least: 30e3,
    note: pins.length > 1 ? say(`按日期顺序连线，并非实际路线 · 都在 ${spread} 内`, `Lines join the days in order, not the route taken · all within ${spread}`) : say("按这趟旅行缩放", "Fitted to this trip")};
}

async function trip(name) {
  const round = paging;
  const t = await api("trips/" + name);
  if (round !== paging) return;
  // Every device of a household owns every trip. With accounts a viewer looks, and only the owner makes the book,
  // invites, takes people out and removes the trip.
  const role = t.role || "owner", adds = role !== "viewer" && !t.recovery, owns = role === "owner";
  let [people, invites, asked] = accounts() && !t.recovery ? await Promise.all([api(`trips/${name}/people`), ...(owns ? [api(`trips/${name}/invites`), api(`trips/${name}/requests`)] : [])])
    : [[]];
  if (round !== paging) return;
  invites ||= [];
  asked ||= [];
  const names = Object.fromEntries(people.map(p => [p.person, p.name])), others = people.some(p => !p.you);
  const folk = () => people.map(p => `<tr><td>${esc(p.name)}${p.you ? say("（你）", " (you)") : ""}</td><td>${ROLE[p.role] || esc(p.role)}</td><td>${p.role !== "owner" && (owns || p.you)
    ? `<button class="small light" data-out="${esc(p.person)}">${p.you ? say("离开这趟旅行", "Leave this trip") : say("移出", "Remove")}</button>` : ""}</td></tr>`).join("");
  const folks = () => say(`${people.length} 位`, many(people.length, "person", "people")) + (asked.length ? say(` · ${asked.length} 个申请`, ` · ${asked.length} pending`) : "");
  // Whether the trip's faces are told apart, which waits until everyone in it agreed, and the caller's own answer.
  let faces = accounts() && !t.recovery ? await api(`trips/${name}/faces`).catch(() => null) : null;
  if (round !== paging) return;
  const facing = () => {
    if (!faces || faces.never) return "";
    const mine = faces.people.find(p => p.you)?.agreed, left = faces.people.filter(p => !p.agreed).map(p => p.name || "?");
    return `<h3>${say("人脸识别", "Face recognition")}</h3><p class="quiet">${say("梧桐记会在这趟旅行的照片中找出多次出现的人脸，让每天的作品多保留一些旅伴的照片。它只在这趟旅行内比对人脸，不与其他旅行或任何外部资料比对，只认出有人标记过的成员，也不会为旅行以外的任何人标注姓名。只有全员同意时才会开启。有人撤回同意，或有尚未同意的人加入时，识别会立即停止，识别结果也会删除。",
        "Sycamo looks for faces that appear in several of this trip’s photos, so that each day keeps more photos of your travel companions. It compares faces only within this trip, never with other trips or anything outside it, names only the members someone has marked and never names anyone outside the trip. It is on only while everyone in the trip agrees. If anyone withdraws consent, or someone joins who hasn’t agreed, recognition stops at once and its results are deleted.")}</p>
      <p class="quiet">${faces.on ? say("全员已同意，人脸识别已开启。", "Everyone has agreed. Face recognition is on.")
        : say(`尚未开启，正在等待${left.join("、")}同意。`, `Face recognition is off. Waiting for consent from ${left.join(", ")}.`)}</p>
      <div class="row"><button class="small light" data-faces="${mine ? "no" : "yes"}">${mine ? say("撤回同意", "Withdraw consent") : say("我同意", "I agree")}</button></div>`;
  };
  const roll = d => rolled(d, names);
  const counts = now => `${esc(now.city)} · ${say(`${now.photos} 张照片`, many(now.photos, "photo"))}${Object.keys(now.devices).length
    ? say("（", " (") + Object.entries(now.devices).map(([d, n]) => esc(roll(d)) + " " + n).join(say("，", ", ")) + say("）", ")") : ""}`;
  const deviceName = localStorage.getItem("device:" + name) || "";
  const peopleTitle = owns ? say("同行的人与邀请", "People and invitations") : say("同行的人", "People");
  const showRecords = !document.documentElement.dataset.root;
  const last = !t.withheld && Object.keys(t.days).at(-1), cover = last ? face(name, last, t.days[last], true) : "";
  view.innerHTML = `<div class="lede">${cover ? `<img class="cover" src="${esc(cover)}" alt="" data-head data-fly="trip:${esc(name)}">` : ""}<div class="meta">
      ${t.dates.length ? `<p class="eyebrow">${esc(spanOf(t.dates))}</p>` : ""}<h1>${esc(t.title)}</h1>
      <p class="quiet" id="counts">${counts(t)}</p>
      ${accounts() && !t.recovery ? `<button type="button" class="folks" data-sheet="people"><span class="initials" aria-hidden="true">${people.slice(0, 4).map(p => `<i>${esc(initial(p.name))}</i>`).join("")}</span>
        <span>${peopleTitle}</span><small id="folks">${folks()}</small></button>` : ""}</div></div>
    <div class="notice" id="held"${held(t) ? "" : " hidden"}>${held(t)}</div>
    ${t.reports ? `<div class="notice">${say(`这趟旅行有 ${t.reports} 张照片被举报，运营者会审核。`, `${many(t.reports, "photo")} in this trip ${t.reports === 1 ? "was" : "were"} reported. The service’s operator will review ${t.reports === 1 ? "it" : "them"}.`)}</div>` : ""}
    ${adds ? `<p class="quiet" id="onlyme" hidden></p>` : ""}
    <div class="quiet progress" id="progress" hidden></div>
    ${showRecords ? `<div class="row record-nav"><div class="scope"${t.recovery ? " hidden" : ""} role="group" aria-label="${say("旅行内容", "Trip contents")}">
      <button id="entries" aria-pressed="true" aria-controls="records">${say("记录", "Records")}</button>
      <button id="highlights" aria-pressed="false" aria-controls="days">${say("作品", "Highlights")}</button></div>
      <button id="refresh-records" class="small light">${say("刷新", "Refresh")}</button></div>
      <div id="records"><p class="quiet" role="status">${say("正在加载记录…", "Loading records…")}</p></div>` : `<h2>${say("每一天", "Days")}</h2>`}
    <div id="days"${showRecords ? " hidden" : ""}><div id="readybooks" class="row"${books(name, t) ? "" : " hidden"}>${books(name, t)}</div>
      <div id="daycards">${cards(name, t)}</div></div>
    ${adds ? sheet("addsheet", say("添加到这趟旅行", "Add to this trip"), `<div class="row"><label class="button" for="files">${say("添加照片", "Add photos")}</label><input id="files" type="file" multiple accept="image/*,video/*,.heic,.heif,.mov,.aae" hidden>
      ${accounts() ? `<label class="seen">${say("谁可以看", "Visible to")}<select id="audience"><option value="trip">${say("这趟旅行的所有成员", "Everyone in this trip")}</option>
        <option value="author"${others ? "" : " selected"}>${say("仅自己可见", "Only me")}</option></select></label>` : ""}</div>
    <div id="upbox" hidden><div class="bar"><i id="up"></i></div><p id="upmsg" class="quiet"></p></div>
    <label>${say("设备名称（如 camera 或 phone-a，同一台设备请始终使用同一个名称）", "Device name (use the same name each time, such as camera or phone-a)")}</label><input id="device" value="${esc(deviceName)}" placeholder="camera">`) : ""}
    ${adds || t.book.length ? sheet("makesheet", MAKE, `
      ${adds ? `<div class="row"><button id="prepare">${t.prepare_makes_days === false ? say("整理照片", "Sort photos") : say("为每一天制作组图", "Create highlights for all days")}</button></div>
        <p class="quiet" id="unsorted" role="status" hidden></p>` : ""}
      ${bookRow(name, t, owns)}
      ${adds ? `<label>${say("封面、组图和纪念册的语言", "Language for covers, carousels and the book")}</label>${owns
        ? `<select id="printed"><option value="zh"${lang(t) === "zh" ? " selected" : ""}>中文</option><option value="en"${lang(t) === "en" ? " selected" : ""}>English</option></select>
          <p class="quiet" id="printedmsg"></p>` : `<p class="quiet">${LANG[lang(t)]}</p>`}` : ""}
      `) : ""}
    ${sheet("waysheet", UNDERWAY, `<div id="ways">${underway(name, t, roll)}</div>
      ${adds || t.recovery ? `<details class="fold" id="originals"><summary>${say("原片", "Originals")}<small>${t.recovery ? say("可撤回原片", "Withdraw originals") : accounts() ? owns ? say("可撤回这里列出的任意原片，也可更改自己上传的原片的可见范围", "Withdraw any original listed here, or change who can see your own")
      : say("可撤回自己上传的原片，或更改可见范围", "Withdraw your originals or change who can see them") : say("可撤回任意原片", "Withdraw any original")}</small></summary><div id="sent"></div></details>` : ""}
      ${adds && t.jobs.length ? `<table><tr><th>${say("最近的任务", "Recent tasks")}</th><th>${say("结果", "Result")}</th><th>${say("用时", "Duration")}</th></tr>${t.jobs.map(j => `<tr><td>${esc(j.kind)} ${esc(j.options && j.options.date || "")}</td><td>${esc(j.state)}${j.exit ? " · " + j.exit : ""}</td><td>${j.seconds ? j.seconds + say(" 秒", " s") : ""}</td></tr>`).join("")}</table>` : ""}`)}
    ${accounts() && !t.recovery ? sheet("people", peopleTitle, `
      ${owns ? `<div id="asking">${askingTable(asked)}</div>` : ""}
      <table id="folk">${folk()}</table>
      <div id="faces">${facing()}</div>
      ${owns ? `<h3>${say("邀请朋友", "Invite friends")}</h3><p class="quiet">${say("有人通过链接、二维码或加入码申请后，你会在上方看到申请。你同意后，对方才能加入。链接旁会显示有效期，加入码每分钟更新。",
          "When anyone uses a link, QR code or join code, their request appears above. They can join once you approve it. Each link shows its expiry date. The code changes every minute.")}</p>
        <form class="box" id="invite"><label>${say("邀请身份", "Invite as")}</label><select name="role">
          <option value="contributor">${say("参与者，可添加和整理照片、编辑每日文字", "Contributor · Add and sort photos, edit daily captions")}</option><option value="viewer">${say("观看者，可查看每日作品、下载组图和视频", "Viewer · View highlights and download carousels and movies")}</option></select>
        <div class="row"><button>${say("生成邀请链接", "Create invitation link")}</button><button type="button" class="light" id="show">${say("显示加入码", "Show join code")}</button></div>
        <p class="quiet" id="invited" hidden></p><div id="shown" hidden></div></form>
        <div id="invites">${invitesList(invites)}</div>` : ""}`) : ""}
    ${settings(owns ? `<div class="row"><button id="drop" class="light danger">${say("删除这趟旅行", "Delete this trip")}</button></div>` : "")}`;
  const $ = id => document.getElementById(id);
  shares(view);
  busy($("progress"), t);
  let kept = () => {};
  let latest = t, journalMap = null, lastRecords;
  const pinned = m => (m ? m.pins.map(p => [p.key, p.src, p.u, p.count].join()).join("|") : "");
  let charted = pinned(tripMap(name, t));
  let rendered = cards(name, t);
  const update = now => {
    latest = now;
    $("counts").innerHTML = counts(now);
    $("held").hidden = !held(now);
    $("held").textContent = held(now);
    busy($("progress"), now);
    const next = cards(name, now);
    if (rendered !== next) refreshPictures($("daycards"), rendered = next);
    $("readybooks").innerHTML = books(name, now);
    $("readybooks").hidden = !$("readybooks").innerHTML;
    $("ways").innerHTML = underway(name, now, roll);
    shares($("ways"));
    if ($("book")) $("book").innerHTML = books(name, now);
    if ($("make")) $("make").disabled = Boolean(booking(now));
    const m = journalMap && !panel?.hidden ? journalMap : tripMap(name, now);
    if (pinned(m) !== charted) { charted = pinned(m); canvas({...level, arrived: arrivedOf(now), map: m, again: true}); } else docked(arrivedOf(now));
    kept(now);
    track(now, update);
  };
  const panel = $("records"), heading = $("counts");
  const select = records => {
    if (!panel) return;
    if (!records) stopRecording();
    panel.hidden = !records;
    $("days").hidden = records;
    $("entries").setAttribute("aria-pressed", String(records));
    $("highlights").setAttribute("aria-pressed", String(!records));
    if (journalMap) {
      const map = records ? journalMap : tripMap(name, latest);
      charted = pinned(map);
      canvas({...level, map, again: true});
    }
  };
  const refresh = async () => {
    const found = await api("trips/" + name, {cache: "no-store"}).catch(err => err);
    if (!heading.isConnected) return;
    if (!(found instanceof Error)) update(found);
    else if (found.message !== SIGNED_OUT) unheard(found);
  };
  const made = () => { select(false); refresh(); };
  let generation = 0;
  const loadRecords = async () => {
    if (!panel?.isConnected) return;
    const request = ++generation;
    $("refresh-records").disabled = true;
    const records = await api(`trips/${name}/records`, {cache: "no-store"}).catch(err => err);
    if (!panel.isConnected || generation !== request) return;
    $("refresh-records").disabled = false;
    if (records instanceof Error) {
      if (records.status === 401 || records.status === 403 || records.status === 404) {
        journalMap = null;
        charted = "";
        canvas({...level, map: null, again: true});
      } else if (lastRecords) {
        unheard(records);
        return;
      }
      stopRecording();
      panel.innerHTML = '<p class="quiet" role="status"></p>';
      if (records.message !== SIGNED_OUT) failure(panel.firstChild, say("无法读取记录。", "Couldn’t load the records. ") + cause(records), records, loadRecords);
      return;
    }
    const next = recordGrid(name, records, names, adds);
    if (next !== lastRecords || !panel.querySelector(".record-day")) {
      stopRecording();
      refreshPictures(panel, next);
      if (t.recovery) panel.querySelectorAll("[data-sensitive]").forEach(button => button.remove());
      for (const bubble of panel.querySelectorAll(".voice-note [data-seconds]")) {
        bubble.style.flexGrow = Math.sqrt(Math.max(0, Math.min(60, +bubble.dataset.seconds) - 1) / 59);
      }
      lastRecords = next;
    }
    journalMap = recordMap(name, records, panel);
    const map = journalMap && !panel.hidden ? journalMap : tripMap(name, latest);
    if (charted !== pinned(map)) {
      charted = pinned(map);
      canvas({...level, map, again: true});
    }
    for (const button of panel.querySelectorAll("[data-create-day]")) {
      requestMake(name, button, button.closest("section").querySelector("p"), "?date=" + button.dataset.createDay,
        say("当天作品生成失败。", "Couldn’t create the highlights. "), made);
    }
  };
  if (panel) {
    panel.addEventListener("click", async e => {
      const reveal = e.target.closest("[data-reveal]"), mark = e.target.closest("[data-sensitive]"), li = e.target.closest("li[data-entry]");
      const play = e.target.closest("[data-play]");
      if (play && li) {
        stopRecording();
        const player = document.createElement(play.dataset.play);
        player.controls = player.playsInline = true;
        player.setAttribute("aria-label", play.getAttribute("aria-label") || play.textContent);
        play.hidden = true;
        play.after(player);
        stopRecording = () => {
          stopRecording = () => {};
          player.onerror = player.onended = null;
          player.pause();
          player.removeAttribute("src");
          player.load();
          player.remove();
          play.hidden = false;
        };
        player.onended = stopRecording;
        player.onerror = () => {
          stopRecording();
          play.textContent = say("无法播放，重试", "Retry playback");
        };
        player.src = ROOT + "trips/" + encodeURIComponent(name) + "/records/" + encodeURIComponent(li.dataset.entry) + "/play";
        player.play().catch(() => {});
      } else if (reveal && li) {
        const img = li.querySelector("img");
        img.src = img.getAttribute("src").split("?")[0] + "?reveal=1";
        li.classList.remove("blurred");
        reveal.remove();
      } else if (mark && li) {
        mark.disabled = true;
        try {
          await post(`trips/${encodeURIComponent(name)}/developed/${li.dataset.entry}`, {sensitive: JSON.parse(mark.dataset.sensitive)});
          loadRecords();
        } catch (err) {
          mark.disabled = false;
          if (err.message !== SIGNED_OUT) alert(say("没能保存。", "Couldn’t save that. ") + cause(err));
        }
      }
    });
    panel.addEventListener("error", e => {
      if (e.target.matches("img")) e.target.replaceWith(Object.assign(document.createElement("div"),
        {className: "entry", textContent: say("暂无预览", "Preview unavailable")}));
    }, true);
    $("entries").onclick = () => {
      if (panel.hidden) { select(true); loadRecords(); }
    };
    $("highlights").onclick = () => select(false);
    $("refresh-records").onclick = () => { if (!panel.hidden) loadRecords(); refresh(); };
    select(!last && !books(name, t));
    if (!panel.hidden) loadRecords();
  }
  if (adds) {
    const deviceInput = $("device");
    deviceInput.onchange = () => localStorage.setItem("device:" + name, deviceInput.value.trim());
    $("files").onchange = e => {
      let d = deviceInput.value.trim();
      if (!d) {
        d = (prompt(say("照片来自哪台设备？请输入设备名称，例如 camera 或 phone-a。以后从同一台设备上传时，请沿用这个名称。",
          "Which device took these photos? Enter a name such as camera or phone-a. Use the same name each time you upload from this device."), matchMedia("(pointer: coarse)").matches ? "phone" : "camera") || "").trim();
        if (!d) return;
        deviceInput.value = d; localStorage.setItem("device:" + name, d);
      }
      // With accounts the service puts the person's id before the name, and the two keep within forty letters.
      const most = accounts() ? 31 : 40;
      if (!new RegExp(`^[A-Za-z0-9][A-Za-z0-9._-]{0,${most - 1}}$`).test(d)) {
        alert(say(`设备名最多 ${most} 个字符，仅限英文字母、数字、点、连字符和下划线`, `Use up to ${most} letters, digits, dots, hyphens or underscores.`));
        return;
      }
      $("upbox").hidden = false;
      // The photographs chosen are held apart from the field, which may then take the same ones again.
      const chosen = [...e.target.files], seen = $("audience") ? $("audience").value : "trip";
      e.target.value = "";
      upload(name, chosen, d, seen, (sent, missed) => {
        if (!deviceInput.isConnected) return;
        if (!missed) { $("upbox").hidden = true; sink($("addsheet")); }
        if (sent) { select(true); loadRecords(); refresh(); }
      });
    };
    requestMake(name, $("prepare"), $("unsorted"), "", say("照片整理失败。", "Couldn’t sort photos. "), made);
  }
  if (adds || t.recovery) {
    // The originals the caller may withdraw, each photograph once with its files, read when the fold opens.
    const sent = $("sent"), originals = $("originals");
    const list = async () => {
      const open = new Set([...sent.querySelectorAll("details[open]")].map(d => d.dataset.roll));
      const files = (await api(`trips/${name}/files`)).filter(f => owns || f.person === me.person), rolls = {};
      for (const f of files) ((rolls[f.device] ||= {})[family(f.name)] ||= []).push(f);
      sent.innerHTML = Object.entries(rolls).map(([d, photos]) => `<details class="fold near" data-roll="${esc(d)}"${open.has(d) ? " open" : ""}>
        <summary>${esc(roll(d))}<small>${say(`${Object.keys(photos).length} 张`, many(Object.keys(photos).length, "photo"))}</small></summary><table>${Object.values(photos).map(fs => {
          const only = fs.some(f => f.visible === "author"), mine = accounts() && !t.recovery && fs[0].person === me.person, named = esc(fs.map(f => f.name).join(say("、", ", ")));
          return `<tr><td>${fs.map(f => esc(f.name)).join("<br>")}${only ? `<br><small class="quiet">${say("仅自己可见", "Only me")}</small>` : ""}</td><td class="size">${sized(fs.reduce((a, f) => a + f.size, 0))}</td>
          <td><div class="acts">${mine ? `<button class="small light" data-seen="${only ? "trip" : "author"}" data-of="${esc(fs[0].sha256)}" data-names="${named}">${only
            ? say("设为所有成员可见", "Share with everyone in this trip") : say("仅自己可见", "Only me")}</button>` : ""}<button class="small light" data-sha="${esc(fs[0].sha256)}" data-names="${named}">${say("撤回", "Withdraw")}</button></div></td></tr>`;
        }).join("")}</table></details>`).join("")
        || `<p class="quiet">${owns ? say("这趟旅行还没有原片。", "This trip has no originals yet.") : say("你还没为这趟旅行上传过原片。", "You haven’t uploaded any originals to this trip yet.")}</p>`;
    };
    const read = () => list().catch(err => {
      if (err.message !== SIGNED_OUT) failure(sent, say(`无法加载原片。${cause(err)}。`, `Couldn’t load originals. ${cause(err)}`), err, read);
    });
    originals.ontoggle = () => { if (originals.open) read(); };
    // Who sees photographs the caller sent: everyone in the trip, or the caller alone, whose photographs the days of
    // a trip with anyone else in it are made without.
    const show = async (shas, visible) => {
      for (let i = 0; i < shas.length; i += 10000) await post(`trips/${name}/files/visible`, {shas: shas.slice(i, i + 10000), visible});
      if (originals.open) await list();
      loadRecords();
      update(await api("trips/" + name));
    };
    kept = now => {
      if (t.recovery) return;
      const box = $("onlyme"), n = now.only_me || 0;
      box.hidden = !n;
      if (!n) return;
      box.innerHTML = `<span>${others ? say(`你有 ${n} 张照片仅自己可见。你看到的当天作品会包含它们，其他成员看到的作品和纪念册都不包含这些照片。`, `You keep ${many(n, "photo")} to yourself. You see them in the days they fall on, and everyone else’s days and the book leave them out.`)
        : say(`你有 ${n} 张照片仅自己可见。其他人加入后，你看到的作品仍会包含它们，其他成员看到的作品和纪念册不会包含这些照片。`, `You keep ${many(n, "photo")} to yourself. Once anyone else joins, you’ll still see them in your days, but their days and the book will leave them out.`)}</span>
        <button class="small light" id="everyone">${say("全部设为所有成员可见", "Share all with everyone in this trip")}</button>`;
      $("everyone").onclick = async e => {
        e.target.disabled = true;
        try {
          const own = (await api(`trips/${name}/files`)).filter(f => f.person === me.person && f.visible === "author");
          await show([...new Set(own.map(f => f.sha256))], "trip");
        } catch (err) { e.target.disabled = false; if (err.message !== SIGNED_OUT) alert(say("更改失败。", "Couldn’t save changes. ") + why(err)); }
      };
    };
    kept(t);
    sent.onclick = async e => {
      const seen = e.target.closest("[data-seen]");
      if (seen) {
        if (seen.dataset.seen === "author" && others && !confirm(say(`将 ${seen.dataset.names} 设为仅自己可见？重新制作后，其他成员看到的作品和纪念册将不再包含这张照片。`,
          `Make ${seen.dataset.names} visible only to you? Everyone else’s days and the book will leave it out once they are made again.`))) return;
        seen.disabled = true;
        try { await show([seen.dataset.of], seen.dataset.seen); }
        catch (err) { seen.disabled = false; if (err.message !== SIGNED_OUT) alert(say("更改失败。", "Couldn’t save changes. ") + why(err)); }
        return;
      }
      const button = e.target.closest("[data-sha]");
      if (!button || !confirm(say(`撤回 ${button.dataset.names}？这会删除原片。重新制作的作品将不再包含这张照片。已做好的纪念册会删除，发起人可以重新制作。`,
        `Withdraw ${button.dataset.names}? This deletes the original. New highlights won’t include it. Any book already made is deleted, and the trip owner can make it again.`))) return;
      button.disabled = true;
      try {
        await post(`trips/${name}/files/${button.dataset.sha}/remove`);
        loadRecords();
        await list();
        update(await api("trips/" + name));
      } catch (err) { button.disabled = false; alert(say("撤回失败。", "Couldn’t withdraw the original. ") + why(err)); }
    };
  }
  if (owns && !t.recovery) {
    booker(name, made);
    let printed = lang(t);
    $("printed").onchange = async e => {
      const chosen = e.target.value;
      e.target.disabled = true;
      try {
        await post(`trips/${name}/lang`, {lang: chosen});
        printed = chosen;
        $("printedmsg").textContent = say("语言已更改。新生成的每日作品和纪念册会使用新语言。已有作品需重新生成才会更新。",
          "Language updated. Highlights and books made from now on use it. Highlights already made change when they are made again.");
        update(await api("trips/" + name));
      } catch (err) { e.target.value = printed; $("printedmsg").textContent = say("更改失败。", "Couldn’t save changes. ") + why(err); }
      e.target.disabled = false;
    };
  }
  if (owns) {
    $("drop").onclick = async () => {
      const typed = prompt(say(`这趟旅行及其记录和作品将永久删除。${others ? "其他成员的私人记录会转到他们各自的账号中。" : ""}请输入“${t.title}”确认删除。`,
        `This permanently deletes the trip, its records and creations. ${others ? "Other members keep their private records in their own accounts. " : ""}Type “${t.title}” to confirm.`));
      if (typed === null) return;
      if (typed.trim() !== t.title.trim()) return alert(say("标题不匹配，未删除旅行。", "The title didn’t match. Nothing was deleted."));
      try { await post(`trips/${name}/remove`); location.hash = "#/"; }
      catch (err) {
        alert(err.status === 409 ? say("这趟旅行还有任务在排队或处理中，请等任务全部完成后再删除。", "Wait for all queued and running tasks to finish before deleting this trip.")
          : say("删除失败。", "Couldn’t delete the trip. ") + why(err));
      }
    };
  }
  if (accounts() && !t.recovery) {
    const fold = $("people"), round = paging, current = () => round === paging && fold.isConnected;
    // The requests that wait and the people in the trip, read again every few seconds while the fold is open, as
    // people ask and join.
    let polling, drawnAsks = askingTable(asked), drawnFolk = folk();
    const asks = async () => {
      const [now, here] = await Promise.all([owns ? api(`trips/${name}/requests`) : asked, api(`trips/${name}/people`)]);
      if (!current()) return;
      asked = now;
      people = here;
      if (askingTable(asked) !== drawnAsks) $("asking").innerHTML = drawnAsks = askingTable(asked);
      if (folk() !== drawnFolk) $("folk").innerHTML = drawnFolk = folk();
      $("folks").textContent = folks();
    };
    const poll = () => {
      clearTimeout(polling);
      polling = setTimeout(() => {
        if (current() && fold.open) asks().then(() => { heard(); poll(); }, err => { if (err.message !== SIGNED_OUT) { unheard(err); poll(); } });
      }, 4000);
    };
    // The trip's join code, asked for again as each one ends, since it works only while a page shows it, with the
    // seconds it has left and a pie of them. It goes once the fold closes or the page does.
    const shown = $("shown");
    let ticker = null, ends = 0, step = 60, fetching = false;
    const unshow = () => {
      if (!ticker) return;
      clearInterval(ticker);
      ticker = null;
      shown.hidden = true;
      shown.replaceChildren();
      post(`trips/${name}/code/remove`).catch(() => {});
    };
    const code = async () => {
      fetching = true;
      const made = await post(`trips/${name}/code`, {role: $("invite").elements.role.value}).catch(err => err);
      fetching = false;
      if (!ticker) return;
      if (made instanceof Error) {
        if (made.message === SIGNED_OUT || made.status && made.status < 500) {
          unshow();
          $("invited").hidden = false;
          $("invited").textContent = say(`加入码已失效。${cause(made)}。`, `The join code is no longer active. ${cause(made)}`);
          return;
        }
        ends = performance.now() + 3000;
        $("codeabout").textContent = say(`无法获取新的加入码。${cause(made)}。正在重试…`, `Couldn’t get the next code. ${cause(made)} Retrying…`);
        return;
      }
      step = made.step;
      ends = performance.now() + made.left * 1000;
      $("digits").textContent = `${made.code.slice(0, 3)} ${made.code.slice(3)}`;
      $("codestep").hidden = false;
      $("codeabout").textContent = made.paused ? say("加入码输入错误次数过多，已暂停使用 10 分钟。", "Too many incorrect attempts. This code is disabled for everyone for 10 minutes.")
        : say(`输入此码的人会申请以${ROLE[made.role]}身份加入。只有本页显示此码时才有效。`, `Anyone who enters it asks to join as a ${ROLE[made.role].toLowerCase()}. It works only while this page shows it.`);
      tick();
    };
    const tick = () => {
      if (!current() || !fold.open) return unshow();
      const left = Math.max(0, (ends - performance.now()) / 1000), whole = Math.ceil(left), pie = $("codepie");
      pie.style.setProperty("--share", Math.min(1, left / step).toFixed(4));
      pie.setAttribute("aria-valuemax", step);
      pie.setAttribute("aria-valuenow", whole);
      pie.setAttribute("aria-valuetext", say(`剩余 ${whole} 秒`, `${many(whole, "second")} left`));
      $("codeleft").textContent = say(`${whole} 秒后换新码`, `New code in ${whole} s`);
      if (left <= 0 && !fetching) code();
    };
    fold.addEventListener("sheet", () => {
      if (!fold.open) { clearTimeout(polling); unshow(); return; }
      asks().catch(() => {});
      if (owns) poll();
    });
    fold.onclick = async e => {
      const out = e.target.closest("[data-out]"), back = e.target.closest("[data-uninvite]"), answer = e.target.closest("[data-answer]");
      const copying = e.target.closest("[data-copy]"), sharing = e.target.closest("[data-share]"), facesAsked = e.target.closest("[data-faces]");
      if (copying) return copy(copying.closest(".invite").querySelector(".link"), copying);
      if (facesAsked) {
        facesAsked.disabled = true;
        try {
          faces = await post(`trips/${name}/faces`, {agree: facesAsked.dataset.faces === "yes"});
          $("faces").innerHTML = facing();
        } catch (err) { facesAsked.disabled = false; alert(say("操作失败。", "Something went wrong. ") + why(err)); }
        return;
      }
      if (sharing) {
        return navigator.share({title: say("梧桐记", "Sycamo"), url: sharing.closest(".invite").querySelector(".link").value,
          text: say(`${sharing.dataset.share === "viewer" ? "来看看" : "一起来记录"}“${t.title}”`, `${sharing.dataset.share === "viewer" ? "Come and see" : "Come and add to"} “${t.title}”`)}).catch(() => {});
      }
      if (answer) {
        for (const b of answer.closest("td").querySelectorAll("button")) b.disabled = true;
        try {
          await post(`trips/${name}/requests/${encodeURIComponent(answer.dataset.id)}/${answer.dataset.answer}`);
          if (answer.dataset.answer === "approve") {
            [people, faces] = await Promise.all([api(`trips/${name}/people`), api(`trips/${name}/faces`).catch(() => null)]);
            $("folk").innerHTML = folk();
            $("faces").innerHTML = facing();
          }
        } catch (err) { alert(say("操作失败。", "Something went wrong. ") + why(err)); }
        return asks().catch(() => {});
      }
      if (back) {
        back.disabled = true;
        try {
          await post(`trips/${name}/invites/${back.dataset.uninvite}/remove`);
          $("invites").innerHTML = invitesList(invites = await api(`trips/${name}/invites`));
        } catch (err) { back.disabled = false; alert(say("撤销失败。", "Couldn’t revoke the link. ") + why(err)); }
        return;
      }
      const p = out && people.find(x => x.person === out.dataset.out);
      if (!p || !confirm(p.you ? say("离开后，你将无法再查看这趟旅行。已共享的记录会留在这里，如需撤回，请先操作。私人记录会转到只有你能查看的旅行中。",
        "You’ll lose access to this trip. Shared records stay unless you withdraw them first. Your private records move to a trip only you can see.")
        : say(`将 ${p.name} 移出这趟旅行？已共享的记录会留下，私人记录由本人保留。`, `Remove ${p.name} from this trip? Their shared records stay here. They keep their private records.`))) return;
      try {
        await post(`trips/${name}/people/${encodeURIComponent(p.person)}/remove`);
        if (p.you) location.hash = "#/"; else route();
      } catch (err) { alert(say("操作失败。", "Something went wrong. ") + why(err)); }
    };
    if (owns) {
      $("invite").onsubmit = async e => {
        e.preventDefault();
        const said = $("invited");
        try {
          await post(`trips/${name}/invites`, {role: e.target.elements.role.value});
          said.hidden = true;
          $("invites").innerHTML = invitesList(invites = await api(`trips/${name}/invites`));
        } catch (err) { said.hidden = false; said.textContent = say("邀请链接生成失败。", "Couldn’t create an invitation link. ") + why(err); }
      };
      $("show").onclick = () => {
        if (ticker) return;
        $("invited").hidden = true;
        shown.innerHTML = `<p class="code" id="digits">··· ···</p><p class="step" id="codestep" hidden><span class="pie" id="codepie" role="progressbar" aria-valuemin="0"></span><span id="codeleft"></span></p>
          <p class="quiet" id="codeabout"></p><div class="row"><button type="button" class="small light" id="unshow">${say("隐藏加入码", "Hide code")}</button></div>`;
        shown.hidden = false;
        ticker = setInterval(tick, 250);
        code();
      };
      shown.onclick = e => { if (e.target.closest("#unshow")) unshow(); };
      // The role chosen while the code shows is the one it asks for from then on.
      $("invite").elements.role.onchange = () => { if (ticker && !fetching) code(); };
    }
  }
  canvas({level: "trip", up: ["#/", UP_TRIPS], arrived: arrivedOf(t), add: adds, make: adds || t.book.length > 0, map: tripMap(name, t)});
  settle();
  track(t, update);
}

// Whether a day of a trip was made before what it shows changed, and what changed.
function stale(made, t) {
  const since = [made.photos_since ? say(`新增了 ${made.photos_since} 张照片`, `${many(made.photos_since, "more photo")} arrived`)
    : made.scan_since ? say("照片已重新整理", "the photos were sorted again") : "", made.story_since ? say("故事已修改", "the story was edited") : "",
    made.lang && lang(t) !== made.lang ? say("作品语言已更改", "the language changed") : ""].filter(Boolean);
  return since.length ? say(`上次生成后，${since.join("，")}。组图内容和住处附近需要隐藏的地点可能有变。请重新生成当天作品后再分享。`,
    `Since these highlights were created, ${since.join(" and ")}. The carousel and the places hidden near your accommodation may have changed. Update the highlights before sharing.`) : "";
}

// Making a day again changes it for everyone on the trip, which is said before the button that does it.
const AGAIN = say("重新生成后，这趟旅行的所有成员都会看到更新后的作品。",
  "Updating these highlights changes them for everyone in the trip.");

function daySettings(on, made) {
  return `<h3>${say("设置", "Settings")}</h3>${Object.entries(SWITCHES).map(([k, [label, note]]) =>
      `<label class="switch"><input type="checkbox" data-rule="${k}"${on(k) ? " checked" : ""}> ${label} <small>${note}</small></label>`).join("")}
    ${made ? `<p class="quiet" id="againnote">${AGAIN}</p>` : ""}
    <div class="row"><button id="again" class="light">${made ? say("应用设置并为所有人更新", "Apply settings and update for everyone")
      : say("按当前设置生成当天作品", "Create highlights with these settings")}</button></div>`;
}
function makeSheet(name, t, day) {
  const owns = (t.role || "owner") === "owner", book = owns || t.book.length ? bookRow(name, t, owns) : "";
  if (!day && !book) return "";
  return sheet("makesheet", MAKE, day && book ? `<div class="scope" role="group" aria-label="${MAKE}"><button type="button" data-scope="day" aria-pressed="true">${say("这一天", "This day")}</button><button type="button" data-scope="trip" aria-pressed="false">${say("整趟旅行", "Whole trip")}</button></div>
    <div data-scoped="day">${day}</div><div data-scoped="trip" hidden>${book}</div>` : day || book);
}
const arrivedOf = t => [(t.photos || 0) - (t.previews || 0), t.photos || 0];
const momentHref = (name, date, m) => `#/day/${esc(name)}/${date}/m/${esc(m.id)}`;
const photoHref = (name, date, m, n) => `${momentHref(name, date, m)}/${n}`;
// A moment is never named after a stop the day hides, which the private record still names.
// The photographs each trip's caller reported, by SHA-256, which no day shows them again.
const REPORTED = new Map();
const unreported = (name, t) => REPORTED.set(name, new Set(t.reported || []));
function readDay(name, date, record) {
  const v = "?v=" + encodeURIComponent(record.made.finished), base = `${ROOT}trips/${encodeURIComponent(name)}/days/${date}/`;
  const gone = REPORTED.get(name) || new Set();
  const whole = f => base + f + v, small = f => (record.previews ? base + "small/" + f + v : whole(f));
  const picks = new Map(record.picks.map(p => [p.number, p])), passed = new Map((record.passed || []).map(q => [q.number, q]));
  const pages = new Map(record.carousel.filter(c => c.number != null).map(c => [c.number, c]));
  const stops = record.stops || [], hidden = new Set((record.hidden || []).map(h => h.stop));
  const unnamed = new Set([...hidden].map(i => (stops[i] || {}).name).filter(Boolean));
  const picture = n => {
    const p = picks.get(n), c = pages.get(n), q = passed.get(n);
    if (gone.has((p || q || {}).sha256)) return "";
    return p && p.print && !record.waits && !record.previews ? whole(p.print) : c ? small(c.file) : q && q.small ? whole(q.small) : "";
  };
  const timeOf = n => (picks.get(n) || passed.get(n) || {}).time || "";
  const named = m => m.stop != null && !hidden.has(m.stop) && Boolean(m.place) && !unnamed.has(m.place);
  const photos = m => {
    const shown = (m.candidates || m.photographs || []).filter(n => picture(n)), order = list => list.sort((a, b) => timeOf(a).localeCompare(timeOf(b)) || a - b);
    return [...order(shown.filter(n => picks.has(n))), ...order(shown.filter(n => !picks.has(n)))];
  };
  const top = m => (picture(m.representative) ? m.representative : photos(m)[0]);
  // A pick prints no place that names a stop the day hides, as the pictures to share print it.
  return {picture, picks, passed, stops, hidden, photos, top, when: n => timeOf(n).slice(11, 16), moments: (record.moments || []).filter(m => m.id),
    place: p => (p.place && !unnamed.has(p.place) ? p.place : ""),
    title: m => (named(m) ? m.place : say(`第 ${m.moment} 个时刻`, `Moment ${m.moment}`))};
}
const MOMENTS = say("时刻", "Moments");
function stacks(name, date, read) {
  if (!read.moments.length) return "";
  return `<h2>${MOMENTS}</h2><div class="spine">${read.moments.map(m => {
    const top = read.top(m), behind = read.photos(m).filter(n => n !== top).slice(0, 2).reverse(), k = (m.photographs || []).length;
    return `<a class="stack" href="${momentHref(name, date, m)}"><span class="when">${esc((m.start || "").slice(11, 16))}</span><span class="pile">${behind.map((n, i) => `<img class="b${behind.length - i}" src="${esc(read.picture(n))}" alt="" loading="lazy">`).join("")}${top != null
      ? `<img src="${esc(read.picture(top))}" alt="" loading="lazy" data-fly="moment:${esc(m.id)}">` : ""}${k > 1 ? `<span class="n">${k}</span>` : ""}</span>
      <b>${esc(read.title(m))}</b><small>${esc(say(`${k} 张照片`, many(k, "photo")))}${m.picks.length ? " · " + esc(say(`${m.picks.length} 张精选`, many(m.picks.length, "pick"))) : ""}</small></a>`;
  }).join("")}</div>`;
}
// No stop the day hides is drawn, whatever the record holds of it.
function dayMap(name, date, read) {
  const stops = read.stops.map((s, i) => ({s, i})).filter(({s, i}) => !read.hidden.has(i) && placeable(s.centre)), at = new Map(stops.map(({s, i}) => [i, s.centre]));
  const here = read.moments.filter(m => at.has(m.stop)), shared = {};
  for (const m of here) (shared[m.stop] ||= []).push(m);
  const pins = here.map(m => {
    const group = shared[m.stop], turn = 2 * Math.PI * group.indexOf(m) / group.length - Math.PI / 2, r = group.length > 1 ? 26 : 0;
    const top = read.top(m), when = (m.start || "").slice(11, 16), title = read.title(m);
    return {at: at.get(m.stop), u: unit(at.get(m.stop)), dx: r * Math.cos(turn), dy: r * Math.sin(turn), kind: "moment", href: momentHref(name, date, m),
      key: `moment:${m.id}`, src: top != null ? read.picture(top) : "", name: [when, title].filter(Boolean).join(" · "), label: when || title, small: when ? title : ""};
  });
  const walk = [...stops].sort((a, b) => String(a.s.start || "").localeCompare(String(b.s.start || ""))).map(({s}) => unit(s.centre));
  const spread = spanned(widest(stops.map(({s}) => s.centre)));
  return {kind: "day", pins, line: walk, least: 1200,
    note: stops.length > 1 ? say(`按这一天缩放 · 都在 ${spread} 内`, `Fitted to this day · all within ${spread}`) : say("按这一天缩放", "Fitted to this day")};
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
  const round = paging;
  const t = await api("trips/" + name);
  if (round !== paging) return;
  unreported(name, t);
  // A viewer looks at a day, keeps a version of its share of their own and downloads it, and changes nothing else.
  const made = t.days[date], can = t.role !== "viewer";
  const saved = JSON.parse(localStorage.getItem("switches:" + name) || "{}");
  const on = k => made ? (ASKED.includes(k) ? made.on.includes(k) : !made.off.includes(k)) : saved[k] ?? !ASKED.includes(k);
  const ways = sheet("waysheet", UNDERWAY, underway(name, t, accounts() ? null : d => d));
  const chrome = map => {
    canvas({level: "day", up: [`#/trip/${esc(name)}`, `‹ ${esc(t.title)}`], arrived: arrivedOf(t), add: can, adds: `#/trip/${encodeURIComponent(name)}`,
      make: Boolean(byId("makesheet")), map});
    settle();
    shares(view);
  };
  if (made && t.withheld) {
    view.innerHTML = `<div class="start"><p class="eyebrow">${dated(date)}</p><h1>${say("当天作品需要更新", "These highlights need updating")}</h1>
      <p class="quiet">${say(`有原片被撤回。${t.preparing ? "正在整理剩余照片。请返回旅行页查看最新作品。" : "照片需要重新整理，之后才能重新制作当天作品。"}`,
        `Some originals were withdrawn. ${t.preparing ? "The remaining photos are being sorted. Return to the trip for the latest highlights."
          : "The remaining photos need sorting again before this day can be made again."}`)}</p></div>${ways}${settings()}`;
    chrome(null);
    const wait = later => (later.withheld ? track(later, wait) : route());
    track(t, wait);
    return;
  }
  if (!made) {
    const now = stage(t, date) || (waits(t) ? "waits" : "");
    const heads = say({running: "正在生成当天作品", queued: "等待生成", waits: "正在整理照片"}, {running: "Creating highlights…", queued: "Highlights queued", waits: "Sorting photos"});
    const says = say({running: "正在挑选当天最好的照片。封面和组图会先出现在这里，随后是实况照片、其他样式和视频。",
      queued: "前面的任务完成后就会开始制作。作品准备好后会自动显示在这里。", waits: "照片整理好后就会开始制作。作品准备好后会自动显示在这里。"},
    {running: "Sycamo is picking the day’s best photos. Covers and a carousel will appear here first, followed by Live Photos, other looks and a movie.",
      queued: "Sycamo will start once the tasks ahead of it finish. The highlights will appear here by themselves.",
      waits: "Once the photos are sorted, Sycamo will create the highlights and show them here."});
    view.innerHTML = `<div class="start"><p class="eyebrow">${dated(date)}</p>
      <h1>${heads[now] || say("当天还没有作品", "No highlights yet")}</h1>
      <p class="quiet">${now ? says[now]
        : can ? say("梧桐记会挑出当天最好的照片，生成十多款封面、组图和视频。选一套喜欢的样式就能分享。",
          "Sycamo turns the day’s best photos into a dozen or more covers, a carousel and a movie. Choose a look to share.")
          : say("发起人或参与者生成当天作品后，你就能在这里查看。", "You’ll see the highlights here once the trip owner or a contributor creates them.")}</p>
      <div class="quiet progress" id="making" hidden></div>
      <div class="sofar" id="sofar" role="group" aria-label="${say("已生成的页面", "Pages ready so far")}" hidden></div>${now || !can ? ""
        : `<button id="go">${say("生成当天作品", "Create highlights")}</button>`}</div>${makeSheet(name, t, can ? daySettings(on, made) : "")}${ways}${settings()}`;
    chrome(null);
    const make = () => build(name, date).catch(() => {});
    if (!now && can) requestMake(name, byId("go"), byId("making"), "?date=" + encodeURIComponent(date),
      say("当天作品生成失败。", "Couldn’t create the highlights. "), () => route());
    if (can) document.getElementById("again").onclick = () => { sink(byId("makesheet")); make(); };
    if (byId("make")) booker(name);
    // A day that waits for the sorting shows how far the sorting has gone, and a day being made the pages drawn so far.
    const making = later => {
      const state = stage(later, date) || (waits(later) ? "waits" : ""), p = later.progress;
      const mine = p && p.kind === "day" && p.date === date ? p : null;
      report(document.getElementById("making"), "", Boolean(state), p && (state === "waits" ? p.kind === "prepare" : mine) ? p : null);
      sofar(document.getElementById("sofar"), name, date, mine && mine.drawn);
    };
    making(t);
    const wait = later => {
      if (later.days[date] && !doing(later, date)) return route();
      making(later);
      track(later, wait);
    };
    track(t, wait);
    return;
  }
  // The caller's version is read apart. When it cannot be read, the page shows nothing that could be changed, so that
  // nothing is saved over the version it could not read, until a try again reads it.
  const [record, opening, listing] = await Promise.all([api(`trips/${name}/days/${date}/day.private.json?seen=1`),
    api(`trips/${name}/days/${date}/choice`).then(choice => ({choice}), failed => ({failed})), can ? api(`trips/${name}/files`).catch(err => err) : []]);
  if (round !== paging) return;
  if (opening.failed) {
    if (opening.failed.message === SIGNED_OUT) return;
    const reason = esc(cause(opening.failed));
    view.innerHTML = `<div class="start"><p class="eyebrow">${dated(date)}</p><h1>${say("无法打开你的版本", "Couldn’t open your version")}</h1>
      <p class="quiet">${say(`无法加载你当天的版本。${reason}。为防止覆盖已保存的内容，加载完成前暂时无法编辑。`,
        `Couldn’t load your version. ${reason} Editing is paused until it loads so you don’t overwrite saved changes.`)}</p>
      <button id="reopen">${say("再试一次", "Try again")}</button></div>${ways}${settings()}`;
    chrome(null);
    document.getElementById("reopen").onclick = () => route();
    return;
  }
  const {choice} = opening;
  let originals = [];
  const v = "?v=" + encodeURIComponent(record.made.finished);
  const base = `${ROOT}trips/${encodeURIComponent(name)}/days/${date}/`;
  // A day made from previews holds its pictures only as small copies until it is made again from the originals.
  const whole = f => base + f + v, small = f => record.previews ? base + "small/" + f + v : whole(f), full = f => record.waits ? small(f) : whole(f);
  const posters = record.posters.filter(p => p.file), skipped = record.posters.filter(p => !p.file);
  // The share chooses pages by id, which a day made again keeps wherever a page stands, and shows them by file.
  const files = record.carousel.map(c => c.file), ids = record.carousel.map(c => page(record, c));
  const looks = record.looks || [{id: "original", name: "原图", name_en: "Original", files}];
  // What the day leaves for later, which comes in here once the service has made it, and whether it is making it.
  const left = () => record.later || [];
  let following = Boolean((t.later || {})[date]);
  const partOf = now => (now.progress && now.progress.kind === "later" && now.progress.date === date ? now.progress : null);
  let parting = partOf(t);
  const lives = () => record.carousel.filter(c => c.live && c.live.file).length;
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
    // A look the day leaves for later stays chosen while the original shows in its place, so that no save drops it.
    if (looks.some(l => l.id === choice.look) || (choice.look && left().includes("looks"))) state.look = choice.look;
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
  const read = readDay(name, date, record);
  const lines = record.carousel.filter(c => said[c.number]).map((c, k) => {
    const p = said[c.number];
    return `<label class="caption"><i class="thumb" data-square="${esc(square(c))}"></i>
      <input data-sha="${esc(p.sha256)}" data-was="${esc(p.caption || "")}" value="${esc(p.caption || "")}" placeholder="${esc(read.place(p) || (can ? say("添加一句说明", "Add a caption") : ""))}"
        maxlength="40" enterkeyhint="done" aria-label="${say(`第 ${k + 1} 张照片的说明`, `Caption for photo ${k + 1}`)}"${ro}></label>`;
  }).join("");
  const cover = face(name, date, made, true);
  view.innerHTML = `<div class="lede placeonly">${cover ? `<img class="cover" src="${esc(cover)}" alt="" data-head data-fly="day:${date}">` : ""}<div class="meta">
      <p class="eyebrow">${esc(dated(date))}</p><h1>${esc(record.title || t.title)}</h1>
      ${read.moments.length ? `<p class="quiet">${esc(say(`${read.moments.length} 个时刻`, many(read.moments.length, "moment")))}</p>` : ""}</div></div>
    <section class="studio timeonly">
      <div class="stage"><div class="frame"><div class="slides" id="slides"></div>
        <button class="nav prev" id="prev" aria-label="${say("上一张", "Previous")}">‹</button><button class="nav next" id="next" aria-label="${say("下一张", "Next")}">›</button></div>
        <div class="under"><div class="dots" id="dots"></div><span class="counter" id="counter"></span></div>
        <div class="actions"><button id="zip"${record.waits ? " hidden" : ""}></button><button id="swap" class="light" hidden>${say("换一张", "Swap photo")}</button></div>
        <div class="acts"><button id="hide" class="small light">${say("隐藏这一页", "Hide this page")}</button><button id="exclude" class="small light">${say("不使用这张照片", "Exclude this photo")}</button>
          <button id="withdraw" class="small light" hidden>${say("撤回原片", "Withdraw original")}</button><span class="quiet" id="unsent" hidden></span></div>
        <div class="version"><span id="whose" title="${say("封面、样式和页面的改动只保存在你的版本中。设为共享版本后，没有个人版本的成员都能看到。替换照片或修改文字会影响所有人。",
          "Cover, look and page changes stay in your version. Set it as the group version to show it to anyone without a personal version. Swapping photos or editing text changes the highlights for everyone.")}"></span>
          <button id="publish" class="small light" hidden>${say("设为共享版本", "Set as group version")}</button><button id="reset" class="small light" hidden>${say("还原", "Reset")}</button></div>
        <p class="quiet note" id="note"></p></div>
      <div class="panel">
        <p class="eyebrow">${say(`${dotted(date)} ${weekday(date)} · ${record.picks.length} 张精选${record.food && record.food.photos.length ? ` · 美食 ${record.food.photos.length} 张` : ""}`,
          `${dated(date)} · ${many(record.picks.length, "pick")}${record.food && record.food.photos.length ? ` · ${many(record.food.photos.length, "food photo")}` : ""}`)}</p>
        <div class="words" id="words"><input id="title" class="title" data-key="title" data-was="${esc(record.title || "")}" value="${esc(record.title || "")}"
            placeholder="${can ? say("给这一天起个标题", "Give this day a title") : ""}" maxlength="40" enterkeyhint="done" aria-label="${say("当天标题", "Day title")}"${ro}${unsaid(record.title)}>
          <div class="lines"><input class="line latin" data-key="latin" data-was="${esc(record.latin || "")}" value="${esc(record.latin || "")}"
              placeholder="${can ? say("副标题（拉丁字母）", "Subtitle (Latin script)") : ""}" maxlength="40" enterkeyhint="done" aria-label="${say("副标题（拉丁字母）", "Subtitle (Latin script)")}"${ro}${unsaid(record.latin)}>
            <input class="line" data-key="city" data-was="${esc(city)}" value="${esc(city)}" placeholder="${esc(t.city || say("城市", "City"))}" maxlength="40"
              enterkeyhint="done" aria-label="${say("城市", "City")}"${ro}${unsaid(city)}></div>
          ${lines && (can || record.picks.some(p => p.caption)) ? `<details class="fold near"><summary>${say("照片说明<small>每张照片可写一句。留空时显示地点或时间。</small>",
            "Photo captions<small>Each caption appears on the photo’s page. Leave it blank to show the place or time.</small>")}</summary><div class="captions">${lines}</div></details>` : ""}
          <p class="quiet" id="everyone" hidden>${say("保存后，这趟旅行的所有成员都能看到新文字，当天作品也会重新生成。",
            "Once saved, everyone in this trip sees the new text and this day’s highlights are made again.")}</p>
          <button id="retitle" class="small" hidden>${say("保存文字并为所有人更新", "Save text and update for everyone")}</button></div>
        <div class="notice" id="remade"${doing(t, date) || stale(made, t) ? "" : " hidden"}>${doing(t, date) ? `<span>${stage(t, date) === "running" ? say("正在更新当天作品", "Updating highlights")
          : say("当天作品正在排队更新", "Highlights queued for update")}${say("，完成后会自动显示新版本。", ". The new version will appear here when it’s ready.")}</span>`
          : stale(made, t) ? `<span>${stale(made, t)}${waits(t) || !can ? "" : say("", " ") + AGAIN}</span>${waits(t) || !can ? ""
            : `<button id="redo" class="small">${say("为所有人更新当天作品", "Update highlights for everyone")}</button>`}` : ""}</div>
        ${record.waits ? `<div class="notice" id="waits"><span>${say("当前作品使用了预览图。原片传完后，点「制作」更新作品。",
          "These highlights use previews. Once the originals arrive, choose Make to update them.")}</span></div>` : ""}
        <div class="quiet coming" id="coming" hidden></div>
        <h3>${say("封面", "Cover")}</h3><p class="quiet" id="recover" hidden></p><div class="strip" id="covers"></div>
        <h3>${say("样式", "Look")}</h3><div class="strip" id="looks"></div>
        <h3>${say("页面<small>轻点可隐藏或恢复页面，长按并拖动可调整顺序。</small>", "Pages<small>Tap to hide or restore a page. Press and drag to reorder.</small>")}</h3><div class="pages" id="pages"></div>
        <h3>${say("视频", "Movie")}<small id="filmnote"></small></h3>
        <div class="shapes" id="shapes"><button class="small light" data-shape="3:4">${say("小红书 3:4", "3:4 post")}</button><button class="small light" data-shape="9:16">${say("抖音 9:16", "9:16 full screen")}</button></div>
        <video class="film" id="film" controls playsinline preload="metadata" hidden></video>
        <div class="row"><button id="filmgo" class="light"></button></div>
        <details class="fold"><summary>${say("为什么选这些照片", "Why these photos?")}</summary><table><tr><th>${say("精选", "Pick")}</th><th>${say("时间", "Time")}</th><th>${say("入选原因", "Reason")}</th></tr>
          ${record.picks.map(p => `<tr><td>#${p.number}</td><td>${esc((p.time || "").slice(11, 16))}</td><td>${esc(RULES[p.rule] || p.rule)}${p.lead ? say(" · 主图", " · lead") : ""}</td></tr>`).join("")}</table>
          <p class="quiet">${say(`未入选 ${record.passed.length} 张。${Object.entries(reasons).map(([r, n]) => `${esc(REASONS[r] || r)} ${n}`).join("，")}`,
            `${many(record.passed.length, "photo")} not picked${record.passed.length ? ": " : "."}${Object.entries(reasons).map(([r, n]) => `${esc(REASONS[r] || r)} (${n})`).join(", ")}`)}</p>
          ${skipped.length ? `<p class="quiet">${say(`以下封面未生成。${skipped.map(p => `${esc(p.name)}（${esc(skip(p.skipped))}）`).join("，")}`,
            `These covers weren’t made. ${skipped.map(p => `${esc(named(p))} (${esc(skip(p.skipped))})`).join(", ")}`)}</p>` : ""}</details>
      </div>
    </section>
    ${stacks(name, date, read)}
    <div class="notice" id="trouble" role="alert" hidden><span></span><button class="small">${say("再试一次", "Try again")}</button></div>
    ${makeSheet(name, t, can ? daySettings(on, made) : "")}${ways}${settings()}
    <dialog class="sheet" id="swapper"><h2>${say("换一张", "Swap photo")}<small id="swapwhat"></small></h2>
      <p class="quiet">${say("从当天未入选的照片中选一张替换。当天作品会重新生成，这趟旅行的所有成员都会看到新照片。",
        "Choose a replacement from the photos left out of this day’s selection. The highlights will be made again with the new photo for everyone in the trip.")}</p>
      <div class="passed" id="passed"></div>
      <div class="row"><button id="swapgo" disabled>${say("为所有人替换", "Swap for everyone")}</button><button id="swapno" class="light">${say("取消", "Cancel")}</button></div></dialog>`;
  view.querySelectorAll("[data-square]").forEach(i => { i.style.cssText = i.dataset.square; });
  chrome(dayMap(name, date, read));
  const $ = id => document.getElementById(id);
  const strip = $("slides"), note = $("note"), troubled = $("trouble");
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
  const go = i => strip.scrollTo({left: i * strip.clientWidth, behavior: still() ? "auto" : "smooth"});
  function paintStage(keep) {
    const list = slides(), i = keep ? Math.min(at(), list.length - 1) : 0;
    strip.innerHTML = list.map((f, k) => `<figure class="slide"><img src="${esc(full(f))}" alt="" loading="${k < 2 ? "eager" : "lazy"}" decoding="async"${k ? "" : ` data-head data-fly="day:${date}"`}></figure>`).join("");
    $("dots").innerHTML = list.map((_, k) => `<i data-i="${k}"></i>`).join("");
    strip.scrollLeft = Math.max(0, i) * strip.clientWidth;
    mark();
    label();
    const n = lives();
    note.textContent = !n ? "" : look().id === "original" ? say(`原图中有 ${n} 张实况照片。用 iPhone 上的梧桐记保存到相册，即可保留动态效果。`,
      n === 1 ? "The Original look includes one Live Photo. Save it with Sycamo on iPhone to keep the motion."
        : `The Original look includes ${n} Live Photos. Save them with Sycamo on iPhone to keep the motion.`)
      : say(`用 iPhone 上的梧桐记保存到相册时，这个样式中有 ${n} 页会存为实况照片。`,
        n === 1 ? "Save this look with Sycamo on iPhone and one page will become a Live Photo."
          : `Save this look with Sycamo on iPhone and ${n} pages will become Live Photos.`);
    paintFilm();
  }
  // The share as one movie in a shape, when there is one: the one the service made of these pictures, which it keeps for
  // each version among the last few of the shape, or the day's video for the share as the day makes it in 3:4, which
  // shows the same.
  let shape = localStorage.getItem("shape") === "9:16" ? "9:16" : "3:4";
  const same = (a, b) => a.length === b.length && a.every((f, k) => f === b[k]);
  const own = () => [...(posters[0] ? [posters[0].file] : []), ...files];
  const movie = () => {
    const made = [...(record.movies || []), ...(record.reels && record.reels[shape] ? [{...record.reels[shape], shape}] : [])]
      .find(m => m.shape === shape && same(m.pictures, slides()));
    if (made) return made;
    return shape === "3:4" && record.video && record.video.file && same(slides(), own()) ? record.video : null;
  };
  function paintFilm() {
    // The share as the day made it waits for the day's own video while the service makes it, rather than asking for one.
    const made = movie(), film = $("film"), coming = !made && following && left().includes("video") && shape === "3:4" && same(slides(), own());
    [...$("shapes").children].forEach(b => b.classList.toggle("on", b.dataset.shape === shape));
    $("filmnote").textContent = record.waits ? say("原片传完后可制作", "Make once the originals arrive")
      : made ? say(`${Math.round(made.seconds)} 秒${made.sound ? "，带原声" : ""}`, `${Math.round(made.seconds)} s${made.sound ? ", with sound" : ""}`)
      : coming ? say("正在生成当天的视频", "Creating the day’s movie") : say("沿用当前组图的顺序和样式", "Uses this carousel’s order and look");
    film.classList.toggle("tall", shape === "9:16");
    if (made && film.getAttribute("src") !== full(made.file)) film.src = full(made.file);
    if (!made && film.hasAttribute("src")) { film.removeAttribute("src"); film.load(); }
    film.hidden = !made;
    $("filmgo").textContent = made ? say("下载视频", "Download movie") : say("做成视频", "Create movie");
    $("filmgo").hidden = coming || (!made && !can) || Boolean(record.waits);
    $("shapes").hidden = Boolean(record.waits);
  }
  const label = () => { $("zip").textContent = say(`下载组图 · ${slides().length} 张`, `Download carousel · ${many(slides().length, "picture")}`); };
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
  const marked = id => (out(id) ? say("排除", "Out") : state.drop.has(id) ? "×" : null);
  function paintPages() {
    let n = 0;
    $("pages").innerHTML = state.order.map(id => `<button class="page${marked(id) ? " out" : ""}${out(id) ? " unused" : ""}${drag && drag.page === id ? " hole" : ""}" data-page="${esc(id)}"
      aria-pressed="${!marked(id)}" title="${out(id) ? say("重新使用这张照片", "Restore photo") : state.drop.has(id) ? say("恢复这一页", "Restore page") : say("隐藏这一页", "Hide this page")}"><img src="${esc(small(shown(id)))}" alt="" draggable="false">
      <b>${marked(id) || ++n}</b></button>`).join("");
  }
  // The caller, keyed as the service keys their own version.
  const caller = () => me && (me.person ? `person-${me.person}` : `device-${me.device}`);
  // Which version the share shows, and what can be done with it.
  function whose() {
    // Made the group's by this caller, it reads as 你, and a name in Chinese takes no space before 定的.
    const by = group && (group.by && group.by === caller() ? say("你", "you") : group.name || group.device);
    $("whose").textContent = version === "mine" ? say("你的版本", "Your version")
      : version === "group" ? say(`共享版本${by ? `（由${by}${/[\u3400-\u9fff]$/.test(by) ? "" : " "}设置）` : ""}`, `Group version${by ? ` (set by ${by})` : ""}`)
      : say("自动选择", "Chosen automatically");
    $("publish").hidden = !publishes || version !== "mine";
    $("reset").hidden = version !== "mine";
    $("reset").textContent = group ? say("切回共享版本", "Use group version") : say("还原", "Reset");
  }
  function paint(keep) {
    whose();
    $("covers").innerHTML = offered().map(p => `<button class="tile${state.cover === p.file ? " on" : ""}" data-cover="${esc(p.file)}"><img src="${esc(small(p.file))}" alt="" loading="lazy"><span>${esc(named(p))}</span></button>`).join("") +
      `<button class="tile${state.cover ? "" : " on"}" data-cover=""><div class="none">∅</div><span>${say("不加封面", "No cover")}</span></button>`;
    $("looks").innerHTML = looks.map(l => `<button class="tile${state.look === l.id ? " on" : ""}" data-look="${esc(l.id)}"><img src="${esc(small(l.files[ids.indexOf(visible()[0] || ids[0])] || l.files[0]))}" alt="" loading="lazy"><span>${esc(named(l))}</span></button>`).join("");
    paintPages();
    paintStage(keep);
  }
  // Every change of the cover, the look and the pages is saved into the caller's own version, never the group's. Each
  // write of the version waits for the one before, so that it names the revision that one returned. A save refused
  // because another device of theirs saved their version since takes that version in place of this one, and says so.
  // A change the service has not taken stays on the stage, with a line that says so until it is saved and a way to try
  // again, and nothing is made the group's or reset over it.
  let timer = null, writing = Promise.resolve(), asked = null;
  // The changes made on the page and how many of them the service holds, the last save whose answer never came,
  // whether the note tells of a change made for everyone, which a save of the caller's version leaves in place, and the
  // writes on their way to the service.
  let changes = 0, stored = 0, lost = null, shared = false, writes = 0;
  // The page a swap took out and the photograph it put in, which the version names in its place from then on, until
  // the day made again with it opens.
  let swapped = [];
  const standing = () => {
    const [out, taken] = swapped;
    return {cover: state.cover, look: state.look, order: state.order.map(id => (id === out ? taken : id)),
      drop: [...state.drop, ...away].filter(id => id !== taken), exclude: [...state.exclude]};
  };
  // Whether the service holds a version as it was given: its pages in the order given, and the rest in any order.
  const sorted = list => [...(list || [])].sort().join();
  const alike = (given, found) => given.cover === (found.cover ?? null) && given.look === found.look && given.order.join() === (found.order || []).join()
    && sorted(given.drop) === sorted(found.drop) && sorted(given.exclude) === sorted(found.exclude);
  const opened = given => {
    revision = given.revision; version = given.version; group = given.group; publishes = Boolean(given.publishes);
    whose(); remaking(given.remaking);
  };
  const another = say("你刚刚在另一台设备上保存了改动。这里已同步到最新版本。", "You saved changes on another device. You’re now viewing that version.");
  // A write of the version once the writes before it are done, however they ended.
  const queue = job => {
    writes++;
    const run = writing.then(job).finally(() => { writes--; });
    writing = run.catch(() => {});
    return run;
  };
  // What the service has not taken, or has not said it took, stays said at the top of the window until it has, with a
  // way to try again.
  const fault = (text, again) => {
    const [line, retry] = troubled.children;
    line.textContent = text;
    retry.disabled = false;
    retry.onclick = () => { retry.disabled = true; again(); };
    troubled.hidden = false;
  };
  const calm = () => { troubled.hidden = true; };
  // One save of the caller's version, within a write: "saved" once the service holds it, "taken" when another device
  // of theirs saved their version since and the stage took that one, else the error. A save that reached the service
  // though no answer came back shows in the version opened on the next refusal, which the save then follows.
  async function put(given, count) {
    try {
      opened(await send(`trips/${name}/days/${date}/choice`, "PUT", {...given, base: revision}));
      stored = Math.max(stored, count); lost = null;
      return "saved";
    } catch (err) {
      if (err.message === SIGNED_OUT) return err;
      if (!err.status || err.status >= 500) lost = given;
      const found = err.status === 409 && await api(`trips/${name}/days/${date}/choice`).catch(() => null);
      if (found && [given, lost].some(g => g && alike(g, found))) {
        const ours = alike(given, found);
        lost = null; opened(found);
        if (!ours) return put(given, count);
        stored = Math.max(stored, count);
        return "saved";
      }
      if (!found) {
        fault(err.status === 409 ? say("保存失败。你刚在另一台设备上保存了新版本，这里暂时无法打开。", "Couldn’t save. A newer version was saved on another device and couldn’t be opened here.")
          : say(`保存失败。${cause(err)}。你的改动还在这里，保存后才会更新到你的版本。`, `Couldn’t save. ${cause(err)} Your edits are still here. They’ll appear in your version once saved.`),
        () => store(standing()));
        return err;
      }
      take(found); stored = changes; lost = null;
      paint(true); calm();
      note.textContent = another;
      return "taken";
    }
  }
  const store = (given, count = changes) => queue(async () => {
    const was = !troubled.hidden;
    if (await put(given, count) !== "saved" || stored !== changes || timer) return;
    calm();
    if (!shared && (was || !note.textContent)) note.textContent = say("已保存到你的版本，共享版本未变。", "Saved to your version. The group version hasn’t changed.");
  });
  const save = () => {
    changes++;
    clearTimeout(timer);
    timer = setTimeout(() => { timer = null; if (drag) save(); else store(standing()); }, 450);
  };
  // Within a write, the change waiting to be saved, or one the service has not taken, sent at once, and what it gave.
  const flushed = async () => {
    clearTimeout(timer); timer = null;
    return stored === changes ? "saved" : put(standing(), changes);
  };
  // The caller's version as the service holds it, opened again after a publish or a reset that failed or whose answer
  // never came: taken in place of the stage's when its revision moved, and else read for the group's version alone.
  // Null when it could not be read.
  const reopen = async () => {
    const found = await api(`trips/${name}/days/${date}/choice`).catch(() => null);
    if (found && found.revision !== revision) { take(found); stored = changes; paint(true); } else if (found) opened(found);
    return found;
  };
  // The covers made again without the photographs left out, which the service makes once it is asked, come in when made.
  function remaking(job) {
    if (!job || asked === job.id) return;
    asked = job.id;
    note.textContent = say("正在重新生成封面，已排除这张照片…", "Creating new covers without this photo…");
    watch(job).then(j => {
      asked = null;
      if (j.state === "done") return covered();
      note.textContent = say("排除这张照片后，封面生成失败。", "Couldn’t create covers without this photo.");
    }, () => {});
  }
  // The covers made again are read with the day. A read that fails says so above the covers, with a way to try again.
  async function covered() {
    const again = await api(`trips/${name}/days/${date}/day.private.json`).catch(err => err);
    if (!strip.isConnected || (again instanceof Error && again.message === SIGNED_OUT)) return;
    if (again instanceof Error) {
      note.textContent = "";
      return unread($("recover"), say(`新封面已生成，不含这张照片，但暂时无法加载。${cause(again)}。`, `New covers without this photo were made but couldn’t be loaded. ${cause(again)}`), covered);
    }
    $("recover").hidden = true;
    if (again.made.finished !== record.made.finished) { note.textContent = ""; return; }
    record.remade = again.remade;
    state.cover = coverOf(state.cover);
    paint(true);
    note.textContent = say("新封面已生成，不含这张照片。", "Your new covers are ready without this photo.");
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
  // Back to the group's version, or to the day as it was made when the group has none, with its movie, once the
  // service holds what the stage shows. A reset that failed, or whose answer never came, opens the version again.
  const reset = () => queue(async () => {
    const moved = say("未还原。另一台设备刚保存了新版本，请先查看同步后的内容。", "Couldn’t reset. Review the version just saved on another device first.");
    const kept = await flushed();
    if (kept !== "saved") return fault(kept === "taken" ? moved : say(`未还原。你刚才的改动还没保存成功。${cause(kept)}。`, `Couldn’t reset because your latest changes haven’t been saved. ${cause(kept)}`), reset);
    const back = found => {
      calm();
      note.textContent = found.version === "group" ? say("已切回共享版本。", "Switched back to the group version.") : say("已还原为制作完成时的样子。", "Reset to the highlights as made.");
    };
    const was = revision;
    try {
      const found = await post(`trips/${name}/days/${date}/choice/reset`, {base: revision});
      take(found); stored = changes; paint(false); opened(found);
      back(found);
    } catch (err) {
      if (err.message === SIGNED_OUT) return;
      const found = await reopen();
      if (found && found.revision !== was && found.version !== "mine") return back(found);
      if (found && found.revision !== was) note.textContent = another;
      fault(found && found.revision !== was ? moved
        : (found || err.status ? say("还原失败。", "Couldn’t reset. ") : say("暂时无法确认是否已还原。", "Couldn’t confirm the reset. ")) + cause(err), reset);
    }
  });
  // The caller's version made the group's once the service holds what the stage shows, and said to be so only once the
  // service says it is: a publish that failed, or whose answer never came, opens the version again to tell.
  const publish = () => queue(async () => {
    const moved = say("共享版本未更新。你刚在另一台设备上保存了改动，请先查看同步后的版本。",
      "The group version hasn’t changed. Review the version just saved on another device first.");
    const kept = await flushed();
    if (kept !== "saved") {
      return fault(kept === "taken" ? moved
        : say(`共享版本未更新。你刚才的改动还没保存成功。${cause(kept)}。`, `Couldn’t update the group version because your latest changes haven’t been saved. ${cause(kept)}`), publish);
    }
    const was = revision, before = (group && group.revision) || 0;
    try {
      opened(await post(`trips/${name}/days/${date}/choice/publish`, {revision}));
      calm();
      note.textContent = say("已设为共享版本。没有个人版本的成员都会看到这一组。", "This is now the group version. Everyone without a personal version will see it.");
    } catch (err) {
      if (err.message === SIGNED_OUT) return;
      const found = await reopen();
      if (found && found.revision === was && found.group && found.group.by === caller() && (found.group.revision || 0) > before) {
        calm();
        note.textContent = say(`${cause(err)}。刷新后已确认，这一组已设为共享版本。`, `${cause(err)} A reload confirmed that this is now the group version.`);
        return;
      }
      if (found && found.revision !== was) note.textContent = another;
      fault(found && found.revision !== was ? moved : (found || err.status ? say("共享版本更新失败。", "Couldn’t update the group version. ")
        : say("暂时无法确认共享版本是否已更新。", "Couldn’t confirm whether the group version was updated. ")) + cause(err), publish);
    }
  });
  $("reset").onclick = () => reset();
  $("publish").onclick = () => publish();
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
      a.download = `${say("梧桐记", "Sycamo")}-${date}-${named(look())}-${shape.replace(":", "x")}.mp4`;
      a.click();
      return;
    }
    button.disabled = true; button.textContent = say("正在生成视频…", "Creating movie…");
    try {
      const job = await watch(await post(`trips/${name}/days/${date}/reel`, {shape, pictures: slides()}));
      if (job.state !== "done") throw new Error((job.log || "").trim().split("\n").pop() || job.error || say("退出码 ", "exit code ") + job.exit);
      const again = await api(`trips/${name}/days/${date}/day.private.json`);
      if (again.made.finished !== record.made.finished) throw new Error(say("当天作品已更新，请刷新页面后再试。", "The highlights have changed. Refresh the page and try again."));
      record.reels = again.reels; record.movies = again.movies;
      if (!movie()) note.textContent = say("制作视频时组图有变动，请再次选择“做成视频”。", "The carousel changed while the movie was being created. Select “Create movie” again.");
    } catch (err) { note.textContent = say("视频生成失败。", "Couldn’t create the movie. ") + why(err); }
    button.disabled = false; paintFilm();
  };
  // The photograph in view may be withdrawn from the trip, with the other files of it, by whoever sent it and by the owner.
  function mine(sha) {
    return Boolean(sha) && originals.some(f => f.sha256 === sha && (t.role === "owner" || !accounts() || f.person === me.person));
  }
  // The originals the caller may withdraw. A refusal leaves none to withdraw here, as on the website's demo, while a call
  // that got no answer, or failed on the service, says so beside the buttons under the share, with a way to try again.
  const withdrawable = list => {
    if (list instanceof Error && list.message === SIGNED_OUT) return;
    if (list instanceof Error && !(list.status && list.status < 500)) {
      return unread($("unsent"), say(`无法加载原片，暂时无法撤回。${cause(list)}。`, `Couldn’t load the originals. You can’t withdraw them here yet. ${cause(list)}`),
        () => api(`trips/${name}/files`).catch(err => err).then(withdrawable));
    }
    originals = list instanceof Error ? [] : list;
    $("unsent").hidden = true;
    $("withdraw").hidden = !record.picks.some(p => mine(p.sha256));
    mark();
  };
  withdrawable(listing);
  $("withdraw").onclick = async () => {
    const sha = photo(), first = originals.find(f => f.sha256 === sha);
    if (!mine(sha)) return;
    const parts = originals.filter(f => f.device === first.device && family(f.name) === family(first.name));
    if (!confirm(say(`从这趟旅行中撤回这张照片（${parts.map(f => f.name).join("、")}）？这会删除原片。重新制作的作品将不再包含这张照片。已做好的纪念册会删除，发起人可以重新制作。`,
      `Withdraw this photo (${parts.map(f => f.name).join(", ")}) from the trip? This deletes the original. New highlights won’t include it. Any book already made is deleted, and the trip owner can make it again.`))) return;
    // The studio goes at once, since what it shows is withheld from the moment the photograph is withdrawn.
    view.innerHTML = `<p class="quiet">${say("正在撤回…", "Withdrawing…")}</p>`;
    await post(`trips/${name}/files/${sha}/remove`).catch(err => alert(say("撤回失败。", "Couldn’t withdraw the original. ") + why(err)));
    route();
  };
  const swapper = $("swapper");
  let taking = null;
  $("swap").hidden = !can || !choosable.length;
  $("swap").onclick = () => {
    const page = photo();
    if (!page) return;
    taking = null;
    $("swapwhat").textContent = say(`第 ${at() + 1} 张`, `Picture ${at() + 1}`);
    $("passed").innerHTML = choosable.map(p => `<button data-id="${esc(p.sha256)}"><img src="${esc(whole(p.small))}" alt="" loading="lazy">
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
  // What a change of the day's words names as the story it changes, which is what the day as the page shows it read of
  // the story. That is what the day shown read, then what the service answers a change from this page with, which is
  // that reading with the change and nothing else, or, after a change elsewhere, what the day read along with the words
  // that the fields then show. A swap names what the day shown read, as it sends all the day's picks.
  let digest = record.story || null;
  // The day is made again for everyone with these photographs as its picks, named by their SHA-256, and the share
  // keeps its order and its pages left out, with the new photograph's page where the old one's stood.
  $("swapgo").onclick = async () => {
    const out = swapper.dataset.page, taken = taking;
    swapper.close();
    writes++;
    let saved;
    try {
      saved = await post(`trips/${name}/days/${date}/story`, {picks: record.picks.map(p => p.sha256 === out ? taken : p.sha256), base: record.story});
    } catch (err) {
      note.textContent = elsewhere(err) ? say("当天作品刚在别处更新过，照片未替换。请等作品更新后再试。", "These highlights just changed elsewhere, so the photo wasn’t swapped. Try again once the update is ready.")
        : say("替换失败。", "Couldn’t swap photos. ") + why(err);
      return;
    } finally { writes--; }
    shared = true; swapped = [out, taken]; digest = saved?.base || null;
    note.textContent = say("照片已替换，正在为所有人更新当天作品。", "Photo swapped. Updating everyone’s highlights…");
    clearTimeout(timer); timer = null;
    const given = standing(), count = ++changes;
    if (await queue(() => put(given, count)) === "saved" && stored === changes) calm();
    sessionStorage.setItem(`at:${name}/${date}`, taken);
    const job = await build(name, date).catch(err => err);
    if (job.state === "done" || job.message === SIGNED_OUT || !strip.isConnected) return;
    note.textContent = say("照片已替换，但当天作品更新失败。", "Photo swapped, but the highlights couldn’t be updated. ") + (job instanceof Error ? cause(job) : ended(job));
  };
  $("zip").onclick = async () => {
    const button = $("zip"), list = slides();
    button.disabled = true; button.textContent = say("正在打包…", "Preparing ZIP…");
    try {
      // Every picture or none, so that no post goes out with one missing.
      const files = await Promise.all(list.map(async (f, k) => {
        const r = await fetch(full(f), {credentials: "same-origin"});
        if (r.status === 409) throw new Error(say("当天作品已更新，请刷新页面后再下载。", "The highlights have changed. Refresh the page before downloading."));
        if (!r.ok) throw new Error(say(`第 ${k + 1} 张图片下载失败（${r.status}）`, `Couldn’t download image ${k + 1} (${r.status}).`));
        return {name: `${String(k + 1).padStart(2, "0")}.jpg`, data: new Uint8Array(await r.arrayBuffer())};
      }));
      const a = document.createElement("a");
      a.href = URL.createObjectURL(zip(files));
      a.download = `${say("梧桐记", "Sycamo")}-${date}-${named(look())}.zip`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    } catch (err) { note.textContent = say("打包失败。", "Couldn’t prepare the download. ") + why(err); }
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
  // story, so a key the book also reads is left as it was. They are everyone's, which a line says beside the button
  // that saves them.
  const box = $("words"), retitle = $("retitle"), everyone = $("everyone"), fields = [...box.querySelectorAll("[data-was]")];
  const changed = () => fields.filter(f => f.value.trim() !== f.dataset.was);
  // The words of each field as the service holds them, which a save changes before the day is made again with them, and
  // the fields whose words typed it does not hold yet, which a save sends.
  for (const f of fields) f.dataset.held = f.dataset.was;
  const untold = () => fields.filter(f => f.value.trim() !== f.dataset.held);
  // The button shows while the words typed differ from the day's own, or from what the service holds.
  const offer = () => { retitle.hidden = everyone.hidden = !changed().length && !untold().length; };
  // Words a save could not keep, as the day changed elsewhere meanwhile, stay on this device under the day and come
  // back into their fields when it is opened again, until they are saved or typed back to the day's own.
  const draft = `words:${name}/${date}`, typed = JSON.parse(sessionStorage.getItem(draft) || "null");
  for (const f of typed && can ? fields : []) {
    const value = f.dataset.sha ? (typed.captions || {})[f.dataset.sha] : typed[f.dataset.key];
    if (value === undefined || value === f.dataset.was) continue;
    f.value = value;
    f.closest("details")?.setAttribute("open", "");
  }
  offer();
  box.oninput = () => {
    offer();
    if (retitle.hidden) sessionStorage.removeItem(draft);
  };
  box.onkeydown = e => {
    if (e.key !== "Enter" || !e.target.matches("input")) return;
    e.preventDefault();
    if (!retitle.hidden) retitle.click(); else e.target.blur();
  };
  // A field's words as the service reads them for the day, where a city that is the trip's shows as none, as the day's
  // own does.
  const wordsOf = (found, f) => {
    const words = (f.dataset.sha ? (found.captions || {})[f.dataset.sha] : found[f.dataset.key]) || "";
    return f.dataset.key === "city" && words === t.city ? "" : words;
  };
  // The day's words as the story holds them now, shown in each field but one that holds words typed since, which keeps
  // them, and read with what the day reads of the story, which a change names from then on. It gives the fields whose
  // words the service holds otherwise than before, or why they could not be read.
  async function stand() {
    const found = await api(`trips/${name}/days/${date}/story`).catch(err => err);
    if (found instanceof Error || !strip.isConnected) return found;
    const moved = fields.filter(f => wordsOf(found, f) !== f.dataset.held);
    for (const f of fields) {
      const now = wordsOf(found, f);
      if (f.value.trim() === f.dataset.held && f.value !== now) { f.value = now; f.closest("details")?.setAttribute("open", ""); }
      f.dataset.held = now;
    }
    digest = found.base;
    offer();
    if (retitle.hidden) sessionStorage.removeItem(draft);
    return moved;
  }
  // What the note adds while words typed are kept over the day's words as they stand.
  const yours = () => (retitle.hidden ? "" : say("你输入的内容已保留，请核对后再保存。", " Your edits are still in the fields. Check them before saving."));
  // Once the day changed elsewhere, it shows as it is now, with the words typed over it, and says so. When it could not
  // be read, the note says so, with a way to try again.
  const reshow = async () => {
    const moved = await stand();
    if (!strip.isConnected || moved instanceof Error && moved.message === SIGNED_OUT) return;
    retitle.disabled = false;
    if (!(moved instanceof Error)) {
      note.textContent = say("当天的文字刚在别处修改过，已加载最新内容。", "The text just changed elsewhere. You’re seeing the latest version.") + yours();
      return;
    }
    failure(note, say(`当天的文字刚在别处修改过，暂时无法加载最新内容。${cause(moved)}。你输入的内容已保留。`,
      `The text just changed elsewhere, and the latest version couldn’t be loaded. ${cause(moved)} Your edits are still here.`), moved, reshow);
  };
  // The words typed are saved, unless the service holds them already, and the day is made again with them. When it
  // could not be, the words stay in their fields and the button may be pressed again, which names what the day read
  // with the words saved, so that a change made elsewhere since is refused rather than undone.
  const reword = async () => {
    retitle.disabled = true;
    // A day whose record names no reading of the story, as one made before records did, shows its words as they stand
    // before any is sent, and sends them at once when none shows otherwise than before.
    if (untold().length && !digest) {
      const moved = await stand();
      if (!strip.isConnected || moved instanceof Error && moved.message === SIGNED_OUT) return;
      if (moved instanceof Error || moved.length) {
        retitle.disabled = false;
        if (moved instanceof Error) return failure(note, say("文字保存失败。", "Couldn’t save the text. ") + cause(moved), moved, reword);
        note.textContent = say("已加载最新文字。", "The latest text is now on screen.") + yours();
        return;
      }
    }
    if (untold().length) {
      const told = {}, lines = {}, sent = untold().map(f => [f, f.value.trim()]);
      for (const [f, words] of sent) {
        if (f.dataset.sha) lines[f.dataset.sha] = words; else told[f.dataset.key] = words;
      }
      const said = Object.keys(lines).length ? {...told, captions: lines} : told;
      let saved;
      try {
        saved = await post(`trips/${name}/days/${date}/story`, {...said, base: digest});
      } catch (err) {
        if (!strip.isConnected) return;
        if (elsewhere(err)) {
          sessionStorage.setItem(draft, JSON.stringify(said));
          return reshow();
        }
        note.textContent = say("文字保存失败。", "Couldn’t save the text. ") + cause(err);
        retitle.disabled = false;
        return;
      }
      for (const [f, words] of sent) f.dataset.held = words;
      digest = saved?.base || null;
      sessionStorage.removeItem(draft);
      shared = true;
    }
    note.textContent = say("文字已保存，正在为所有人更新当天作品。", "Text saved. Updating everyone’s highlights…");
    const job = await build(name, date).catch(err => err);
    if (job.state === "done" || job.message === SIGNED_OUT || !strip.isConnected) return;
    note.textContent = say("文字已保存，但当天作品更新失败。", "Text saved, but the highlights couldn’t be updated. ")
      + (job instanceof Error ? cause(job) : ended(job));
    retitle.disabled = false;
  };
  retitle.onclick = reword;
  // Words typed that the service does not hold stay under the day when the page is drawn again in place, as when the
  // day is made again, and come back into their fields over the day as it is then.
  keepWords = () => {
    const kept = {}, lines = {};
    for (const f of untold()) {
      if (f.dataset.sha) lines[f.dataset.sha] = f.value.trim(); else kept[f.dataset.key] = f.value.trim();
    }
    if (Object.keys(lines).length) kept.captions = lines;
    if (!Object.keys(kept).length) return false;
    sessionStorage.setItem(draft, JSON.stringify(kept));
    return true;
  };
  // A day made again changes it for everyone, which the line before each button that does it says.
  const remake = () => build(name, date).catch(() => {});
  if (can) $("again").onclick = () => { sink($("makesheet")); remake(); };
  if ($("make")) booker(name);
  const redo = $("redo");
  if (redo) redo.onclick = remake;
  // What the day leaves for later, said above the choices while the service makes it, or that it was not made.
  function upcoming() {
    const parts = following || !stale(made, t) ? left() : [], one = parts.length === 1 && parts[0] === "video";
    report($("coming"), !parts.length ? "" : following
      ? say(`${parted(parts)}还在制作中，完成后会显示在这里。`, `${parted(parts)} ${one ? "is" : "are"} still in progress and will appear here when ${one ? "it’s" : "they’re"} ready.`)
      : say(`${parted(parts)}生成失败。${can ? "请在“设置”中重新生成当天作品。" : ""}`,
        `${parted(parts)} couldn’t be created.${can ? ` Update the highlights in Settings to try creating ${one ? "it" : "them"} again.` : ""}`), following && parts.length > 0, parting);
    paintFilm();
  }
  // What the day left for later comes in once it is made, and what is chosen on the page stays as it is. A read that
  // fails says so in place of the line above the choices, with a way to try again.
  async function arrive() {
    const again = await api(`trips/${name}/days/${date}/day.private.json`).catch(err => err);
    if (!strip.isConnected || (again instanceof Error && again.message === SIGNED_OUT)) return;
    if (again instanceof Error) return unread($("coming"), say(`无法加载新生成的内容。${cause(again)}。`, `Couldn’t load the latest highlights. ${cause(again)}`), arrive);
    if (again.made.finished !== record.made.finished) return upcoming();
    if (drag) { setTimeout(arrive, 1000); return; }
    const came = left().filter(p => !again.later.includes(p));
    if (came.includes("live")) record.carousel.forEach((c, k) => { c.live = again.carousel[k].live; });
    if (came.includes("looks")) looks.push(...again.looks.filter(l => !looks.some(m => m.id === l.id)));
    if (came.includes("video")) record.video = again.video;
    record.later = again.later;
    if (came.length) paint(true);
    upcoming();
  }
  // A day the service makes again replaces this one only when asked, so nothing chosen or typed meanwhile is lost.
  const wait = later => {
    const again = later.days[date];
    if (again && again.made !== made.made && !doing(later, date)) {
      following = false; $("coming").hidden = true;
      $("remade").hidden = false;
      $("remade").innerHTML = `<span>${say("当天作品已更新。", "Updated highlights are ready.")}</span><button id="fresh" class="small">${say("查看新版", "View update")}</button>`;
      $("fresh").onclick = () => route();
      return;
    }
    following = Boolean((later.later || {})[date]);
    parting = partOf(later);
    if (again && again.made === made.made && again.later.length < left().length) arrive(); else upcoming();
    track(later, wait, date);
  };
  track(t, wait, date);
  paint(false);
  upcoming();
  remaking(choice.remaking);
  if (choice.recheck) note.textContent = say("保存的页面与新版作品不一致，请重新确认要保留的页面。", "Your saved pages no longer match the updated highlights. Check which pages you want to keep.");
  else if (!retitle.hidden) {
    note.textContent = carried ? say("当天作品已更新。尚未保存的文字已保留，请核对后再保存。",
      "The highlights have been updated. Your unsaved text is still here. Check it before saving.")
      : say("上次未保存的文字已保留，请核对后再保存。", "Your unsaved text is still here. Check it before saving.");
  }
  const landing = sessionStorage.getItem(`at:${name}/${date}`);
  if (landing) {
    sessionStorage.removeItem(`at:${name}/${date}`);
    const i = ids.includes(landing) ? slides().indexOf(shown(landing)) : -1;
    if (i > 0) { strip.scrollLeft = i * strip.clientWidth; mark(); }
  }
  window.onresize = () => { if (strip.isConnected) strip.scrollLeft = current * strip.clientWidth; };
  // Leaving the page asks first while a change waits for the service or words typed are not saved, and only then.
  window.onbeforeunload = e => {
    if (!strip.isConnected || !(stored !== changes || writes || !troubled.hidden || untold().length)) return;
    e.preventDefault();
    e.returnValue = true;
  };
}

// A day made again has new moments, so a link to a moment it no longer holds opens the day.
const downTo = (name, date) => { history.replaceState(null, "", `#/day/${name}/${date}`); return day(name, date); };
const whyOf = (read, n) => { const q = read.passed.get(n); return q ? REASONS[q.reason] || q.reason : ""; };
const near = n => say(`${n} 张相近`, many(n, "similar photo"));
const photoPosition = (i, total) => say(`第 ${i + 1} 张，共 ${total} 张`, `Photo ${i + 1} of ${total}`);

async function moment(name, date, id) {
  const round = paging;
  const t = await api("trips/" + name), can = t.role !== "viewer";
  if (round !== paging) return;
  unreported(name, t);
  if (!t.days[date] || t.withheld) return downTo(name, date);
  const record = await api(`trips/${name}/days/${date}/day.private.json`), read = readDay(name, date, record), m = read.moments.find(x => x.id === id);
  if (round !== paging) return;
  if (!m) return downTo(name, date);
  const list = read.photos(m), chosen = list.filter(n => read.picks.has(n)), under = n => list.filter(k => !read.picks.has(k) && (read.passed.get(k) || {}).like === n);
  const folded = new Set(chosen.flatMap(under)), others = list.filter(k => !read.picks.has(k) && !folded.has(k)), top = read.top(m), k = (m.photographs || []).length;
  const tile = n => `<a href="${photoHref(name, date, m, n)}" aria-label="${photoPosition(list.indexOf(n), list.length)}"><img src="${esc(read.picture(n))}" alt="" loading="lazy" data-fly="photo:${n}"></a>`;
  const item = n => `<figure class="item">${tile(n)}
    <figcaption>${esc([read.when(n), whyOf(read, n)].filter(Boolean).join(" · "))}</figcaption>${under(n).length && read.picks.has(n) ? `<details><summary>${esc(near(under(n).length))}</summary><div class="dups">${under(n).map(tile).join("")}</div></details>` : ""}</figure>`;
  const span = [m.start, m.end].filter(Boolean).map(x => x.slice(11, 16)).filter((x, i, all) => all.indexOf(x) === i).join("–");
  const totals = `<span>${esc(say(`${k} 张照片`, many(k, "photo")))}</span><span>${esc(say(`${chosen.length} 张精选`, many(chosen.length, "pick")))}</span>`;
  const breakdown = [folded.size && near(folded.size), others.length && say(`${others.length} 张未入选`, `${others.length} not picked`),
    m.set_aside && say(`${m.set_aside} 张暂未展示`, `${m.set_aside} not shown`)].filter(Boolean).map(s => `<span>${esc(s)}</span>`).join("");
  view.innerHTML = `<div class="lede">${top != null ? `<img class="cover" src="${esc(read.picture(top))}" alt="" data-head data-fly="moment:${esc(m.id)}">` : ""}<div class="meta">
      <p class="eyebrow">${esc([dated(date), span].filter(Boolean).join(" · "))}</p><h1>${esc(read.title(m))}</h1>
      ${breakdown ? `<details class="work"><summary>${totals}</summary><div class="breakdown">${breakdown}</div></details>`
        : `<div class="work"><div class="totals">${totals}</div></div>`}</div></div>
    <div class="gallery">${chosen.map(item).join("")}</div>
    ${others.length ? `<section class="leftout"><h2>${say("未入选", "Not picked")}</h2><div class="gallery">${others.map(item).join("")}</div></section>` : ""}
    ${sheet("waysheet", UNDERWAY, underway(name, t, accounts() ? null : d => d))}${settings()}`;
  canvas({level: "moment", up: [`#/day/${esc(name)}/${date}`, `‹ ${esc(dated(date))}`], arrived: arrivedOf(t), add: can, adds: `#/trip/${encodeURIComponent(name)}`,
    make: can || t.book.length > 0, makes: `#/day/${encodeURIComponent(name)}/${date}`});
  settle();
  shares(view);
}

async function photo(name, date, id, num) {
  const round = paging;
  const t = await api("trips/" + name);
  if (round !== paging) return;
  unreported(name, t);
  if (!t.days[date] || t.withheld) return downTo(name, date);
  const [record, people] = await Promise.all([api(`trips/${name}/days/${date}/day.private.json`), accounts() ? api(`trips/${name}/people`).catch(() => []) : []]);
  if (round !== paging) return;
  const read = readDay(name, date, record), m = read.moments.find(x => x.id === id);
  if (!m) return downTo(name, date);
  const list = read.photos(m), n = Number(num), i = list.indexOf(n);
  if (i < 0) { history.replaceState(null, "", momentHref(name, date, m)); return moment(name, date, id); }
  const names = Object.fromEntries(people.map(p => [p.person, p.name])), roll = (read.picks.get(n) || read.passed.get(n) || {}).roll;
  const contributor = accounts() && roll?.[8] === "." ? names[roll.slice(0, 8)] || "" : "";
  const step = (j, way, label, mark) => (list[j] != null ? `<a class="button light small" data-step="${way}" href="${photoHref(name, date, m, list[j])}" aria-label="${label}">${mark}</a>`
    : `<span class="button light small off" aria-hidden="true">${mark}</span>`);
  const position = k => photoPosition(k, list.length);
  const frame = new Image();
  frame.className = "big";
  frame.alt = position(i);
  frame.dataset.head = "";
  frame.dataset.fly = "photo:" + n;
  frame.src = read.picture(n);
  // Keep the current frame in place until the next one is ready, including on a slow phone connection.
  const previous = view.querySelector(".viewer [data-head]");
  if ((previous || level.level === "moment") && frame.decode) await frame.decode().catch(() => {});
  if (round !== paging) return;
  const focus = document.activeElement?.dataset.step;
  const oldStrip = view.querySelector(".thumbs");
  const reuse = previous && oldStrip?.children.length === list.length && list.every((j, k) => {
    const thumb = oldStrip.children[k];
    return thumb.getAttribute("href") === photoHref(name, date, m, j) && thumb.firstChild.getAttribute("src") === read.picture(j);
  });
  if (!reuse) {
    view.innerHTML = `<div class="viewer"><div class="photo-frame"></div><p class="by"></p>
      <div class="developed" role="group" aria-label="${say("照片调整", "Photo corrections")}"></div><p class="quiet developed-note" role="status" hidden></p><div class="row"></div></div>
      <nav class="thumbs" aria-label="${say("这个时刻的照片", "Photos of this moment")}">${list.map((j, k) => `<a href="${photoHref(name, date, m, j)}" aria-label="${position(k)}" aria-current="false"><img src="${esc(read.picture(j))}" alt="" loading="lazy"></a>`).join("")}</nav>
      ${settings()}`;
    swipePhotos(view.querySelector(".photo-frame"));
    settle();
  }
  view.querySelector(".viewer .by").textContent = [read.when(n), contributor, whyOf(read, n)].filter(Boolean).join(" · ");
  developing(name, read.picks.get(n) || read.passed.get(n) || {}, frame, round);
  view.querySelector(".viewer .row").innerHTML = `${step(i - 1, "prev", say("上一张照片", "Previous photo"), "‹")}<span class="counter" role="status">${i + 1} / ${list.length}</span>${step(i + 1, "next", say("下一张照片", "Next photo"), "›")}`;
  canvas({level: "photo", up: [momentHref(name, date, m), `‹ ${esc(read.title(m))}`]});
  const holder = view.querySelector(".photo-frame"), strip = view.querySelector(".thumbs"), active = strip.children[i];
  strip.querySelector('[aria-current="true"]')?.setAttribute("aria-current", "false");
  active.setAttribute("aria-current", "true");
  if (reuse && previous.src !== frame.src && !still()) {
    for (const effect of previous.getAnimations()) effect.cancel();
    previous.removeAttribute("data-head");
    previous.removeAttribute("data-fly");
    previous.alt = "";
    holder.replaceChildren(previous, frame);
    previous.animate([{opacity: 1}, {opacity: 0}], {duration: 200, easing: "ease-in", fill: "forwards"}).onfinish = () => previous.remove();
    frame.animate([{opacity: 0}, {opacity: 1}], {duration: 200, easing: "ease-out"});
  } else holder.replaceChildren(frame);
  const left = strip.scrollLeft + active.getBoundingClientRect().left - strip.getBoundingClientRect().left + (active.offsetWidth - strip.clientWidth) / 2;
  strip.scrollTo({left, behavior: reuse && !still() ? "smooth" : "instant"});
  if (focus) (view.querySelector(`[data-step="${focus}"]`) || active).focus({preventScroll: true});
}

// The corrections the service made to a photograph as it arrived, a switch each for the person who sent it and the
// trip's owner: Upright for its quarter turn, Straighten for its levelling and Tone, with Original for all three off
// and Rotate for a quarter turn by hand, and for its sender alone Sensitive. A change shows at once in the photograph
// the viewer holds, and in the day's pictures once the day is made again. Anyone else in a trip with accounts may
// report it, which hides it from them. Only a photograph the day's record marks as developed is asked about, so a day
// with none asks nothing.
async function developing(name, photo, frame, round) {
  const box = view.querySelector(".viewer .developed"), note = view.querySelector(".viewer .developed-note");
  if (!box) return;
  box.replaceChildren();
  box.onclick = null;
  note.hidden = true;
  const sha = photo.sha256;
  if (!photo.developed || !/^[0-9a-f]{64}$/.test(sha || "")) return;
  const path = `trips/${encodeURIComponent(name)}/developed/${sha}`;
  let shown = await api(path).catch(() => null);
  if (round !== paging || !shown || shown.state !== "developed") return;
  const draw = d => {
    const button = (key, label, on, off) => `<button type="button" class="small light" data-develop="${key}" aria-pressed="${on}"${off ? " disabled" : ""}>${label}</button>`;
    const leaned = d.auto.level !== 0 || (d.evidence.level.convergence || 0) !== 0, flag = d.sensitive;
    box.innerHTML = [d.may && button("original", say("原图", "Original"), d.set.turn === 0 && d.set.level === false && d.set.tone === false),
      d.may && d.auto.turn !== 0 && button("turn", say("转正", "Upright"), d.turn === d.auto.turn),
      d.may && leaned && button("level", say("拉直", "Straighten"), d.set.level !== false),
      d.may && button("tone", say("调色", "Tone"), d.tone),
      d.may && `<button type="button" class="small light" data-develop="rotate" aria-label="${say("逆时针旋转 90°", "Rotate 90° anticlockwise")}">${say("旋转", "Rotate")}</button>`,
      d.mine && button("sensitive", say("敏感", "Sensitive"), Boolean(flag && !flag.cleared), flag?.locked),
      !d.mine && accounts() && `<button type="button" class="small light" data-report>${say("举报", "Report")}</button>`].filter(Boolean).join("");
    if (flag?.locked) { note.textContent = say("这张照片可能有儿童裸露，其他人看不到它，作品里也不会用它。", "This photo may show a child with nudity. Nobody else sees it, and nothing the trip makes uses it."); note.hidden = false; }
  };
  draw(shown);
  const reporting = () => {
    const form = document.createElement("form");
    form.className = "report";
    const reasons = [["sexual", say("色情内容", "Sexual content")], ["violence", say("暴力或血腥", "Violence or gore")], ["harassment", say("骚扰", "Harassment")], ["other", say("其他", "Something else")]];
    form.innerHTML = `<fieldset><legend>${say("举报这张照片", "Report this photo")}</legend>
      ${reasons.map(([v, label], i) => `<label class="seen"><input type="radio" name="reason" value="${v}"${i ? "" : " required"}> ${label}</label>`).join("")}
      <textarea name="note" maxlength="500" rows="2" placeholder="${say("补充说明（可选）", "Anything to add (optional)")}"></textarea>
      <p class="quiet">${say("举报后这张照片不会再显示给你。发起人和运营者会收到通知，通知里不带照片。", "Once you report it, you won’t see this photo again. The trip owner and the service’s operator are told, without the photo.")}</p>
      <div class="row"><button type="submit" class="small">${say("发送举报", "Send report")}</button><button type="button" class="small light" data-cancel>${say("取消", "Cancel")}</button></div></fieldset>`;
    box.after(form);
    form.querySelector("[data-cancel]").onclick = () => form.remove();
    form.onsubmit = async e => {
      e.preventDefault();
      const sent = form.querySelector("[type=submit]");
      sent.disabled = true;
      try {
        await post(path + "/report", {reason: form.reason.value, note: form.note.value});
        if (round !== paging) return;
        (REPORTED.get(name) || REPORTED.set(name, new Set()).get(name)).add(sha);
        form.remove();
        box.replaceChildren();
        frame.replaceWith(Object.assign(document.createElement("div"), {className: "entry big", textContent: say("已举报", "Reported")}));
        note.textContent = say("已举报。这张照片不会再显示给你，运营者会审核。", "Reported. You won’t see this photo again, and the service’s operator will review it.");
        note.hidden = false;
      } catch (err) {
        sent.disabled = false;
        if (err.message !== SIGNED_OUT) { note.textContent = say("没能发送举报。", "Couldn’t send the report. ") + cause(err); note.hidden = false; }
      }
    };
  };
  box.onclick = async e => {
    if (e.target.closest("[data-report]")) return view.querySelector(".viewer form.report") ? null : reporting();
    const b = e.target.closest("[data-develop]");
    if (!b || b.disabled) return;
    const key = b.dataset.develop, on = b.getAttribute("aria-pressed") === "true";
    const next = (shown.turn + 90) % 360;
    const body = key === "original" ? {original: !on} : key === "turn" ? {turn: on ? 0 : null}
      : key === "rotate" ? {turn: next === shown.auto.turn ? null : next}
      : key === "level" ? {level: on ? false : null} : key === "sensitive" ? {sensitive: on ? (shown.sensitive?.by === "check" ? false : null) : shown.sensitive?.cleared ? null : true}
      : {tone: !on === shown.auto.tone ? null : !on};
    for (const x of box.querySelectorAll("button")) x.disabled = true;
    try {
      shown = await post(path, body);
      if (round !== paging) return;
      draw(shown);
      frame.src = `${ROOT}${path}/picture?large=1&v=${encodeURIComponent(shown.v || "")}`;
      note.textContent = key === "sensitive" ? (shown.sensitive && !shown.sensitive.cleared
        ? say("已标为敏感。其他人看到的是模糊图，之后制作的作品不会用它。", "Marked sensitive. Others see it blurred, and what the trip makes from now on leaves it out.")
        : say("已取消敏感标记。再次制作这一天时，作品可以用它。", "Not marked sensitive. The day can use it the next time it’s made."))
        : say("这一天再次制作时，作品也会用这个效果。", "The day’s pictures use this the next time the day is made.");
    } catch (err) {
      if (round !== paging) return;
      draw(shown);
      if (err.message === SIGNED_OUT) return;
      note.textContent = say("没能保存这个调整。", "Couldn’t save that change. ") + cause(err);
    }
    note.hidden = false;
  };
}

function swipePhotos(holder) {
  let start;
  holder.addEventListener("touchstart", e => { start = e.touches.length === 1 ? e.touches[0] : null; }, {passive: true});
  holder.addEventListener("touchend", e => {
    if (!start || e.touches.length || start.clientX < 24 || start.clientX > innerWidth - 24) return;
    const end = e.changedTouches[0], dx = end.clientX - start.clientX, dy = end.clientY - start.clientY;
    if (Math.abs(dx) > Math.max(45, Math.abs(dy) * 1.7)) view.querySelector(`[data-step="${dx < 0 ? "next" : "prev"}"]`)?.click();
  }, {passive: true});
}

// The day made, or made again for everyone, with the settings as they stand, which the page opens once it is made. A
// day that could not be asked for is said at the foot of the window as one that failed is, and both are left to the
// caller, whose page stays as it is.
async function build(name, date) {
  const boxes = [...document.querySelectorAll("[data-rule]")];
  localStorage.setItem("switches:" + name, JSON.stringify(Object.fromEntries(boxes.map(b => [b.dataset.rule, b.checked]))));
  const off = boxes.filter(b => !b.checked && !ASKED.includes(b.dataset.rule)).map(b => b.dataset.rule);
  const on = boxes.filter(b => b.checked && ASKED.includes(b.dataset.rule)).map(b => b.dataset.rule);
  let job;
  try {
    job = await post(`trips/${name}/days/${date}/build`, {off, on});
  } catch (err) {
    if (err.message !== SIGNED_OUT) tell({kind: "day", state: "failed"}, " · " + cause(err));
    throw err;
  }
  const done = await watch(job);
  if (done.state === "done") route();
  return done;
}

async function account(box) {
  const [devices, list, s] = await Promise.all([api("devices"), api("trips"), service().catch(() => null)]);
  const keys = passkeyed(s) ? await api("passkeys") : null, mails = Boolean(s && s.email);
  const titles = Object.fromEntries(list.map(t => [t.trip, t.title])), ours = list.filter(t => t.role !== "viewer" && !t.recovery);
  const always = () => me.faces ? say("取消对所有旅行的统一授权", "Stop agreeing for every trip") : say("对我参加的所有旅行统一授权", "Agree for every trip I’m in");
  box.innerHTML = `<p class="who">${esc(me.name)}</p>
    ${mails ? `<h2>${say("邮箱", "Email")}</h2><div class="row"><span class="mailbox">${esc(me.email || "")}</span><button class="small light" id="mailedit">${me.email
        ? say("更换邮箱", "Change email") : say("添加邮箱", "Add email")}</button></div>
      ${me.email ? "" : `<p class="quiet">${say("添加后可用邮箱验证码登录。", "Add an email to sign in with a code.")}</p>`}
      <form class="box" id="mailform" hidden></form><p class="quiet" id="mailnote" role="status"></p>` : ""}
    <h2>${say("在其他设备上登录", "Sign in on another device")}</h2><p class="quiet">${say("配对码 10 分钟内有效，只能使用一次。",
      "Each code works once and expires in 10 minutes.")}</p>
    <div class="row" id="pairs"><button class="light" data-pair="browser">${say("获取其他浏览器的配对码", "Get a code for another browser")}</button></div>
    <div id="paired" role="status"></div>
    <details><summary>${say("已登录的设备", "Signed-in devices")} · ${devices.length}</summary><table id="devices">${devices.map(d => `<tr><td>${KIND[d.kind] || esc(d.kind)}${d.this ? say("（当前设备）", " (this device)") : ""}</td>
      <td>${d.added ? say(dateOf(d.added) + "登录", "Signed in " + dateOf(d.added)) : ""}${d.scope === "upload" ? `<br><small class="quiet">${say(`仅可向“${esc(titles[d.trip] || d.trip)}”上传原片，有效期至 ${dateOf(d.until)}${d.bytes ? `，已上传 ${sized(d.sent)}，最多 ${sized(d.bytes)}` : ""}`,
        `Can upload originals only to “${esc(titles[d.trip] || d.trip)}”, until ${dateOf(d.until)}.${d.bytes ? ` ${sized(d.sent)} of ${sized(d.bytes)} uploaded.` : ""}`)}</small>` : ""}</td>
      <td><button class="small light" data-forget="${esc(d.name)}">${d.this ? say("退出登录", "Sign out") : say("移除", "Remove")}</button></td></tr>`).join("")}</table></details>
    ${keys ? `<details id="passkeys"><summary>${say("通行密钥", "Passkeys")} · ${keys.length}</summary><p class="quiet">${say("使用通行密钥登录，无需配对码。",
        "Use a passkey to sign in without a pairing code.")}</p>
      ${keys.length ? `<table id="keys">${keys.map(k => `<tr><td>${esc(k.label || say("通行密钥", "Passkey"))}${k.backed_up ? `<br><small class="quiet">${say("已同步备份", "Backed up")}</small>` : ""}</td>
        <td>${say(dateOf(k.made) + "添加", "Added " + dateOf(k.made))}${k.used ? `<br><small class="quiet">${say(dateOf(k.used) + "使用过", "Last used " + dateOf(k.used))}</small>` : ""}</td>
        <td><button class="small light" data-unkey="${esc(k.id)}">${say("移除", "Remove")}</button></td></tr>`).join("")}</table>` : ""}
      <div class="row"><button class="light" id="addkey">${say("添加通行密钥", "Add a passkey")}</button></div><p class="quiet" id="keymsg" role="status"></p></details>` : ""}
    ${ours.length ? `<details><summary>${say("AI 助手上传码", "AI assistant upload code")}</summary><p class="quiet">${say("使用这个码，AI 助手或电脑上的 <code>sycamo upload</code> 只能向指定旅行上传原片，无法查看其他内容。到期或达到上传上限后，权限自动失效。",
        "This code lets an AI assistant or <code>sycamo upload</code> on a computer upload originals to one trip. It gives no other access. Uploads stop when access expires or the upload limit is reached.")}</p>
      <form class="box" id="agent"><label>${say("选择旅行", "Upload to")}</label><select name="trip">${ours.map(t => `<option value="${esc(t.trip)}">${esc(t.title)}</option>`).join("")}</select>
        <div class="row numbers"><label>${say("有效期（天）", "Access duration (days)")}</label><input name="days" type="number" min="1" max="30" value="7">
          <label>${say("上传上限（GB，选填）", "Upload limit in GB (optional)")}</label><input name="gb" type="number" min="0.1" step="0.1"></div>
        <div class="row"><button>${say("生成上传码", "Generate upload code")}</button></div><div id="agentcode" role="status"></div></form></details>` : ""}
    <details><summary>${say("人脸识别", "Face recognition")}</summary><p class="quiet">${say("每趟旅行都要全员同意，才会开启人脸识别。在这里同意，适用于你参加的所有旅行，你仍可以在任意一趟旅行中单独撤回。梧桐记只在每趟旅行内比对人脸，不跨旅行比对，也不与任何外部资料比对，只认出有人标记过的成员，也不会为旅行以外的任何人标注姓名。",
      "Face recognition is on in a trip only while everyone in it agrees. Agreeing here counts for every trip you’re in, and you can still withdraw in any one trip. Sycamo compares faces only within each trip, never across trips or with anything outside them, names only the members someone has marked and never names anyone outside the trip.")}</p>
    <div class="row"><button class="light" id="always">${always()}</button></div></details>
    <details><summary>${say("删除账号", "Delete account")}</summary><p class="quiet">${say("你创建的旅行和你的私人记录会永久删除。其他成员会保留各自的私人记录。你将退出其余旅行并撤回上传的原片。此操作无法撤销。",
      "This permanently deletes your trips and private records. Other members keep their own private records. You’ll leave all other trips and your uploads to them will be withdrawn. This can’t be undone.")}</p>
    <div class="row"><button id="forsake" class="light danger">${say("删除我的账号", "Delete my account")}</button></div></details>`;
  const $ = id => document.getElementById(id);
  // A code to type on the device to be let in, in two groups of five.
  const shown = (code, line) => `<p class="code">${code.slice(0, 5)} ${code.slice(5)}</p><p class="quiet">${line}</p>`;
  // The account drawn again with its passkeys as they are now, their fold open.
  const rekey = async () => { await account(box); if ($("passkeys")) $("passkeys").open = true; };
  // An address added or changed by the two steps of signing in by email, the code going to the account signed in.
  if (mails) $("mailedit").onclick = () => {
    $("mailedit").hidden = true;
    $("mailform").hidden = false;
    emailed($("mailform"), $("mailnote"), async (address, code) => {
      await post("me/email", {email: address, code});
      me = await api("me");
      await account(box);
      $("mailnote").textContent = say("邮箱已保存。", "Email saved.");
    });
    $("mailto").focus();
  };
  if (keys) {
    $("addkey").onclick = async e => {
      e.target.disabled = true;
      try { await makePasskey(); me = await api("me"); await rekey(); } catch (err) { $("keymsg").textContent = unkeyed(err); }
      e.target.disabled = false;
    };
    if ($("keys")) $("keys").onclick = async e => {
      const button = e.target.closest("[data-unkey]");
      if (!button || !confirm(say("移除后将无法用这把通行密钥登录。确定移除？", "Remove this passkey? You won’t be able to sign in with it again."))) return;
      try {
        await post(`passkeys/${encodeURIComponent(button.dataset.unkey)}/remove`);
        return rekey();
      } catch (err) { $("keymsg").textContent = say("移除失败。", "Couldn’t remove the passkey. ") + why(err); }
    };
  }
  $("devices").onclick = async e => {
    const button = e.target.closest("[data-forget]"), d = button && devices.find(x => x.name === button.dataset.forget);
    if (!d || !confirm(d.this ? say("在这台设备上退出登录？", "Sign out on this device?")
      : say(`移除这台${KIND[d.kind] || "设备"}？移除后，该设备将立即退出登录。`, `Remove this ${(KIND[d.kind] || "device").toLowerCase()}? It will be signed out immediately.`))) return;
    try {
      await post(`devices/${encodeURIComponent(d.name)}/remove`);
      if (d.this) signIn(say("已退出登录。", "Signed out.")); else route();
    } catch (err) { alert(say("操作失败。", "Something went wrong. ") + why(err)); }
  };
  $("pairs").onclick = async e => {
    const button = e.target.closest("[data-pair]");
    if (!button) return;
    try {
      const made = await post("pairings", {kind: button.dataset.pair});
      $("paired").innerHTML = shown(made.code, say(`请在 ${clock(made.until)} 前用此码登录另一个浏览器中的梧桐记。`,
        `Before ${clock(made.until)}, enter this code when signing in to Sycamo in your other browser.`));
    } catch (err) { $("paired").textContent = say("配对码生成失败。", "Couldn’t generate a pairing code. ") + why(err); }
  };
  if (ours.length) $("agent").onsubmit = async e => {
    e.preventDefault();
    const f = new FormData(e.target), gb = parseFloat(f.get("gb")), days = +f.get("days");
    try {
      const made = await post("pairings", {kind: "computer", scope: "upload", trip: f.get("trip"), days, bytes: gb > 0 ? Math.round(gb * 1e9) : null});
      $("agentcode").innerHTML = shown(made.code, say(`把上传码和服务地址 ${esc(location.origin)} 一起提供给 AI 助手。助手需在 ${clock(made.until)} 前使用此码，随后可在 ${days} 天内向“${esc(titles[f.get("trip")])}”上传原片。`,
        `Give your AI assistant this code and the service address ${esc(location.origin)}. It must use the code before ${clock(made.until)}. It can then upload originals to “${esc(titles[f.get("trip")])}” for ${many(days, "day")}.`));
    } catch (err) { $("agentcode").textContent = say("上传码生成失败。", "Couldn’t generate an upload code. ") + why(err); }
  };
  $("always").onclick = async e => {
    e.target.disabled = true;
    try {
      me.faces = (await post("me/faces", {always: !me.faces})).faces;
      e.target.textContent = always();
    } catch (err) { alert(say("操作失败。", "Something went wrong. ") + why(err)); }
    e.target.disabled = false;
  };
  $("forsake").onclick = forsake;
}

// Deletes the account signed in once its name is typed, from the settings or the page of a suspended account.
async function forsake() {
  const typed = prompt(say(`账号删除后无法恢复。请输入你的名字“${me.name}”确认删除。`, `This can’t be undone. Type your name “${me.name}” to delete your account.`));
  if (typed === null) return;
  if (typed.trim() !== me.name.trim()) return alert(say("名字不匹配，账号未删除。", "The name didn’t match. Your account hasn’t been deleted."));
  try {
    await post("me/remove");
    me = null;
    byId("who").textContent = "";
    canvas({level: "gate"});
    view.innerHTML = `<div class="start"><h1>${say("账号已删除", "Account deleted")}</h1><p class="quiet">${say("你创建的旅行和上传的原片均已删除。感谢你使用梧桐记。",
      "The trips you created and the originals you uploaded have been deleted. Thank you for using Sycamo.")}</p></div>`;
  } catch (err) {
    alert(err.status === 409 ? say("你参加的旅行中还有任务在排队或处理中，请等任务全部完成后再删除账号。", "One of your trips still has tasks queued or in progress. Wait for them to finish before deleting your account.")
      : say("删除未完成。", "Deletion incomplete. ") + why(err));
  }
}

let opened = null;
// What keeps the studio's words typed and not saved under the day when it is drawn again in place, as when the day is
// made again, and whether it kept any, which the day then says.
let keepWords = null, carried = false;
// The sheets a level drawn again in place keeps open, as when someone is let in or a day is made.
const KEPT = new Set(["settingssheet", "privacysheet", "people", "waysheet"]);
// The reports of every trip, for the service's operators: each photograph in place, blurred until a tap, never
// copied or mailed, with who reported it and why, and a decision on it, whose reason its sender is told.
async function reviewing() {
  const round = paging, found = await api("reports", {cache: "no-store"});
  if (round !== paging) return;
  const REASON = {sexual: say("色情内容", "Sexual content"), violence: say("暴力或血腥", "Violence or gore"), harassment: say("骚扰", "Harassment"), other: say("其他", "Something else")};
  const STATE = {open: say("待审核", "Open"), hidden: say("已隐藏", "Hidden"), restored: say("已恢复", "Restored"), suspended: say("已停用上传者", "Sender suspended")};
  const ACTION = {hide: say("对所有人隐藏", "Hide for everyone"), restore: say("恢复", "Restore"), suspend: say("停用上传者", "Suspend the sender")};
  const WHY = {sexual: say("可能是色情内容", "may be sexual"), gore: say("可能是血腥内容", "may be gory")};
  canvas({level: "gate", up: ["#/", UP_TRIPS]});
  const box = document.createElement("div");
  box.className = "cases";
  box.innerHTML = `<h1>${say("举报", "Reports")}</h1>` + (found.length ? found.map(r => `<section class="case" data-report="${esc(r.id)}">
      <div class="row"><b>${esc(REASON[r.reason] || r.reason)}</b><small>${esc(STATE[r.state] || r.state)} · ${esc(timed(r.at))}</small></div>
      ${r.gone ? `<p class="quiet">${say("这张照片已撤回。", "The photo was withdrawn.")}</p>` : `<button type="button" class="shown" data-show><img alt="${say("被举报的照片", "The reported photo")}" src="${ROOT}reports/${esc(r.id)}/picture"><span>${say("轻点查看", "Tap to see it")}</span></button>`}
      <p class="quiet">${esc(say(`旅行：${r.title || r.trip} · 举报人：${r.by.name || r.by.person} · 上传者：${r.sender?.name || "?"}${r.sender?.suspended ? "（已停用）" : ""}`,
        `Trip: ${r.title || r.trip} · Reported by ${r.by.name || r.by.person} · Sent by ${r.sender?.name || "?"}${r.sender?.suspended ? " (suspended)" : ""}`))}</p>
      ${r.note ? `<p>${esc(r.note)}</p>` : ""}${r.check?.why ? `<p class="quiet">${esc(say("自动检查：", "Automatic check: ") + (WHY[r.check.why] || r.check.why) + (r.check.child ? say("，有儿童", ", with a child") : ""))}</p>` : ""}
      ${(r.decisions || []).map(d => `<p class="quiet">${esc(ACTION[d.action] || d.action)} · ${esc(timed(d.at))} · ${esc(d.reason)}</p>`).join("")}
      <textarea maxlength="500" rows="2" placeholder="${say("理由，会告诉上传者", "Reason, which the sender is told")}"></textarea>
      <div class="row">${Object.entries(ACTION).map(([a, label]) => `<button type="button" class="small light" data-action="${a}">${label}</button>`).join("")}</div>
      <p class="quiet" role="status"></p></section>`).join("") : `<p class="quiet">${say("没有举报。", "No reports.")}</p>`);
  view.replaceChildren(box);
  box.onclick = async e => {
    const show = e.target.closest("[data-show]"), b = e.target.closest("[data-action]"), item = e.target.closest(".case");
    if (show) return show.classList.add("open");
    if (!b || !item) return;
    const reason = item.querySelector("textarea").value.trim(), told = item.querySelector("[role=status]");
    if (!reason) { told.textContent = say("请写下理由，上传者会看到。", "Write the reason, which the sender sees."); return; }
    for (const x of item.querySelectorAll("[data-action]")) x.disabled = true;
    try {
      await post(`reports/${item.dataset.report}`, {action: b.dataset.action, reason});
      if (round === paging) reviewing();
    } catch (err) {
      for (const x of item.querySelectorAll("[data-action]")) x.disabled = false;
      if (err.message !== SIGNED_OUT) told.textContent = say("没能保存这个决定。", "Couldn’t save that decision. ") + cause(err);
    }
  };
}

async function route() {
  stopRecording();
  clearTimeout(ticking);
  tracking++;
  const round = ++paging;
  heard();
  carried = Boolean(keepWords && location.hash === opened && keepWords());
  keepWords = null;
  const parts = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean).map(decodeURIComponent);
  const same = location.hash === opened, first = opened === null, before = level.level;
  const keep = same ? [...document.querySelectorAll("dialog.sheet[open]")].map(b => b.id).filter(id => KEPT.has(id)) : [];
  finishFlight?.();
  const backToMoment = before === "photo" && parts[3] === "m" && parts[4] && !parts[5] ? view.querySelector(".viewer [data-head]")?.dataset.fly : null;
  const stepping = before === "photo" && parts[3] === "m" && parts[5];
  const flight = same || first || stepping ? (tapped = null) : takeoff();
  try {
    if (parts[0] === "join") return await join(parts[1]);
    if (parts[0] === "pair") return await signIn("", parts[1] || "");
    if (parts[0] === "signin") return scanLink();
    const person = await api("me");
    if (round !== paging) return;
    me = person;
    // A device that waits on its request to join a trip may only learn how the request stands.
    if (me.request && location.hash !== "#/wait/" + me.request) history.replaceState(null, "", "#/wait/" + me.request);
    document.getElementById("who").innerHTML = me.person ? `<a href="#/me" title="${SETTINGS}" aria-label="${esc(me.name)} · ${SETTINGS}" aria-haspopup="dialog"><span>${esc(me.name)}</span>
      <svg width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M2 6h3m6 0h7M2 14h7m6 0h3"/><circle cx="8" cy="6" r="3"/><circle cx="12" cy="14" r="3"/></svg></a>` : me.request ? "" : esc(me.device);
    const [at, name, date, under, id, num] = parts;
    if (me.suspended) {
      canvas({level: "gate"});
      view.innerHTML = `<div class="start"><img class="mark" src="mark.svg" alt="" width="84" height="48"><h1>${say("账号已停用", "Account suspended")}</h1>
        <p class="quiet">${esc(say("运营者停用了这个账号。理由：", "The service’s operator suspended this account. The reason: ") + (me.suspended.reason || ""))}</p>
        <div class="row"><button id="forsake" class="light danger">${say("删除我的账号", "Delete my account")}</button></div></div>`;
      document.getElementById("forsake").onclick = forsake;
      return;
    }
    if (me.request) pending(me.request);
    else if (at === "wait" && name && accounts()) pending(name);
    else if (at === "trip" && name) await trip(name);
    else if (at === "day" && name && date && under === "m" && id && num) await photo(name, date, id, num);
    else if (at === "day" && name && date && under === "m" && id) await moment(name, date, id);
    else if (at === "day" && name && date) await day(name, date);
    else if (at === "me" && accounts()) { await trips(); keep.push("settingssheet"); }
    else if (at === "reports" && me.operator) await reviewing();
    else await trips();
    if (round !== paging) return;
    // A page drawn again in place, as when a day is made, keeps where it was read.
    if (location.hash !== opened && !stepping) { scrollTo(0, 0); journal.scrollTop = 0; }
    if (backToMoment && level.level === "moment") {
      const image = view.querySelector(`.gallery [data-fly="${backToMoment}"]`), stack = image?.closest("details");
      if (stack) stack.open = true;
      if (image) {
        const r = image.getBoundingClientRect();
        if (r.top < topbar.offsetHeight || r.bottom > innerHeight - dock.offsetHeight) image.scrollIntoView({block: "center"});
        image.closest("a").focus({preventScroll: true});
      }
    }
    opened = location.hash;
    for (const box of keep.map(byId)) rise(box, null, same);
    const asked = wanted && byId(wanted);
    wanted = null;
    if (asked) rise(asked);
    const target = flight && level.level !== before ? land(flight) : null;
    if (!same && !first && !stepping) unfold(target);
  } catch (err) {
    // What could not be opened is said with a way to load it again.
    if (round === paging && err.message !== SIGNED_OUT) {
      canvas({level: "gate", up: parts.length ? ["#/", UP_TRIPS] : null});
      view.innerHTML = `<p class="quiet" id="failed"></p>`;
      unread(document.getElementById("failed"), err.status === 410 ? say("部分照片已不再对全员可见。请返回旅行页查看最新作品。",
        "Some photos are no longer shared with everyone. Return to the trip to see the latest highlights.")
        : say(`出错了。${why(err)}。`, `Something went wrong. ${why(err)}`), () => route());
    }
  }
}
window.addEventListener("hashchange", route);
route();
