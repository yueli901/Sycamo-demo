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
const RULES = say({lead: "主图", cover: "封面", featured: "精选", kept: "保留", posted: "投稿里有", chosen: "换上的", "best of the rest": "评分最高"},
  {lead: "Lead", cover: "Cover", featured: "Featured", kept: "Kept", posted: "In a post", chosen: "Swapped in", "best of the rest": "Highest score"});
const REASONS = say({
  "looks like a chosen photograph": "和选中的照片太像", "its moment holds enough chosen photographs": "这个场景选够了",
  "the day is full": "这一天选满了", "its subject is not a traveller": "主角不是旅伴", "it shows food and no traveller": "只有食物，没有旅伴",
  "it shows things and no traveller": "只有物件，没有旅伴", "one shot with a chosen photograph": "和选中的是同一个镜头",
  "the day lists its own picks": "这一天的照片是挑过的"}, {
  "looks like a chosen photograph": "too like a pick", "its moment holds enough chosen photographs": "enough from its moment",
  "the day is full": "the day is full", "its subject is not a traveller": "its subject is not a traveller", "it shows food and no traveller": "food and no traveller",
  "it shows things and no traveller": "things and no traveller", "one shot with a chosen photograph": "the same shot as a pick",
  "the day lists its own picks": "the day's picks were chosen by hand"});
const SKIPS = [
  [/^needs (\d+) photographs, the day has (\d+)$/, say("要 $1 张照片，这一天精选了 $2 张", "needs $1 photos, the day has $2 picks")],
  [/^no photograph fits slot (\d+) without cutting a person$/, say("第 $1 个照片位放不下不切到人的照片", "no photo fits slot $1 without cutting a person")],
  [/^needs (\d+) named stops, the day has (\d+)$/, say("要 $1 个有名字的停留点，这一天有 $2 个", "needs $1 named stops, the day has $2")],
  [/^no photographs of different named stops fit the slots in the order they were taken$/, say("找不到按拍摄先后、各在不同停留点的一组照片",
    "no photos of different named stops fit the slots in the order taken")],
  [/^no photographs fit the slots in the order they were taken$/, say("找不到按拍摄先后放得下的一组照片", "no photos fit the slots in the order taken")],
  [/^no photograph for slot (\d+) gives its camera's settings$/, say("第 $1 个照片位找不到记下相机参数的照片", "no photo for slot $1 records its camera settings")],
  [/^the day has no words for (.+)$/, say("这一天没有可印的字（$1）", "the day has no words to print for $1")]];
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
// The service's refusals, which the Chinese pages show as they come, as sentences for someone reading English.
const PLAIN = [
  [/^a viewer of the trip may look at it but not change it$/, "You can look at this trip but not change it."],
  [/^only the trip's owner may do that$/, "Only the trip's organiser can do that."],
  [/^only someone who may change the trip makes a version the group's$/, "Only the trip's organiser or a contributor can make a version the group's."],
  [/^you have no version of your own to make the group's$/, "You have no version of your own to make the group's."],
  [/^your version of this share was saved on another device since: open it again$/, "Your version was saved on another device in the meantime. Open the day again."],
  [/^the day was made again since: open it again$/, "This day was made again in the meantime. Open it again."],
  [/^the day's story changed since the version shown: open the day again once it is made again$/,
    "This day was changed elsewhere in the meantime. Open it again once it is made again."],
  [/^a photograph named is no longer in the trip: open the day again$/, "A photo is no longer in the trip. Open the day again."],
  [/^a job is running on the trip, try again when it is done$/, "Something is being made for this trip. Try again when it is done."],
  [/^a job of the trip is queued or running: try again when it is done$/, "Something is queued or being made for this trip. Try again when it is done."],
  [/^too many codes that were not codes: try again in ten minutes$/, "Too many wrong codes. Try again in ten minutes."],
  [/^the trip holds as many originals as it may, (\d+)$/, "This trip is full: it holds at most $1 originals."],
  [/^the trip may hold ([\d.]+) GB of originals and this one goes past it$/, "This trip holds at most $1 GB of originals, and this one would go past it."],
  [/^the service is short of room: try again later$/, "The service is short of space. Try again later."],
  [/^this device has sent as many bytes as it was let send$/, "This device has sent all it may send."],
  [/^this device may only send originals to one trip$/, "This device may only send originals to one trip."],
  [/^an original is at most 2 GB$/, "An original can be at most 2 GB."],
  [/^(.+) sent another file named (.+)$/, "$1 already sent another file named $2."],
  [/^there is a trip of that name$/, "There is a trip with that short name already."],
  [/^you have started as many trips as you may$/, "You have started as many trips as you can."],
  [/^a trip is a-z, 0-9 and dashes, at most 40$/, "A short name has only a to z, 0 to 9 and dashes, at most 40."],
  [/^lang is en or zh$/, "The language is English or Chinese."],
  [/^the time zone is not an IANA zone such as Europe\/Lisbon$/, "Write the time zone as a region and a city, such as Europe/London."],
  [/^members map short names to the names the book prints$/, "Write the travellers as short name=name, such as a=Sam, b=Alex."],
  [/^the owner of a trip leaves it by removing it$/, "The organiser of a trip leaves it by deleting it."],
  [/^no original of yours in the trip has that SHA-256$/, "That original is not yours, or it is no longer in the trip."],
  [/^a photograph left the trip since this was made: it is being made again without it$/,
    "A photo is no longer shown to everyone in this trip, so this is being made again without it."],
  [/^prepare the trip first$/i, "Sort the trip's photos first."],
  [/^the trip has no photographs yet$/i, "The trip has no photos yet."],
  [/^make the day first$/, "Make the day first."],
  [/^not made yet$/, "This has not been made yet."],
  [/^no such trip$/, "There is no such trip, or you are not in it."],
  [/^no such person in the trip$/, "That person is no longer in this trip."],
  [/^no such job$/, "This job is no longer on the service."],
  [/^no trip of yours to send originals to by that name$/, "You have no trip by that name to send originals to."],
  [/^a device is at most 31 letters, digits, dots, dashes or underscores$/, "A device name can be at most 31 letters, digits, dots, dashes or underscores."],
  [/^a device is a letter or digit, then letters, digits, dots, dashes or underscores$/,
    "A device name starts with a letter or digit, followed by letters, digits, dots, dashes or underscores."],
  [/^frames holds the frames of the trip's clips and names no device$/, "The name frames is kept for the frames of the trip's videos. Choose another device name."],
  [/^a file needs a plain name$/, "That file name cannot be used."],
  [/^the body ended early$/, "The connection dropped before everything arrived. Try again."],
  [/^the body does not match its SHA-256$/, "The file arrived damaged. Try again."],
  [/^too large$/, "That is too large to send."],
  [/^that token is not a device's$/, "That token is not right."],
  [/^no such invite, or its time is up$/, "This invite is not valid, or it has expired."],
  [/^no such code, or its time is up$/, "This code is not valid, or it has expired."],
  [/^no such invite$/, "This invite is no longer open."],
  [/^no such request waiting$/, "This request is no longer waiting for an answer."],
  [/^no such request$/, "This request is no longer on the service."],
  [/^role is contributor or viewer$/, "Choose contributor or viewer."],
  [/^this device waits for the trip's owner to answer its request$/, "This device is waiting for the organiser to answer its request."],
  [/^you have an account already: an invite to start trips is for someone new$/, "You have an account already. This invite is for someone new."],
  [/^name is how the trips you join know you, at most 60 letters$/, "Your name can be at most 60 characters."],
  [/^the service failed$/, "Something went wrong on the service."],
  [/^the service stopped before the job finished$/, "The service stopped before this was done."],
  [/^outside the private network$/, "This device is outside the service's private network."]];
const plain = text => {
  const said = String(text ?? ""), found = PLAIN.find(([pattern]) => pattern.test(said));
  if (found) return said.replace(...found);
  if (/^\d+$/.test(said)) return `The service answered ${said}.`;
  return said.charAt(0).toUpperCase() + said.slice(1) + (/[.!?…]$/.test(said) ? "" : ".");
};
// Why something failed, as the service or the browser said it.
const why = err => (EN ? plain(err.message) : err.message);
// Why a call to the service failed: as the service said, or that the connection dropped when no answer came.
const DROPPED = say("网络断了", "The connection dropped.");
const cause = err => (err.status ? why(err) : DROPPED);
const SWITCHES = say({travellers: ["认出旅伴", "按标过的脸认出谁是旅伴，下面几条都要用到"], held: ["放下路人和物件", "主角是路人、只拍了食物或物件的照片不进精选"],
  shot: ["同一镜头只留一张", "同样的旅伴十秒之内只留一张"], smile: ["看笑容", "旅伴笑得越开心，照片分越高"],
  lead: ["自动选主图", "挑一张旅伴都笑着的照片或一张空镜做海报主图"], food: ["美食页", "没进精选的食物照片拼成一张，放在组图最后，排叙事顺序时放在收尾那张之前"],
  visits: ["按到访切分", "模型目录里有地图数据时，按照片拍到的地方把停留点切成几段到访"],
  essay: ["叙事顺序", "试验中，默认关：领起的那张在前，一幅景色或黄昏收尾，中间每一张都和前一张不同"],
  route: ["路线卡", "第一张之后画出这一天的停留点，住处和住处附近不画"],
  looks: ["样式", "组图在留白、拍立得、胶片等每种样式里各画一遍，挑一种发"],
  video: ["视频", "封面和组图按分享的顺序连成一段视频，实况照片和视频片段在自己的位置动起来，带原声"],
  motion: ["画面动起来", "视频里的静态照片缓缓推近旅途中反复出现的人，照片里没有这样的人就从中间拉远，前后两张交叠着淡入淡出"],
  live: ["实况", "组图里有照片的图都做成实况照片，播放照片自己的动态部分，或者它在视频里的缓缓移动，别的样式在 iPhone 上存进相册时也做成实况"]}, {
  travellers: ["Know the travellers", "Tells who the travellers are by the faces marked. The rules below need it."],
  held: ["Leave out strangers and things", "A photo whose subject is a stranger, or that shows only food or things, is not picked."],
  shot: ["One photo per shot", "Keeps one photo of the same travellers within ten seconds."], smile: ["Look for smiles", "The happier the travellers look, the higher a photo scores."],
  lead: ["Choose a lead photo", "Picks a photo where every traveller smiles, or a view with nobody in it, to lead the covers."],
  food: ["Food page", "Food photos that were not picked go on one page at the end of the carousel, before the closing photo in story order."],
  visits: ["Split stops into visits", "With map data in the model folder, splits each stop into visits by where its photos were taken."],
  essay: ["Story order", "Experimental, off by default: the lead photo first, a view or dusk last, and each photo between unlike the one before."],
  route: ["Route card", "After the first page, draws the day's stops, leaving out where you stay and around it."],
  looks: ["Looks", "Draws the carousel in every look, such as White space, Instant and Film, to choose one to post."],
  video: ["Movie", "Joins the cover and the carousel into one movie in the order shared, with Live Photos and videos moving in place, with their sound."],
  motion: ["Motion", "In the movie, still photos slowly close in on the people who come back across the trip, or draw back from the middle when there are none, and fade into each other."],
  live: ["Live Photos", "Makes each page with a photo a Live Photo that plays the photo's own motion, or its slow move from the movie. Other looks become Live Photos too when saved to Photos on iPhone."]});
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
const ROLE = say({owner: "发起人", contributor: "参与者", viewer: "观看者"}, {owner: "Organiser", contributor: "Contributor", viewer: "Viewer"});
const KIND = say({browser: "浏览器", phone: "手机", computer: "电脑"}, {browser: "Browser", phone: "Phone", computer: "Computer"});
// A pairing code, ten of the capitals and digits that no one takes for one another.
const PAIRED = /^[A-HJKMNP-Z2-9]{10}$/;
// A trip's join code, six digits that its organiser shows, and the digits typed, full-width ones too, without gaps.
const SIX = /^[0-9]{6}$/;
const digitsOf = s => String(s ?? "").normalize("NFKC").replace(/[\s\u2010-\u2015-]/g, "");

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

const SIGNED_OUT = say("需要登录", "Sign-in needed");
// A call that got no answer says that the connection dropped, as an original sent does.
async function api(path, options = {}) {
  const r = await fetch(ROOT + path, {credentials: "same-origin", ...options}).catch(() => { throw new Error(DROPPED); });
  if (r.status === 401) { signIn(); throw new Error(SIGNED_OUT); }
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
// What the service's settings tell anyone before they sign in: whether it keeps accounts, and its privacy notice.
const service = () => fetch(ROOT + "service").then(async r => {
  if (r.ok) return r.json();
  throw Object.assign(new Error((await r.json().catch(() => ({}))).error || String(r.status)), {status: r.status});
});
// The privacy notice that the service's settings name, linked wherever someone comes in.
function notice(s) {
  const box = document.getElementById("privacy");
  if (box) box.innerHTML = /^https?:\/\//.test(s.privacy || "") ? say(`这个服务怎样保存和使用你的数据，见<a href="${esc(s.privacy)}" target="_blank" rel="noopener">隐私说明</a>。`,
    `How this service keeps and uses your data is set out in its <a href="${esc(s.privacy)}" target="_blank" rel="noopener">privacy notice</a>.`) : "";
}
// The settings that could not be read are said where the privacy notice goes, with a way to try again.
const unnoticed = (err, again) => unread(document.getElementById("privacy"), say(`没读到这个服务的隐私说明：${cause(err)}。`,
  `The service's privacy notice could not be read: ${cause(err)}`), again);

// Signing in, by a pairing code that another device of the person made, by a device's token, or by an invite link or a
// trip's join code given here. A household's service lets a device in by the token its command line gives, and one
// with accounts by an invite or a pairing code, and its command line gives no token.
async function signIn(said = "") {
  me = null;
  document.getElementById("who").textContent = "";
  const s = await service().catch(failed => ({failed}));
  view.innerHTML = `<img class="mark" src="mark.svg" alt="" width="84" height="48"><h1>${say("登录", "Sign in")}</h1><p class="quiet">${s.accounts === false
      ? say("用自己的服务，就填 <code>sycamo serve 目录 --add-device 名字</code> 给出的口令。这台设备会记住你。",
        "On the service's computer, <code>sycamo serve FOLDER --add-device NAME</code> gives a token for this device: enter it here. This device will remember you.")
      : say("要加入一趟旅行，打开发起人发来的邀请链接或者扫它的二维码，也可以把发起人那里显示的六位加入码填在这里。已经有账号的话，在已经登录的浏览器里点右上角你的名字，拿一个配对码填在这里。这台设备会记住你。",
        "To join a trip, open the invite link its organiser sent you or scan its QR code, or enter here the six-digit join code the organiser shows. If you have an account, select your name at the top right in a browser where you are signed in, get a pairing code and enter it here. This device will remember you.")}</p>
    <form class="box" id="in"><label>${s.accounts === false ? say("配对码或口令", "Pairing code or token") : say("配对码、加入码或口令", "Pairing code, join code or token")}</label><input id="token" autocomplete="off" autocapitalize="characters" spellcheck="false">
      <div class="row"><button>${say("登录", "Sign in")}</button></div><p id="msg" class="quiet">${esc(said)}</p></form><p class="quiet" id="privacy"></p>`;
  if (s.failed) unnoticed(s.failed, () => signIn(said)); else notice(s);
  document.getElementById("in").onsubmit = async e => {
    e.preventDefault();
    const given = document.getElementById("token").value.trim(), msg = document.getElementById("msg");
    const invite = given.match(/#\/join\/([\w-]+)/);
    if (invite) { location.hash = "#/join/" + invite[1]; return; }
    if (SIX.test(digitsOf(given))) { location.hash = "#/join/" + digitsOf(given); return; }
    const code = given.replace(/[\s-]/g, "").toUpperCase(), paired = PAIRED.test(code);
    try {
      let r = await enter(paired ? "pair" : "session", paired ? {code} : {token: given});
      // A code made for a phone or a computer gives its token rather than a cookie, which signs this browser in all the same.
      const made = paired && r.ok ? await r.json() : null;
      if (made && made.token) r = await enter("session", {token: made.token});
      if (r.ok) return route();
      msg.textContent = r.status === 429 ? say("试错太多次了，十分钟以后再试", "Too many tries. Try again in ten minutes.")
        : paired ? say("配对码不对，或者已经过了十分钟", "That pairing code is not right, or its ten minutes are up.")
        : r.status === 401 ? say("口令不对", "That token is not right.") : say(`没登录上（${r.status}）`, `Could not sign in (${r.status}).`);
    } catch { msg.textContent = say("连不上服务", "Cannot reach the service."); }
  };
}

// What the service says to someone asking to join, as the join page tells them.
const JOINING = [
  [/^no such invite, or its time is up$/, say("这个邀请不对，或者已经过期了，请邀请你的人再发一个。", "This invite is not right, or it has expired. Ask the person who invited you for a new one.")],
  [/^no trip has that code just now: enter the one its owner shows$/, say("现在没有哪趟旅行是这个码，请填发起人那里正显示的码。", "No trip has that code just now. Enter the one the organiser is showing.")],
  [/^two trips have that code just now: enter the next one it changes to$/, say("这一分钟有两趟旅行碰巧是这个码，等它换了再填新的。", "Two trips have that code this minute. Enter the next one once it changes.")],
  [/^this device gave too many wrong codes: try again in ten minutes$/, say("这台设备填错太多次了，十分钟以后再试。", "This device entered too many wrong codes. Try again in ten minutes.")],
  [/^too many wrong codes were given for this trip's code: try again in ten minutes$/, say("这趟旅行的码被填错太多次了，十分钟以后再试。",
    "Too many wrong codes were entered for this trip. Try again in ten minutes.")],
  [/^too many codes that were not codes: try again in ten minutes$/, say("试错太多次了，十分钟以后再试。", "Too many tries. Try again in ten minutes.")],
  [/^the trip has as many requests waiting as it may: try again once its owner has answered them$/, say("这趟旅行等着同意的请求太多了，等发起人处理完再试。",
    "This trip has too many requests waiting. Try again once the organiser has answered them.")],
  [/^you have an account already: an invite to start trips is for someone new$/, say("你已经有账号了，这个邀请是给还没有账号的朋友的。",
    "You have an account already, and this invite is for a friend who has none yet.")],
  [/^name is how the trips you join know you, at most 60 letters$/, say("名字最多 60 个字。", "A name can be at most 60 characters.")]];
const joining = text => (JOINING.find(([pattern]) => pattern.test(text)) || [null, EN ? plain(text) : text])[1];

// A request to join a trip from a form that holds the name of someone new and, unless it came by an invite link whose
// code is given, the digits of a join code. A request goes to the page that waits on it, and someone let in at once, by
// an invite made before links asked, to the trip.
async function joinBy(form, msg, code) {
  const f = new FormData(form), typed = f.has("code"), given = typed ? digitsOf(f.get("code")) : code;
  if (typed && !SIX.test(given)) { msg.textContent = say("加入码是六位数字。", "A join code is six digits."); return; }
  try {
    const r = await enter("join", {code: given, name: f.has("name") ? String(f.get("name")).trim() : undefined, kind: "browser"});
    const made = await r.json().catch(() => ({}));
    if (r.ok) { history.replaceState(null, "", r.status === 202 ? "#/wait/" + made.id : made.trip ? "#/trip/" + made.trip : "#/"); return route(); }
    msg.textContent = joining(made.error || String(r.status));
  } catch { msg.textContent = say("连不上服务", "Cannot reach the service."); }
}

// Joining a trip, by an invite link opened with its code in the page's address, or by a join code typed on the page,
// last, since it changes each minute. Someone new asks under the name they give and someone signed in with the account
// they have, and the organiser lets them in. The code leaves the page's address once it is spent, and a device that
// waits on its request goes back to it.
async function join(code = "") {
  const typed = !code || SIX.test(code), title = typed ? say("加入一趟旅行", "Join a trip") : say("你收到了一个邀请", "You have an invite");
  const r = await fetch(ROOT + "me", {credentials: "same-origin"}).catch(err => err);
  // Whether someone is signed in cannot be told when no answer came, or the service failed, which the page says, with
  // a way to try again, rather than take them for someone new.
  if (r instanceof Error || r.status >= 500) {
    view.innerHTML = `<div class="start"><img class="mark" src="mark.svg" alt="" width="84" height="48"><h1>${title}</h1>
      <p class="quiet" id="unjoined"></p></div>`;
    const err = r instanceof Error ? r : Object.assign(new Error((await r.json().catch(() => ({}))).error || String(r.status)), {status: r.status});
    return unread(document.getElementById("unjoined"), say(`现在还加入不了：${cause(err)}。`, `You cannot join just now: ${cause(err)}`), () => join(code));
  }
  const who = r.ok ? await r.json() : null, known = Boolean(who && who.person && (who.scope || "all") === "all");
  if (who && who.request) { history.replaceState(null, "", "#/wait/" + who.request); return route(); }
  me = known ? who : null;
  document.getElementById("who").textContent = known ? who.name : "";
  view.innerHTML = `<div class="start"><img class="mark" src="mark.svg" alt="" width="84" height="48"><h1>${title}</h1>
      <p class="quiet">${known ? say(`用 ${esc(who.name)} 的账号请求加入，发起人同意以后你就进来了。`, `Ask to join as ${esc(who.name)}. You are in once the organiser approves.`)
        : say("写下你的名字请求加入，发起人同意以后你就进来了。一起旅行的人看到的是这个名字，这个浏览器会记住你。",
          "Write your name and ask to join. You are in once the organiser approves. The people on the trip see this name, and this browser will remember you.")}</p></div>
    <form class="box centred" id="join">${known ? "" : `<label>${say("你的名字", "Your name")}</label><input name="name" maxlength="60" required autocomplete="nickname">`}
      ${typed ? `<label>${say("加入码，发起人那里显示的六位数字，每分钟换一次", "Join code, the six digits the organiser shows, which change every minute")}</label>
        <input name="code" class="digits" inputmode="numeric" maxlength="7" required autocomplete="off" spellcheck="false" value="${esc(code)}">` : ""}
      <div class="row"><button>${say("请求加入", "Ask to join")}</button></div><p id="msg" class="quiet"></p></form><p class="quiet centred" id="privacy"></p>`;
  const settings = () => service().then(notice, err => unnoticed(err, settings));
  settings();
  document.getElementById("join").onsubmit = e => { e.preventDefault(); joinBy(e.target, document.getElementById("msg"), code); };
}

// A time of today by the clock, and of another day with its date.
const timed = iso => (new Date(iso).toDateString() === new Date().toDateString() ? clock(iso) : say(`${dateOf(iso)} ${clock(iso)}`, `${dateOf(iso)}, ${clock(iso)}`));
const DECIDED = say({waiting: "等发起人同意", approved: "你加入了", declined: "发起人没有同意", lapsed: "请求过期了", gone: "请求不在了"},
  {waiting: "Waiting for the organiser", approved: "You are in", declined: "Request declined", lapsed: "Request lapsed", gone: "Request gone"});
// The page of someone who asked to join a trip, which asks the service every few seconds how the request stands until
// the organiser answers or its time is up, and says so. Until then a device of someone new can do nothing else.
function pending(id) {
  const here = location.hash, round = paging, path = "requests/" + encodeURIComponent(id), current = () => round === paging && location.hash === here;
  // Asking again starts from the trips of someone signed in, and for someone new from the join page.
  const again = accounts() ? "#/" : "#/join";
  view.innerHTML = `<div class="start"><img class="mark" src="mark.svg" alt="" width="84" height="48"><h1 id="state">${DECIDED.waiting}</h1>
    <p class="quiet" id="told"></p><p id="then"></p></div>`;
  const $ = key => document.getElementById(key);
  // A request withdrawn, or cleared away once answered, signs out the device of someone new that waited on it.
  const drop = async button => {
    button.disabled = true;
    const r = await fetch(ROOT + path + "/remove", {method: "POST", credentials: "same-origin"}).catch(err => err);
    if (r instanceof Error || r.status >= 500) { button.disabled = false; return alert(say("没成，再试一次。", "That did not work. Try again.")); }
    location.hash = again;
  };
  const draw = r => {
    const role = () => ROLE[r.role] || r.role, by = () => (r.way === "code" ? clock(r.until) : timed(r.until));
    const who = r.owner || say("发起人", "the organiser");
    $("state").textContent = r.state === "waiting" && r.owner ? say(`等 ${r.owner} 同意`, `Waiting for ${r.owner}`) : DECIDED[r.state];
    $("told").innerHTML = (r.state === "waiting" ? `<span class="pie unknown" role="progressbar" aria-valuetext="${DECIDED.waiting}"></span>` : "") + esc({
      waiting: () => say(`你在 ${timed(r.asked)} 请求以${role()}的身份加入${r.owner ? `${r.owner}的旅行` : ""}。${who}回应了，这一页会告诉你。到 ${by()} 还没人回应，请求就作废了。`,
        `You asked at ${timed(r.asked)} to join ${r.owner ? `${r.owner}'s trip ` : ""}as a ${role().toLowerCase()}. This page tells you when ${who} answers. If nobody answers by ${by()}, the request lapses.`),
      approved: () => say(`你以${role()}的身份加入了这趟旅行。`, `The organiser let you in as a ${role().toLowerCase()}.`),
      declined: () => say(`${who}没有让你加入。想再试的话，请${who}再给你一个链接或加入码。`, `${r.owner || "The organiser"} did not let you in. To try again, ask them for a new link or join code.`),
      lapsed: () => say(`到 ${by()} 还没人回应，这次请求作废了。想再试的话，请发起人再给你一个加入码或链接。`,
        `Nobody answered by ${by()}, so the request lapsed. To try again, ask the organiser for a new join code or link.`),
      gone: () => say("这个请求撤回了，或者那趟旅行已经删掉了。", "This request was withdrawn, or the trip was deleted.")}[r.state]());
    $("then").innerHTML = r.state === "waiting" ? `<button class="light" id="drop">${say("撤回请求", "Withdraw the request")}</button>`
      : r.state === "approved" ? `<a class="button" href="#/trip/${encodeURIComponent(r.trip)}">${say("打开这趟旅行", "Open the trip")}</a>`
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
  offline.textContent = err.status ? say(`没读到进度：${why(err)}。还在接着试。`, `Could not read the progress: ${why(err)} Still trying.`)
    : say("网络断了，还在接着试。", "The connection dropped. Still trying.");
  offline.hidden = false;
};
const heard = () => { misses = 0; offline.hidden = true; };

const JOBS = say({prepare: "整理照片", make: "做书", day: "做这一天", post: "收投稿", reel: "做视频", covers: "做封面"},
  {prepare: "Sorting photos", make: "The book", day: "This day", post: "Posts", reel: "The movie", covers: "Covers"});
const STATES = say({queued: "排队中", running: "进行中", done: "完成", failed: "没成功"}, {queued: "queued", running: "in progress", done: "done", failed: "failed"});
// Why a job failed, as the service said, or by the code it exited with.
const ended = j => (j.error ? (EN ? plain(j.error) : j.error) : say("退出码 ", "exit code ") + j.exit);
// The steps a job's command says it is at, in words, as docs/serve.md lists them.
const STEPS = say({frames: "取视频里的画面", inventory: "清点照片", clock: "校对相机时间", scan: "读照片", likeness: "比对照片", insights: "看照片里有什么",
  selection: "分场景", stops: "找停留点", pages: "排页面", develop: "冲印照片", render: "排成 PDF", checks: "检查整本书", picks: "挑照片",
  posters: "画封面", carousel: "画组图", live: "做实况照片", looks: "画其他样式", video: "画视频"}, {
  frames: "Taking frames from the videos", inventory: "Listing the photos", clock: "Checking camera clocks", scan: "Reading the photos",
  likeness: "Comparing the photos", insights: "Seeing what each photo shows", selection: "Grouping the photos into scenes", stops: "Finding the stops",
  pages: "Laying out the pages", develop: "Developing the photos", render: "Setting the pages", checks: "Checking the book", picks: "Choosing the photos",
  posters: "Drawing the covers", carousel: "Drawing the carousel", live: "Making the Live Photos", looks: "Drawing the other looks", video: "Drawing the movie"});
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
async function watch(job, then) {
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
      if (j.state === "done" || j.state === "failed") {
        tell(j, j.state === "failed" ? " · " + ended(j) : "");
        if (then) then(j);
        return j;
      }
      tell(j, j.state === "running" && j.log ? " · " + j.log.trim().split("\n").pop().slice(0, 60) : "");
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
  // The picture that stands for each trip, none while it has none, or why the trip could not be read for it.
  const faces = await Promise.all(list.map(async t => {
    if (!t.prepared) return "";
    const found = await api("trips/" + encodeURIComponent(t.trip)).catch(err => err);
    if (found instanceof Error) return found;
    const date = !found.withheld && Object.keys(found.days).at(-1);
    return date ? face(t.trip, date, found.days[date]) : "";
  }));
  const unknown = faces.filter(f => f instanceof Error);
  if (unknown.some(err => err.message === SIGNED_OUT)) return;
  // With accounts the service names each trip, and a person starts as many as the invite they came in by allows.
  const starts = !accounts() || list.filter(t => t.role === "owner").length < me.trips;
  view.innerHTML = `<h1>${say("旅行", "Trips")}</h1><p class="quiet">${say("每一天自动做好封面、组图和视频，挑一组发出去。", "Each day comes with its covers, carousel and movie made. Choose one and post it.")}</p>
    <p class="quiet" id="unknown" hidden></p>
    <div class="cards spaced">${list.map((t, i) => `<a class="card" href="#/trip/${esc(t.trip)}">
      ${faces[i] instanceof Error ? `<div class="picture empty">${say("没读到", "Could not be read")}</div>`
        : faces[i] ? `<img class="picture" loading="lazy" src="${esc(faces[i])}" alt="">` : `<div class="picture empty">${t.prepared ? say("还没做哪一天", "No day made yet") : say("还没整理", "Not sorted yet")}</div>`}
      <b>${esc(t.title)}</b><span>${esc(t.city)} · ${say(`${t.photos} 张照片`, many(t.photos, "photo"))}${t.role === "viewer" ? say(" · 只能看", " · View\u00a0only") : ""}</span></a>`).join("")
      || `<div class="none"><img src="mark.svg" alt="" width="66" height="38"><p class="quiet">${starts ? say("还没有旅行。", "No trips yet.")
        : say("朋友邀请你去的旅行会出现在这里。", "Trips your friends invite you to appear here.")}</p></div>`}</div>
    ${starts ? `<details class="fold"><summary>${say("新旅行", "New trip")}</summary><form class="box" id="new">
      ${accounts() ? "" : `<label>${say("短名（小写字母、数字和横线，用在网址里）", "Short name (small letters, digits and dashes, used in the address)")}</label><input name="trip" placeholder="lisbon-2026" required pattern="[a-z0-9-]{1,40}">`}
      <label>${say("标题", "Title")}</label><input name="title" required><label>${say("城市", "City")}</label><input name="city" required>
      <label>${say("时区", "Time zone")}</label><input name="zone" value="${esc(Intl.DateTimeFormat().resolvedOptions().timeZone)}">
      <label>${say("旅伴（可不填，例如 a=小李, b=小王）", "Travellers (optional, such as a=Sam, b=Alex)")}</label><input name="members">
      <div class="row"><button>${say("建好", "Create")}</button></div><p id="msg" class="quiet"></p></form></details>`
      : me.trips ? `<p class="quiet">${say(`你能建的 ${me.trips} 趟旅行都建好了。`, me.trips === 1 ? "You have started the one trip you can." : `You have started all ${me.trips} trips you can.`)}</p>` : ""}
    ${accounts() ? `<details class="fold"><summary>${say("加入一趟旅行", "Join a trip")}</summary><form class="box" id="joining">
      <label>${say("加入码，发起人那里显示的六位数字，每分钟换一次", "Join code, the six digits the organiser shows, which change every minute")}</label>
      <input name="code" class="digits" inputmode="numeric" maxlength="7" required autocomplete="off" spellcheck="false">
      <div class="row"><button>${say("请求加入", "Ask to join")}</button></div><p id="joinmsg" class="quiet"></p></form></details>` : ""}`;
  if (accounts()) document.getElementById("joining").onsubmit = e => { e.preventDefault(); joinBy(e.target, document.getElementById("joinmsg")); };
  if (unknown.length) {
    unread(document.getElementById("unknown"), say(`有 ${unknown.length} 趟旅行没读到：${cause(unknown[0])}。`,
      `${unknown.length === 1 ? "A trip" : `${unknown.length} trips`} could not be read: ${cause(unknown[0])}`), () => route());
  }
  if (!starts) return;
  document.getElementById("new").onsubmit = async e => {
    e.preventDefault();
    const f = new FormData(e.target), members = {};
    for (const pair of String(f.get("members") || "").split(/[,，]/)) {
      const [k, v] = pair.split("=").map(s => (s || "").trim());
      if (k && v) members[k] = v;
    }
    try {
      const t = await post("trips", {trip: f.get("trip"), title: f.get("title"), city: f.get("city"), zone: f.get("zone") || null, members,
        lang: EN ? "en" : "zh"});
      location.hash = "#/trip/" + t.trip;
    } catch (err) { document.getElementById("msg").textContent = why(err); }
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
    return failure(msg, say(`没读到这趟旅行已有的原片，一张也没传：${cause(listed)}。`, `The trip's originals could not be read, so nothing was sent: ${cause(listed)}`),
      listed, () => upload(trip, files, deviceName, visible, done));
  }
  const have = new Set(listed.map(f => f.device + "/" + f.name + "/" + f.size));
  const todo = [...files].filter(f => !have.has(roll + "/" + f.name + "/" + f.size));
  const total = todo.reduce((a, f) => a + f.size, 0) || 1, sent = new Map();
  let next = 0, finished = 0, failed = 0, full = "";
  const show = () => {
    const bytes = [...sent.values()].reduce((a, b) => a + b, 0);
    bar.style.width = (100 * bytes / total).toFixed(1) + "%";
    msg.textContent = say(`已传 ${finished} / ${todo.length}${failed ? `，${failed} 张没传上` : ""}${files.length - todo.length ? `，${files.length - todo.length} 张已经在了` : ""}${full ? `。${full}` : ""}`,
      `Sent ${finished} of ${todo.length}${failed ? `, ${failed} not sent` : ""}${files.length - todo.length ? `, ${files.length - todo.length} already there` : ""}${full ? `. ${full}` : ""}`);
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
        if (err.status === 507 || err.status === 403) { full = EN ? plain(err.message) : translate(FULL, err.message); next = todo.length; }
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
const doing = (t, date) => ({running: say("正在做", "Making…"), queued: say("排队中", "Queued")})[stage(t, date)] || "";
// Whether the prepare under way makes the days that wait once it is done.
const waits = t => Boolean(t.preparing && t.prepare_makes_days);
// The parts a day leaves for later, named in a line, in Chinese with 和 before the last and in English with "and".
const PART = say({live: "实况照片", looks: "其他样式", video: "视频"}, {live: "the Live Photos", looks: "the other looks", video: "the movie"});
const parted = parts => {
  const names = parts.map(p => PART[p]), joined = names.length > 1 ? names.slice(0, -1).join(say("、", ", ")) + say("和", " and ") + names.at(-1) : names[0] || "";
  return EN ? joined.charAt(0).toUpperCase() + joined.slice(1) : joined;
};

// The days of a trip, each by the picture that stands for it, with what the service is doing to it.
function cards(name, t) {
  const days = t.dates.map(d => {
    const made = t.days[d], src = made && !t.withheld ? face(name, d, made) : "", now = doing(t, d);
    const tag = now || (made && stale(made, t) ? (waits(t) ? say("整理好就重做", "Made again once sorted") : say("要重做", "Out of date"))
      : made && made.waits ? say("图片等原片", "Pictures wait for originals") : "");
    return `<a class="card" href="#/day/${esc(name)}/${d}">${src ? `<img class="picture" loading="lazy" src="${esc(src)}" alt="">`
        : `<div class="picture empty">${now || (made && t.withheld ? say("重新整理以后再看", "Back once sorted again") : waits(t) ? say("整理好就做", "Made once sorted")
          : t.role === "viewer" ? say("还没做", "Not made yet") : say("点开做这一天", "Open to make this day"))}</div>`}
      <b>${say(`<span class="date">${dotted(d)}</span> ${weekday(d)}`, `<span class="date">${dated(d)}</span>`)}</b><span>${made
        ? `${esc(made.title || say(`${made.picks} 张精选`, many(made.picks, "pick")))}${tag ? ` · <i class="tag">${tag}</i>` : ""}` : now || waits(t) ? "" : say("还没做", "Not made yet")}</span></a>`;
  }).join("");
  return days ? `<div class="cards">${days}</div>`
    : `<p class="quiet">${t.preparing ? say("正在整理照片，整理好以后这里按天排出来。", "Sorting the photos. Once they are sorted, the days appear here.")
      : t.photos ? say("整理照片以后，这里按天排出来。", "Once the photos are sorted, the days appear here.") : say("先添加照片。", "Add photos first.")}</p>`;
}

// What the service is doing to a trip, in one line.
function progress(t) {
  const making = Object.keys(t.making || {}).length;
  if (t.preparing) return t.preparing === "queued" ? say("整理照片排队中。", "Sorting the photos is queued.")
    : say(`正在整理照片${t.prepare_makes_days ? "，整理好以后每一天会自己做出来" : ""}。`, `Sorting the photos${t.prepare_makes_days ? ". Each day is made by itself once they are sorted" : ""}.`);
  return making ? say(`正在做这趟旅行的 ${making} 天，做好一天就出来一天。`, `Making ${many(making, "day")} of this trip. Each appears as soon as it is made.`) : "";
}
function busy(box, t) {
  const text = progress(t), p = t.progress && t.progress.kind === (t.preparing ? "prepare" : "day") ? t.progress : null;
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
  if (!t.preparing && !Object.keys(t.making || {}).length && !(date && (t.later || {})[date])) return;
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
  ? say("撤回了原片，正在不带它重新整理。整理好以前，做好的几天和整本书先不打开。",
    "An original was withdrawn, and the photos are being sorted again without it. Until then, the days made and the book stay closed.")
  : say("撤回了原片，要再整理一次。整理好以前，做好的几天和整本书先不打开。",
    "An original was withdrawn, so the photos need sorting again. Until then, the days made and the book stay closed.");
// The language of the words a trip's pictures and book print beside its own: Chinese for a trip made before trips had one.
const lang = t => t.lang || "zh";
const LANG = say({zh: "中文", en: "英文"}, {zh: "Chinese", en: "English"});
const BOOK = say({"album.pdf": "画册 PDF", "spreads.pdf": "跨页 PDF", "review.html": "选片和改动", "adjustments.html": "调色前后"},
  {"album.pdf": "Album PDF", "spreads.pdf": "Spreads PDF", "review.html": "Picks and changes", "adjustments.html": "Colour before and after"});
const books = (name, t) => t.withheld ? "" : t.book.map(f => `<a href="${ROOT}trips/${esc(name)}/book/${f}" target="_blank">${BOOK[f]}</a>`).join(" · ");
// A QR code of a text drawn as SVG, each row's runs of dark modules as rectangles of one path on its quiet zone, which
// the pages' styles colour.
const drawn = text => {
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
  return `<svg class="qr" viewBox="-4 -4 ${n + 8} ${n + 8}" role="img" aria-label="${say("邀请链接的二维码", "QR code of the invite link")}"><rect x="-4" y="-4" width="${n + 8}" height="${n + 8}" rx="2"/><path d="${d}"/></svg>`;
};
// The service gives a link at the address its settings name, which friends outside its private network reach.
const linked = i => i.link || location.origin + location.pathname + "#/join/" + i.code;
// A trip's invite links, the latest first, each with its QR code, then the invites made before links asked, which let
// people in at once, with the uses they have left.
const invitesList = list => {
  const links = list.filter(i => i.asks).sort((a, b) => b.until.localeCompare(a.until)), before = list.filter(i => !i.asks);
  return (links.length ? `<h3>${say("邀请链接", "Invite links")}</h3>${links.map(i => `<div class="invite">${drawn(linked(i))}<div class="about">
      <p>${ROLE[i.role] || esc(i.role)} · ${say(`${dateOf(i.until)}以前有效`, `valid until ${dateOf(i.until)}`)}</p>
      <div class="row"><input class="link" readonly value="${esc(linked(i))}"><button type="button" class="small" data-copy>${say("复制", "Copy")}</button>
        ${navigator.share ? `<button type="button" class="small light" data-share="${esc(i.role)}">${say("发给朋友", "Share")}</button>` : ""}
        <button type="button" class="small light" data-uninvite="${esc(i.id)}">${say("收回", "Withdraw")}</button></div></div></div>`).join("")}` : "")
    + (before.length ? `<h3>${say("以前的邀请", "Earlier invites")}</h3><table>${before.map(i => `<tr><td>${ROLE[i.role] || esc(i.role)}</td>
      <td>${say(`还能用 ${i.left} 次，${dateOf(i.until)}以前有效`, `${many(i.left, "use")} left, valid until ${dateOf(i.until)}`)}</td>
      <td><button class="small light" data-uninvite="${esc(i.id)}">${say("收回", "Cancel")}</button></td></tr>`).join("")}</table>` : "");
};
const WAY = say({link: "用链接", code: "用加入码"}, {link: "by link", code: "by code"});
// The requests to join a trip that wait for its organiser, the oldest first.
const askingTable = list => list.length ? `<h3>${say("等你同意", "Waiting for you")}</h3><table class="asks">${list.map(r => `<tr>
  <td><b>${esc(r.name)}</b><br><small>${[KIND[r.kind] || esc(r.kind), timed(r.asked), WAY[r.way] || esc(r.way), ROLE[r.role] || esc(r.role)].join(" · ")}</small></td>
  <td class="answers"><button class="small" data-answer="approve" data-id="${esc(r.id)}">${say("同意", "Approve")}</button><button class="small light" data-answer="decline" data-id="${esc(r.id)}">${say("不同意", "Decline")}</button></td></tr>`).join("")}</table>` : "";

// What a field holds, copied by the clipboard where the page may use it, else as the browser copies what is selected.
async function copy(field, button) {
  const was = button.textContent;
  try {
    if (navigator.clipboard && isSecureContext) await navigator.clipboard.writeText(field.value);
    else { field.select(); if (!document.execCommand("copy")) throw new Error("no copy"); }
    button.textContent = say("已复制", "Copied");
  } catch { field.select(); button.textContent = say("已选好，按复制键", "Selected: now copy it"); }
  setTimeout(() => { button.textContent = was; }, 1800);
}

async function trip(name) {
  const t = await api("trips/" + name);
  // Every device of a household owns every trip. With accounts a viewer looks, and only the owner makes the book,
  // invites, takes people out and removes the trip.
  const role = t.role || "owner", adds = role !== "viewer", owns = role === "owner";
  let [people, invites, asked] = accounts() ? await Promise.all([api(`trips/${name}/people`), ...(owns ? [api(`trips/${name}/invites`), api(`trips/${name}/requests`)] : [])])
    : [[]];
  invites ||= [];
  asked ||= [];
  const names = Object.fromEntries(people.map(p => [p.person, p.name])), others = people.some(p => !p.you);
  const folk = () => people.map(p => `<tr><td>${esc(p.name)}${p.you ? say("（你）", " (you)") : ""}</td><td>${ROLE[p.role] || esc(p.role)}</td><td>${p.role !== "owner" && (owns || p.you)
    ? `<button class="small light" data-out="${esc(p.person)}">${p.you ? say("离开这趟旅行", "Leave this trip") : say("移出", "Remove")}</button>` : ""}</td></tr>`).join("");
  const folks = () => say(`${people.length} 位`, many(people.length, "person", "people")) + (asked.length ? say(` · ${asked.length} 个请求`, ` · ${asked.length} waiting`) : "");
  // Whether the trip's faces are told apart, which waits until everyone in it agreed, and the caller's own answer.
  let faces = accounts() ? await api(`trips/${name}/faces`).catch(() => null) : null;
  const facing = () => {
    if (!faces || faces.never) return "";
    const mine = faces.people.find(p => p.you)?.agreed, left = faces.people.filter(p => !p.agreed).map(p => p.name || "?");
    return `<h3>${say("分辨人脸", "Telling faces apart")}</h3><p class="quiet">${say("分辨人脸时，这趟旅行会认出反复出现的脸，让每一天多留同行人的照片。要旅行里每个人都同意，有人收回同意或者有还没同意的人加入，就马上停下，并删掉分辨出来的结果。",
        "When faces are told apart, this trip notices the faces that come back, so its days keep more photos of the people in it. It needs everyone in the trip to agree, and stops at once, deleting what it found, when anyone takes it back or someone joins who has not agreed.")}</p>
      <p class="quiet">${faces.on ? say("现在在分辨：每个人都同意了。", "Faces are told apart now: everyone agreed.")
        : say(`现在不分辨。还要${left.join("、")}同意。`, `Faces are not told apart now. Still to agree: ${left.join(", ")}.`)}</p>
      <div class="row"><button class="small light" data-faces="${mine ? "no" : "yes"}">${mine ? say("收回我的同意", "Take back my agreement") : say("我同意", "I agree")}</button></div>`;
  };
  // A roll of originals, which with accounts the service names by the id of the person whose device sent it. A name
  // in Chinese takes no space before 的, as before 定的.
  const roll = d => {
    if (!accounts() || d[8] !== ".") return d;
    const who = names[d.slice(0, 8)];
    return who ? say(`${who}${/[\u3400-\u9fff]$/.test(who) ? "" : " "}的 ${d.slice(9)}`, `${who}'s ${d.slice(9)}`)
      : say(`离开了的人的 ${d.slice(9)}`, `${d.slice(9)} of someone who left`);
  };
  const counts = now => `${esc(now.city)} · ${say(`${now.photos} 张照片`, many(now.photos, "photo"))}${Object.keys(now.devices).length
    ? say("（", " (") + Object.entries(now.devices).map(([d, n]) => esc(roll(d)) + " " + n).join(say("，", ", ")) + say("）", ")") : ""}`;
  const deviceName = localStorage.getItem("device:" + name) || "";
  view.innerHTML = `<nav class="crumbs"><a href="#/">${say("‹ 旅行", "‹ Trips")}</a></nav><h1>${esc(t.title)}</h1>
    <p class="quiet" id="counts">${counts(t)}</p>
    <div class="notice" id="held"${held(t) ? "" : " hidden"}>${held(t)}</div>
    ${adds ? `<div class="row"><label class="button" for="files">${say("添加照片", "Add photos")}</label><input id="files" type="file" multiple accept="image/*,video/*,.heic,.heif,.mov,.aae" hidden>
      <button id="prepare" class="light">${t.prepared ? say("重新整理", "Sort again") : say("整理照片", "Sort photos")}</button>
      ${accounts() ? `<label class="seen">${say("谁能看到", "Seen by")}<select id="audience"><option value="trip">${say("这趟旅行的每个人", "Everyone in the trip")}</option>
        <option value="author"${others ? "" : " selected"}>${say("只有我", "Only me")}</option></select></label>` : ""}</div>
    <p class="quiet" id="onlyme" hidden></p>
    <p class="quiet" id="unsorted" hidden></p>
    <div id="upbox" hidden><div class="bar"><i id="up"></i></div><p id="upmsg" class="quiet"></p></div>` : ""}
    <div class="quiet progress" id="progress" hidden></div>
    <h2>${say("每一天", "Days")}</h2><div id="days">${cards(name, t)}</div>
    ${accounts() ? `<details class="fold" id="people"><summary>${owns ? say("一起的人和邀请", "People and invites") : say("一起的人", "People")}<small id="folks">${folks()}</small></summary>
      ${owns ? `<div id="asking">${askingTable(asked)}</div>` : ""}
      <table id="folk">${folk()}</table>
      <div id="faces">${facing()}</div>
      ${owns ? `<h3>${say("邀请朋友", "Invite friends")}</h3><p class="quiet">${say("打开链接、扫了二维码或者填了加入码的人会出现在上面，你同意以后才能进来。链接在旁边写的日期以前有效，加入码每分钟换一次。",
          "Whoever opens a link, scans its QR code or enters the join code appears above, and comes in once you approve them. A link works until the date beside it, and the join code changes every minute.")}</p>
        <form class="box" id="invite"><label>${say("请朋友来做", "Invite them as")}</label><select name="role">
          <option value="contributor">${say("参与者，能加照片、整理照片、改每一天的字", "Contributor: adds photos and words")}</option><option value="viewer">${say("观看者，能看每一天，下载组图和视频", "Viewer: sees and downloads")}</option></select>
        <div class="row"><button>${say("生成邀请链接", "Make an invite link")}</button><button type="button" class="light" id="show">${say("显示加入码", "Show a join code")}</button></div>
        <p class="quiet" id="invited" hidden></p><div id="shown" hidden></div></form>
        <div id="invites">${invitesList(invites)}</div>` : ""}</details>` : ""}
    ${adds ? `<details class="fold" id="originals"><summary>${say("原片", "Originals")}<small>${accounts() ? owns ? say("撤回其中任何一张，改你发的谁能看到", "Withdraw any, choose who sees yours")
      : say("撤回你发的，改谁能看到", "Withdraw yours, choose who sees them") : say("撤回其中任何一张", "Withdraw any of them")}</small></summary><div id="sent"></div></details>` : ""}
    ${adds || t.book.length ? `<details class="fold"><summary>${adds ? say("设置和整本书", "Settings and the book") : say("整本书", "The book")}</summary>
      ${adds ? `<label>${say("这台设备的名字（相机、手机甲……，同一台设备一直用同一个名字）", "This device's name (camera, phone-a…, the same name for the same device every time)")}</label><input id="device" value="${esc(deviceName)}" placeholder="camera">` : ""}
      ${adds ? `<label>${say("封面、组图和整本书上印的字", "The words printed on the covers, the carousel and the book")}</label>${owns
        ? `<select id="printed"><option value="zh"${lang(t) === "zh" ? " selected" : ""}>中文</option><option value="en"${lang(t) === "en" ? " selected" : ""}>English</option></select>
          <p class="quiet" id="printedmsg"></p>` : `<p class="quiet">${LANG[lang(t)]}</p>`}` : ""}
      <div class="row">${owns ? `<button id="make" class="light"${t.prepared && !t.withheld ? "" : " disabled"}>${say("做整本书", "Make the book")}</button>` : ""}<span id="book">${books(name, t)}</span></div>
      ${owns ? `<p class="quiet" id="unbooked" hidden></p>` : ""}
      ${adds && t.jobs.length ? `<table><tr><th>${say("最近的任务", "Recent jobs")}</th><th>${say("结果", "Result")}</th><th>${say("用时", "Time")}</th></tr>${t.jobs.map(j => `<tr><td>${esc(j.kind)} ${esc(j.options && j.options.date || "")}</td><td>${esc(j.state)}${j.exit ? " · " + j.exit : ""}</td><td>${j.seconds ? j.seconds + say(" 秒", " s") : ""}</td></tr>`).join("")}</table>` : ""}
      ${owns ? `<div class="row"><button id="drop" class="light danger">${say("删除这趟旅行", "Delete this trip")}</button></div>` : ""}
    </details>` : ""}`;
  const $ = id => document.getElementById(id);
  busy($("progress"), t);
  let kept = () => {};
  const update = now => {
    $("counts").innerHTML = counts(now);
    $("held").hidden = !held(now);
    $("held").textContent = held(now);
    busy($("progress"), now);
    $("days").innerHTML = cards(name, now);
    if ($("book")) $("book").innerHTML = books(name, now);
    if ($("make")) $("make").disabled = !now.prepared || Boolean(now.withheld);
    kept(now);
    track(now, update);
  };
  if (adds) {
    const deviceInput = $("device");
    deviceInput.onchange = () => localStorage.setItem("device:" + name, deviceInput.value.trim());
    $("files").onchange = e => {
      let d = deviceInput.value.trim();
      if (!d) {
        d = (prompt(say("这些照片来自哪台设备？例如 camera、phone-a。以后这台设备一直用这个名字。",
          "Which device are these photos from? For example camera or phone-a. Use this name for this device from now on."), matchMedia("(pointer: coarse)").matches ? "phone" : "camera") || "").trim();
        if (!d) return;
        deviceInput.value = d; localStorage.setItem("device:" + name, d);
      }
      // With accounts the service puts the person's id before the name, and the two keep within forty letters.
      const most = accounts() ? 31 : 40;
      if (!new RegExp(`^[A-Za-z0-9][A-Za-z0-9._-]{0,${most - 1}}$`).test(d)) {
        alert(say(`设备名只用字母、数字、点、横线和下划线，最多 ${most} 个`, `A device's name has only letters, digits, dots, dashes and underscores, at most ${most}.`));
        return;
      }
      $("upbox").hidden = false;
      // The photographs chosen are held apart from the field, which may then take the same ones again.
      const chosen = [...e.target.files], seen = $("audience") ? $("audience").value : "trip";
      e.target.value = "";
      // Photographs sent are sorted at once, and the service then makes each day that waits. Once some could not be
      // sent, or the sorting could not be asked for, the line under the bar stays, and the trip is followed in place.
      upload(name, chosen, d, seen, async (sent, missed) => {
        const asked = sent ? await post(`trips/${name}/prepare`).catch(err => err) : null;
        if (asked instanceof Error && asked.message === SIGNED_OUT) return;
        if (!missed && !(asked instanceof Error)) return route();
        if (asked instanceof Error) unsorted(asked);
        track({...t, preparing: "queued"}, update);
      });
    };
    // Sorting the photographs again, followed until it ends, or why it could not be asked for, said under the buttons.
    const sorting = $("unsorted");
    const unsorted = err => {
      if (sorting.isConnected) failure(sorting, say(`没能整理照片：${cause(err)}。`, `Could not sort the photos: ${cause(err)}`), err, sort);
    };
    const sort = async () => {
      const job = await post(`trips/${name}/prepare`).catch(err => err);
      if (!(job instanceof Error)) { sorting.hidden = true; return watch(job, () => route()).catch(() => {}); }
      if (job.message !== SIGNED_OUT) unsorted(job);
    };
    $("prepare").onclick = sort;
    // The originals the caller may withdraw, each photograph once with its files, read when the fold opens.
    const sent = $("sent"), originals = $("originals");
    const list = async () => {
      const open = new Set([...sent.querySelectorAll("details[open]")].map(d => d.dataset.roll));
      const files = (await api(`trips/${name}/files`)).filter(f => owns || f.person === me.person), rolls = {};
      for (const f of files) ((rolls[f.device] ||= {})[family(f.name)] ||= []).push(f);
      sent.innerHTML = Object.entries(rolls).map(([d, photos]) => `<details class="fold near" data-roll="${esc(d)}"${open.has(d) ? " open" : ""}>
        <summary>${esc(roll(d))}<small>${say(`${Object.keys(photos).length} 张`, many(Object.keys(photos).length, "photo"))}</small></summary><table>${Object.values(photos).map(fs => {
          const only = fs.some(f => f.visible === "author"), mine = accounts() && fs[0].person === me.person, named = esc(fs.map(f => f.name).join(say("、", ", ")));
          return `<tr><td>${fs.map(f => esc(f.name)).join("<br>")}${only ? `<br><small class="quiet">${say("只有我", "Only me")}</small>` : ""}</td><td class="size">${sized(fs.reduce((a, f) => a + f.size, 0))}</td>
          <td><div class="acts">${mine ? `<button class="small light" data-seen="${only ? "trip" : "author"}" data-of="${esc(fs[0].sha256)}" data-names="${named}">${only
            ? say("给大家看", "Show everyone") : say("只给我看", "Only me")}</button>` : ""}<button class="small light" data-sha="${esc(fs[0].sha256)}" data-names="${named}">${say("撤回", "Withdraw")}</button></div></td></tr>`;
        }).join("")}</table></details>`).join("")
        || `<p class="quiet">${owns ? say("这趟旅行还没有原片。", "This trip has no originals yet.") : say("你还没有发原片到这趟旅行。", "You have not sent this trip any originals yet.")}</p>`;
    };
    const read = () => list().catch(err => {
      if (err.message !== SIGNED_OUT) failure(sent, say(`没读到原片：${cause(err)}。`, `Could not read the originals: ${cause(err)}`), err, read);
    });
    originals.ontoggle = () => { if (originals.open) read(); };
    // Who sees photographs the caller sent: everyone in the trip, or the caller alone, whose photographs the days of
    // a trip with anyone else in it are made without.
    const show = async (shas, visible) => {
      for (let i = 0; i < shas.length; i += 10000) await post(`trips/${name}/files/visible`, {shas: shas.slice(i, i + 10000), visible});
      if (originals.open) await list();
      update(await api("trips/" + name));
    };
    kept = now => {
      const box = $("onlyme"), n = now.only_me || 0;
      box.hidden = !n;
      if (!n) return;
      box.innerHTML = `<span>${others ? say(`你有 ${n} 张照片只有你看得到，这趟旅行做出来的每一天不带它们。`, `You keep ${many(n, "photo")} for yourself alone, and the days of this trip are made without them.`)
        : say(`你有 ${n} 张照片只有你看得到。有人进来以后，这趟旅行做出来的每一天就不带它们了。`, `You keep ${many(n, "photo")} for yourself alone. Once anyone else comes into the trip, its days are made without them.`)}</span>
        <button class="small light" id="everyone">${say("给这趟旅行的每个人看", "Show them to everyone in the trip")}</button>`;
      $("everyone").onclick = async e => {
        e.target.disabled = true;
        try {
          const own = (await api(`trips/${name}/files`)).filter(f => f.person === me.person && f.visible === "author");
          await show([...new Set(own.map(f => f.sha256))], "trip");
        } catch (err) { e.target.disabled = false; if (err.message !== SIGNED_OUT) alert(say("没改成：", "Not changed: ") + why(err)); }
      };
    };
    kept(t);
    sent.onclick = async e => {
      const seen = e.target.closest("[data-seen]");
      if (seen) {
        if (seen.dataset.seen === "author" && others && !confirm(say(`只给你自己看 ${seen.dataset.names}？用到它的几天和整本书会不带它重新做。`,
          `Keep ${seen.dataset.names} for yourself alone? The days and the book that use it are made again without it.`))) return;
        seen.disabled = true;
        try { await show([seen.dataset.of], seen.dataset.seen); }
        catch (err) { seen.disabled = false; if (err.message !== SIGNED_OUT) alert(say("没改成：", "Not changed: ") + why(err)); }
        return;
      }
      const button = e.target.closest("[data-sha]");
      if (!button || !confirm(say(`撤回 ${button.dataset.names}？撤回以后就删掉了，用到它的几天和整本书会不带它重新做。`,
        `Withdraw ${button.dataset.names}? It is deleted, and the days and the book that use it are made again without it.`))) return;
      button.disabled = true;
      try {
        await post(`trips/${name}/files/${button.dataset.sha}/remove`);
        await list();
        update(await api("trips/" + name));
      } catch (err) { button.disabled = false; alert(say("没撤回：", "Not withdrawn: ") + why(err)); }
    };
  }
  if (owns) {
    // The book made, followed until it ends, or why it could not be asked for, said under its button.
    const booking = $("unbooked");
    const book = async () => {
      const job = await post(`trips/${name}/make`).catch(err => err);
      if (!(job instanceof Error)) { booking.hidden = true; return watch(job, () => route()).catch(() => {}); }
      if (job.message !== SIGNED_OUT && booking.isConnected) {
        failure(booking, say(`没能做书：${cause(job)}。`, `Could not make the book: ${cause(job)}`), job, book);
      }
    };
    $("make").onclick = book;
    let printed = lang(t);
    $("printed").onchange = async e => {
      const chosen = e.target.value;
      e.target.disabled = true;
      try {
        await post(`trips/${name}/lang`, {lang: chosen});
        printed = chosen;
        $("printedmsg").textContent = say("改好了。以后做的每一天和整本书都用它，已经做好的几天重做以后才换。",
          "Changed. Each day and the book made from now on use it, and a day made already changes once it is made again.");
        update(await api("trips/" + name));
      } catch (err) { e.target.value = printed; $("printedmsg").textContent = say("没改成：", "Not changed: ") + why(err); }
      e.target.disabled = false;
    };
    $("drop").onclick = async () => {
      const typed = prompt(say(`删除以后，这趟旅行的原片、做好的每一天和整本书都没有了，找不回来。确定要删，就输入它的标题“${t.title}”。`,
        `Deleting this trip deletes its originals, every day made and the book, for good. To delete it, type its title, “${t.title}”.`));
      if (typed === null) return;
      if (typed.trim() !== t.title.trim()) return alert(say("标题对不上，没有删。", "The title does not match, so nothing was deleted."));
      try { await post(`trips/${name}/remove`); location.hash = "#/"; }
      catch (err) {
        alert(err.status === 409 ? say("这趟旅行还有任务在排队或进行中，做完以后再删。", "Something is queued or being made for this trip. Delete it once that is done.")
          : say("没删掉：", "Not deleted: ") + why(err));
      }
    };
  }
  if (accounts()) {
    const fold = $("people"), round = paging, current = () => round === paging && fold.isConnected;
    // The requests that wait, read again every few seconds while the fold is open, as people ask.
    let polling, drawnAsks = askingTable(asked);
    const asks = async () => {
      const now = await api(`trips/${name}/requests`);
      if (!current()) return;
      asked = now;
      if (askingTable(asked) !== drawnAsks) $("asking").innerHTML = drawnAsks = askingTable(asked);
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
          $("invited").textContent = say(`加入码停了：${cause(made)}。`, `The join code stopped: ${cause(made)}`);
          return;
        }
        ends = performance.now() + 3000;
        $("codeabout").textContent = say(`没读到下一个码：${cause(made)}。还在接着试。`, `Could not read the next code: ${cause(made)} Still trying.`);
        return;
      }
      step = made.step;
      ends = performance.now() + made.left * 1000;
      $("digits").textContent = `${made.code.slice(0, 3)} ${made.code.slice(3)}`;
      $("codestep").hidden = false;
      $("codeabout").textContent = made.paused ? say("这个码被填错太多次了，十分钟之内谁填它都不算数。", "Too many wrong codes were entered for it, so for ten minutes it lets nobody ask.")
        : say(`填这个码的人请求以${ROLE[made.role]}的身份加入。这一页开着的时候它才有效。`, `Whoever enters it asks to join as a ${ROLE[made.role].toLowerCase()}. It works only while this page shows it.`);
      tick();
    };
    const tick = () => {
      if (!current() || !fold.open) return unshow();
      const left = Math.max(0, (ends - performance.now()) / 1000), whole = Math.ceil(left), pie = $("codepie");
      pie.style.setProperty("--share", Math.min(1, left / step).toFixed(4));
      pie.setAttribute("aria-valuemax", step);
      pie.setAttribute("aria-valuenow", whole);
      pie.setAttribute("aria-valuetext", say(`还有 ${whole} 秒`, `${many(whole, "second")} left`));
      $("codeleft").textContent = say(`${whole} 秒后换新码`, `New code in ${whole} s`);
      if (left <= 0 && !fetching) code();
    };
    fold.ontoggle = () => {
      if (!owns) return;
      if (fold.open) { asks().catch(() => {}); poll(); } else { clearTimeout(polling); unshow(); }
    };
    fold.onclick = async e => {
      const out = e.target.closest("[data-out]"), back = e.target.closest("[data-uninvite]"), answer = e.target.closest("[data-answer]");
      const copying = e.target.closest("[data-copy]"), sharing = e.target.closest("[data-share]"), facesAsked = e.target.closest("[data-faces]");
      if (copying) return copy(copying.closest(".invite").querySelector(".link"), copying);
      if (facesAsked) {
        facesAsked.disabled = true;
        try {
          faces = await post(`trips/${name}/faces`, {agree: facesAsked.dataset.faces === "yes"});
          $("faces").innerHTML = facing();
        } catch (err) { facesAsked.disabled = false; alert(say("没成：", "That did not work: ") + why(err)); }
        return;
      }
      if (sharing) {
        return navigator.share({title: say("梧桐记", "Sycamo"), url: sharing.closest(".invite").querySelector(".link").value,
          text: say(`${sharing.dataset.share === "viewer" ? "来看看" : "来一起记"}“${t.title}”`, `${sharing.dataset.share === "viewer" ? "Come and see" : "Come and add to"} “${t.title}”`)}).catch(() => {});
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
        } catch (err) { alert(say("没成：", "That did not work: ") + why(err)); }
        return asks().catch(() => {});
      }
      if (back) {
        back.disabled = true;
        try {
          await post(`trips/${name}/invites/${back.dataset.uninvite}/remove`);
          $("invites").innerHTML = invitesList(invites = await api(`trips/${name}/invites`));
        } catch (err) { back.disabled = false; alert(say("没收回：", "Not withdrawn: ") + why(err)); }
        return;
      }
      const p = out && people.find(x => x.person === out.dataset.out);
      if (!p || !confirm(p.you ? say("离开以后就看不到这趟旅行了。你发的原片还留在里面，想一起带走的话先在“原片”里撤回。",
        "Once you leave, you no longer see this trip. The originals you sent stay in it: to take them with you, withdraw them under Originals first.")
        : say(`把 ${p.name} 移出这趟旅行？${p.name} 发的原片还留着。`, `Remove ${p.name} from this trip? The originals ${p.name} sent stay.`))) return;
      try {
        await post(`trips/${name}/people/${encodeURIComponent(p.person)}/remove`);
        if (p.you) location.hash = "#/"; else route();
      } catch (err) { alert(say("没成：", "That did not work: ") + why(err)); }
    };
    if (owns) {
      $("invite").onsubmit = async e => {
        e.preventDefault();
        const said = $("invited");
        try {
          await post(`trips/${name}/invites`, {role: e.target.elements.role.value});
          said.hidden = true;
          $("invites").innerHTML = invitesList(invites = await api(`trips/${name}/invites`));
        } catch (err) { said.hidden = false; said.textContent = say("没生成：", "Not made: ") + why(err); }
      };
      $("show").onclick = () => {
        if (ticker) return;
        $("invited").hidden = true;
        shown.innerHTML = `<p class="code" id="digits">··· ···</p><p class="step" id="codestep" hidden><span class="pie" id="codepie" role="progressbar" aria-valuemin="0"></span><span id="codeleft"></span></p>
          <p class="quiet" id="codeabout"></p><div class="row"><button type="button" class="small light" id="unshow">${say("不再显示", "Stop showing")}</button></div>`;
        shown.hidden = false;
        ticker = setInterval(tick, 250);
        code();
      };
      shown.onclick = e => { if (e.target.closest("#unshow")) unshow(); };
      // The role chosen while the code shows is the one it asks for from then on.
      $("invite").elements.role.onchange = () => { if (ticker && !fetching) code(); };
    }
  }
  track(t, update);
}

// Whether a day of a trip was made before what it shows changed, and what changed.
function stale(made, t) {
  const since = [made.photos_since ? say(`又收到 ${made.photos_since} 张照片`, `${many(made.photos_since, "more photo")} arrived`)
    : made.scan_since ? say("照片重新整理过", "the photos were sorted again") : "", made.story_since ? say("改过故事", "it was edited") : "",
    made.lang && lang(t) !== made.lang ? say("改了印的字的语言", "the language of its words was changed") : ""].filter(Boolean);
  return since.length ? say(`做好以后${since.join("，")}。住处的保护和组图都可能变了，重做这一天再分享。`,
    `Since it was made, ${since.join(" and ")}. What it hides of where you stay and its carousel may have changed: make the day again before sharing it.`) : "";
}

// Making a day again changes it for everyone on the trip, which is said before the button that does it.
const AGAIN = say("重做改的是大家的这一天，不只是你的版本：做好以后，一起旅行的人看到的都是新做的这一天。",
  "Making the day again changes it for everyone on the trip, not only your version: once it is made, everyone sees the new one.");

function settingsFold(on, made) {
  return `<details class="fold"><summary>${say("设置", "Settings")}</summary>${Object.entries(SWITCHES).map(([k, [label, note]]) =>
      `<label class="switch"><input type="checkbox" data-rule="${k}"${on(k) ? " checked" : ""}> ${label} <small>${note}</small></label>`).join("")}
    ${made ? `<p class="quiet" id="againnote">${AGAIN}</p>` : ""}
    <div class="row"><button id="again" class="light">${made ? say("按这些设置为大家重做这一天", "Make the day again for everyone with these settings")
      : say("按这些设置做这一天", "Make the day with these settings")}</button></div></details>`;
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
      <div class="start"><p class="eyebrow">${dated(date)}</p><h1>${say("这一天要重新做", "This day needs making again")}</h1>
      <p class="quiet">${say(`这趟旅行撤回了原片，${t.preparing ? "正在不带它重新整理，整理好以后再看这一天。" : "要先再整理一次，整理好以后再做这一天。"}`,
        `Originals were withdrawn from this trip. ${t.preparing ? "Its photos are being sorted again without them: look at this day once that is done."
          : "Sort its photos again first, then make this day again."}`)}</p></div>`;
    const wait = later => (later.withheld ? track(later, wait) : route());
    track(t, wait);
    return;
  }
  if (!made) {
    const now = stage(t, date) || (waits(t) ? "waits" : "");
    const heads = say({running: "这一天正在做", queued: "这一天排队中", waits: "正在整理照片"}, {running: "Making this day…", queued: "This day is queued", waits: "Sorting the photos"});
    const says = say({running: "正在选出这一天最好的照片，先做封面和一组图，做好就在这里打开，实况照片、样式和视频随后就来。",
      queued: "排在前面的做完就做这一天，做好以后这里会自己打开。", waits: "整理好以后就做这一天，做好以后这里会自己打开。"},
    {running: "Choosing the day's best photos and making its covers and carousel first, which open here once made. Its Live Photos, looks and movie follow.",
      queued: "This day is made once the ones before it are done. It opens here by itself once it is made.",
      waits: "This day is made once the photos are sorted. It opens here by itself once it is made."});
    view.innerHTML = `<nav class="crumbs"><a href="#/trip/${esc(name)}">‹ ${esc(t.title)}</a></nav>
      <div class="start"><p class="eyebrow">${dated(date)}</p>
      <h1>${heads[now] || say("这一天还没做", "This day is not made yet")}</h1>
      <p class="quiet">${now ? says[now]
        : can ? say("选出这一天最好的照片，做成十几种封面、一组图和一段视频，每种样式各一套，挑一组发。",
          "Sycamo picks the day's best photos and makes a dozen or more covers, a carousel and a movie, one set in each look. Choose one and post it.")
          : say("参与这趟旅行的人做好这一天以后，就能在这里看。", "Once someone on this trip makes this day, you can see it here.")}</p>
      <div class="quiet progress" id="making" hidden></div>
      <div class="sofar" id="sofar" role="group" aria-label="${say("已经画好的几页", "Pages drawn so far")}" hidden></div>${now || !can ? ""
        : `<button id="go">${say("做这一天", "Make this day")}</button>`}</div>${can ? settingsFold(on, made) : ""}`;
    const make = () => build(name, date).catch(() => {});
    if (!now && can) document.getElementById("go").onclick = make;
    if (can) document.getElementById("again").onclick = make;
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
  if (opening.failed) {
    if (opening.failed.message === SIGNED_OUT) return;
    const reason = esc(cause(opening.failed));
    view.innerHTML = `<nav class="crumbs"><a href="#/trip/${esc(name)}">‹ ${esc(t.title)}</a></nav>
      <div class="start"><p class="eyebrow">${dated(date)}</p><h1>${say("你的版本没打开", "Your version did not open")}</h1>
      <p class="quiet">${say(`没读到你这一天的版本：${reason}。读到以前这里什么都不能改，免得存下的不是你要的。`,
        `Your version of this day could not be read: ${reason} Nothing can be changed here until it is, so that nothing is saved over it.`)}</p>
      <button id="reopen">${say("再试一次", "Try again")}</button></div>`;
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
  const lines = record.carousel.filter(c => said[c.number]).map((c, k) => {
    const p = said[c.number];
    return `<label class="caption"><i class="thumb" data-square="${esc(square(c))}"></i>
      <input data-sha="${esc(p.sha256)}" data-was="${esc(p.caption || "")}" value="${esc(p.caption || "")}" placeholder="${esc(p.place || (can ? say("写一句", "Write a line") : ""))}"
        maxlength="40" enterkeyhint="done" aria-label="${say(`第 ${k + 1} 张照片的一句`, `Line for photo ${k + 1}`)}"${ro}></label>`;
  }).join("");
  view.innerHTML = `<nav class="crumbs"><a href="#/trip/${esc(name)}">‹ ${esc(t.title)}</a></nav>
    <section class="studio">
      <div class="stage"><div class="frame"><div class="slides" id="slides"></div>
        <button class="nav prev" id="prev" aria-label="${say("上一张", "Previous")}">‹</button><button class="nav next" id="next" aria-label="${say("下一张", "Next")}">›</button></div>
        <div class="under"><div class="dots" id="dots"></div><span class="counter" id="counter"></span></div>
        <div class="actions"><button id="zip"${record.waits ? " hidden" : ""}></button><button id="swap" class="light" hidden>${say("换一张", "Swap photo")}</button></div>
        <div class="acts"><button id="hide" class="small light">${say("隐藏这一页", "Hide this page")}</button><button id="exclude" class="small light">${say("不用这张照片", "Leave this photo out")}</button>
          <button id="withdraw" class="small light" hidden>${say("撤回原片", "Withdraw the original")}</button><span class="quiet" id="unsent" hidden></span></div>
        <div class="version"><span id="whose" title="${say("封面、样式和页面的改动只存进你自己的版本，用作大家的版本以后，没有自己版本的人看到的就是它。换照片和改字改的是大家的这一天",
          "Changes to the cover, look and pages go into your own version only. Once you make it the group's version, it is what everyone without a version of their own sees. Swapping a photo and changing the words change the day for everyone.")}"></span>
          <button id="publish" class="small light" hidden>${say("用作大家的版本", "Make it the group's version")}</button><button id="reset" class="small light" hidden>${say("还原", "Reset")}</button></div>
        <div class="notice" id="trouble" role="alert" hidden><span></span><button class="small">${say("再试一次", "Try again")}</button></div>
        <p class="quiet note" id="note"></p></div>
      <div class="panel">
        <p class="eyebrow">${say(`${dotted(date)} ${weekday(date)} · ${record.picks.length} 张精选${record.food && record.food.photos.length ? ` · 美食 ${record.food.photos.length} 张` : ""}`,
          `${dated(date)} · ${many(record.picks.length, "pick")}${record.food && record.food.photos.length ? ` · ${many(record.food.photos.length, "food photo")}` : ""}`)}</p>
        <div class="words" id="words"><input id="title" class="title" data-key="title" data-was="${esc(record.title || "")}" value="${esc(record.title || "")}"
            placeholder="${can ? say("给这一天起个标题", "Give the day a title") : ""}" maxlength="40" enterkeyhint="done" aria-label="${say("这一天的标题", "The day's title")}"${ro}${unsaid(record.title)}>
          <div class="lines"><input class="line latin" data-key="latin" data-was="${esc(record.latin || "")}" value="${esc(record.latin || "")}"
              placeholder="${can ? say("外文的一行", "Subtitle") : ""}" maxlength="40" enterkeyhint="done" aria-label="${say("外文的一行", "Subtitle")}"${ro}${unsaid(record.latin)}>
            <input class="line" data-key="city" data-was="${esc(city)}" value="${esc(city)}" placeholder="${esc(t.city || say("城市", "City"))}" maxlength="40"
              enterkeyhint="done" aria-label="${say("城市", "City")}"${ro}${unsaid(city)}></div>
          ${lines && (can || record.picks.some(p => p.caption)) ? `<details class="fold near"><summary>${say("每张照片写一句<small>印在它那一页上，不写就印地名或时间</small>",
            "A line for each photo<small>Printed on its page, or the place or time when left empty</small>")}</summary><div class="captions">${lines}</div></details>` : ""}
          <p class="quiet" id="everyone" hidden>${say("文字是大家共用的：存下以后，一起旅行的人看到的都是新的，这一天也会为大家重做。",
            "These words are shared: once saved, everyone on the trip sees them, and the day is made again for everyone.")}</p>
          <button id="retitle" class="small" hidden>${say("为大家保存文字，重做这一天", "Save the words for everyone and make the day again")}</button></div>
        <div class="notice" id="remade"${doing(t, date) || stale(made, t) ? "" : " hidden"}>${doing(t, date) ? `<span>${stage(t, date) === "running" ? say("正在重做这一天", "Making this day again")
          : say("这一天排队重做", "This day is queued to be made again")}${say("，做好以后在这里换成新的。", ". The new one takes its place here once it is made.")}</span>`
          : stale(made, t) ? `<span>${stale(made, t)}${waits(t) || !can ? "" : say("", " ") + AGAIN}</span>${waits(t) || !can ? ""
            : `<button id="redo" class="small">${say("为大家重做这一天", "Make the day again for everyone")}</button>`}` : ""}</div>
        ${record.waits ? `<div class="notice" id="waits"><span>${say("这一天是用预览图做的：图片要等原片。原片到了会重做这一天，看过的精选和封面尽量保留。",
          "This day was made from previews: its pictures wait for the originals. Once they arrive the day is made again, keeping the picks and covers already seen where it can.")}</span></div>` : ""}
        <div class="quiet coming" id="coming" hidden></div>
        <h3>${say("封面", "Cover")}</h3><p class="quiet" id="recover" hidden></p><div class="strip" id="covers"></div>
        <h3>${say("样式", "Look")}</h3><div class="strip" id="looks"></div>
        <h3>${say("页面<small>点一下隐藏或放回，按住拖动换顺序</small>", "Pages<small>Tap to hide or bring back, hold and drag to reorder</small>")}</h3><div class="pages" id="pages"></div>
        <h3>${say("视频", "Movie")}<small id="filmnote"></small></h3>
        <div class="shapes" id="shapes"><button class="small light" data-shape="3:4">${say("小红书 3:4", "3:4 post")}</button><button class="small light" data-shape="9:16">${say("抖音 9:16", "9:16 full screen")}</button></div>
        <video class="film" id="film" controls playsinline preload="metadata" hidden></video>
        <div class="row"><button id="filmgo" class="light"></button></div>
        ${can ? settingsFold(on, made) : ""}
        <details class="fold"><summary>${say("为什么这样选", "Why these photos")}</summary><table><tr><th>${say("精选", "Pick")}</th><th>${say("时间", "Time")}</th><th>${say("为什么", "Why")}</th></tr>
          ${record.picks.map(p => `<tr><td>#${p.number}</td><td>${esc((p.time || "").slice(11, 16))}</td><td>${esc(RULES[p.rule] || p.rule)}${p.lead ? say(" · 主图", " · lead") : ""}</td></tr>`).join("")}</table>
          <p class="quiet">${say(`没选的 ${record.passed.length} 张：${Object.entries(reasons).map(([r, n]) => `${esc(REASONS[r] || r)} ${n}`).join("，")}`,
            `${many(record.passed.length, "photo")} not picked${record.passed.length ? ": " : "."}${Object.entries(reasons).map(([r, n]) => `${esc(REASONS[r] || r)} (${n})`).join(", ")}`)}</p>
          ${skipped.length ? `<p class="quiet">${say(`这一天没做的封面：${skipped.map(p => `${esc(p.name)}（${esc(skip(p.skipped))}）`).join("，")}`,
            `Covers not made for this day: ${skipped.map(p => `${esc(named(p))} (${esc(skip(p.skipped))})`).join("; ")}`)}</p>` : ""}</details>
      </div>
    </section>
    <dialog class="sheet" id="swapper"><h2>${say("换一张", "Swap photo")}<small id="swapwhat"></small></h2>
      <p class="quiet">${say("从这一天没选的照片里挑一张。换照片改的是大家的这一天，不只是你的版本：换上以后，这一天会为大家重做，一起旅行的人看到的都是新换的这张。",
        "Choose one of the photos the day did not pick. A swap changes the day for everyone on the trip, not only your version: the day is made again for everyone.")}</p>
      <div class="passed" id="passed"></div>
      <div class="row"><button id="swapgo" disabled>${say("为大家换上这张", "Swap it for everyone")}</button><button id="swapno" class="light">${say("取消", "Cancel")}</button></div></dialog>`;
  view.querySelectorAll("[data-square]").forEach(i => { i.style.cssText = i.dataset.square; });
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
  const go = i => strip.scrollTo({left: i * strip.clientWidth, behavior: "smooth"});
  function paintStage(keep) {
    const list = slides(), i = keep ? Math.min(at(), list.length - 1) : 0;
    strip.innerHTML = list.map((f, k) => `<figure class="slide"><img src="${esc(full(f))}" alt="" loading="${k < 2 ? "eager" : "lazy"}" decoding="async"></figure>`).join("");
    $("dots").innerHTML = list.map((_, k) => `<i data-i="${k}"></i>`).join("");
    strip.scrollLeft = Math.max(0, i) * strip.clientWidth;
    mark();
    label();
    const n = lives();
    note.textContent = !n ? "" : look().id === "original" ? say(`原图里 ${n} 张是实况照片，用 iPhone 上的梧桐记存进相册时会动。`,
      n === 1 ? "In Original, 1 photo is a Live Photo, which moves when saved to Photos with Sycamo on iPhone."
        : `In Original, ${n} photos are Live Photos, which move when saved to Photos with Sycamo on iPhone.`)
      : say(`这个样式里 ${n} 张也会做成实况照片，用 iPhone 上的梧桐记存进相册时会动。`,
        n === 1 ? "In this look, 1 page becomes a Live Photo too, which moves when saved to Photos with Sycamo on iPhone."
          : `In this look, ${n} pages become Live Photos too, which move when saved to Photos with Sycamo on iPhone.`);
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
    $("filmnote").textContent = record.waits ? say("等原片到了再做", "Made once the originals arrive")
      : made ? say(`${Math.round(made.seconds)} 秒${made.sound ? "，带原声" : ""}`, `${Math.round(made.seconds)} s${made.sound ? ", with sound" : ""}`)
      : coming ? say("这一天的视频还在做", "The day's movie is still being made") : say("按这一组的顺序和样式做", "Made in this carousel's order and look");
    film.classList.toggle("tall", shape === "9:16");
    if (made && film.getAttribute("src") !== full(made.file)) film.src = full(made.file);
    if (!made && film.hasAttribute("src")) { film.removeAttribute("src"); film.load(); }
    film.hidden = !made;
    $("filmgo").textContent = made ? say("下载视频", "Download the movie") : say("做成视频", "Make a movie");
    $("filmgo").hidden = coming || (!made && !can) || Boolean(record.waits);
    $("shapes").hidden = Boolean(record.waits);
  }
  const label = () => { $("zip").textContent = say(`下载这一组 · ${slides().length} 张`, `Download · ${many(slides().length, "picture")}`); };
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
  const marked = id => (out(id) ? say("不用", "Out") : state.drop.has(id) ? "×" : null);
  function paintPages() {
    let n = 0;
    $("pages").innerHTML = state.order.map(id => `<button class="page${marked(id) ? " out" : ""}${out(id) ? " unused" : ""}${drag && drag.page === id ? " hole" : ""}" data-page="${esc(id)}"
      aria-pressed="${!marked(id)}" title="${out(id) ? say("用回这张照片", "Use this photo again") : state.drop.has(id) ? say("放回这一页", "Bring this page back") : say("隐藏这一页", "Hide this page")}"><img src="${esc(small(shown(id)))}" alt="" draggable="false">
      <b>${marked(id) || ++n}</b></button>`).join("");
  }
  // The caller, keyed as the service keys their own version.
  const caller = () => me && (me.person ? `person-${me.person}` : `device-${me.device}`);
  // Which version the share shows, and what can be done with it.
  function whose() {
    // Made the group's by this caller, it reads as 你, and a name in Chinese takes no space before 定的.
    const by = group && (group.by && group.by === caller() ? say("你", "you") : group.name || group.device);
    $("whose").textContent = version === "mine" ? say("你的版本", "Your version")
      : version === "group" ? say(`大家的版本${by ? `（${by}${/[\u3400-\u9fff]$/.test(by) ? "" : " "}定的）` : ""}`, `The group's version${by ? ` (set by ${by})` : ""}`)
      : say("自动选的", "Chosen automatically");
    $("publish").hidden = !publishes || version !== "mine";
    $("reset").hidden = version !== "mine";
    $("reset").textContent = group ? say("换回大家的版本", "Back to the group's version") : say("还原", "Reset");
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
  const another = say("另一台设备刚存过你的这一组，这里换成了那边存的。", "Another device just saved your version, so this page now shows that one.");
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
        fault(err.status === 409 ? say("没存上：另一台设备刚存过你的版本，这里没能打开它。", "Not saved: another device has just saved your version, and it could not be opened here.")
          : say(`没存上：${cause(err)}。你刚才的改动还在这里，存上以后才进你的版本。`, `Not saved: ${cause(err)} Your latest changes are still here, and go into your version once they are saved.`),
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
    if (!shared && (was || !note.textContent)) note.textContent = say("已存进你的版本，别人看到的还是大家的版本。", "Saved to your version. Everyone else still sees the group's version.");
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
    note.textContent = say("正在做不带这张照片的封面……", "Making the covers again without this photo…");
    watch(job).then(j => {
      asked = null;
      if (j.state === "done") return covered();
      note.textContent = say("不带这张照片的封面没做成。", "The covers without this photo were not made.");
    }, () => {});
  }
  // The covers made again are read with the day. A read that fails says so above the covers, with a way to try again.
  async function covered() {
    const again = await api(`trips/${name}/days/${date}/day.private.json`).catch(err => err);
    if (!strip.isConnected || (again instanceof Error && again.message === SIGNED_OUT)) return;
    if (again instanceof Error) {
      note.textContent = "";
      return unread($("recover"), say(`不带这张照片的封面做好了，但没读到：${cause(again)}。`, `The covers without this photo are made, but could not be read: ${cause(again)}`), covered);
    }
    $("recover").hidden = true;
    if (again.made.finished !== record.made.finished) { note.textContent = ""; return; }
    record.remade = again.remade;
    state.cover = coverOf(state.cover);
    paint(true);
    note.textContent = say("不带这张照片的封面做好了。", "The covers without this photo are ready.");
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
    const moved = say("没还原：另一台设备刚存过你的版本，先看看换上的这一组。", "Not reset: another device has just saved your version. Look over the one now shown first.");
    const kept = await flushed();
    if (kept !== "saved") return fault(kept === "taken" ? moved : say(`没还原：你刚才的改动还没存上（${cause(kept)}）。`, `Not reset, as your latest changes are not saved: ${cause(kept)}`), reset);
    const back = found => {
      calm();
      note.textContent = found.version === "group" ? say("换回了大家的版本。", "Back to the group's version.") : say("还原成了这一天做好时的样子。", "Reset to the day as it was made.");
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
        : (found || err.status ? say("没还原：", "Not reset: ") : say("不确定还原了没有：", "Could not tell whether it was reset: ")) + cause(err), reset);
    }
  });
  // The caller's version made the group's once the service holds what the stage shows, and said to be so only once the
  // service says it is: a publish that failed, or whose answer never came, opens the version again to tell.
  const publish = () => queue(async () => {
    const moved = say("没用作大家的版本：另一台设备刚存过你的版本，先看看换上的这一组。",
      "Not made the group's version: another device has just saved your version. Look over the one now shown first.");
    const kept = await flushed();
    if (kept !== "saved") {
      return fault(kept === "taken" ? moved
        : say(`没用作大家的版本：你刚才的改动还没存上（${cause(kept)}）。`, `Not made the group's version, as your latest changes are not saved: ${cause(kept)}`), publish);
    }
    const was = revision, before = (group && group.revision) || 0;
    try {
      opened(await post(`trips/${name}/days/${date}/choice/publish`, {revision}));
      calm();
      note.textContent = say("已用作大家的版本，没有自己版本的人打开看到的就是这一组。", "This is now the group's version: everyone without a version of their own sees it.");
    } catch (err) {
      if (err.message === SIGNED_OUT) return;
      const found = await reopen();
      if (found && found.revision === was && found.group && found.group.by === caller() && (found.group.revision || 0) > before) {
        calm();
        note.textContent = say(`${cause(err)}，不过重新打开以后，服务上这一组已经是大家的版本。`, `${cause(err)} Opened again, the service holds this as the group's version.`);
        return;
      }
      if (found && found.revision !== was) note.textContent = another;
      fault(found && found.revision !== was ? moved : (found || err.status ? say("没用作大家的版本：", "Not made the group's version: ")
        : say("不确定用作大家的版本了没有：", "Could not tell whether it is now the group's version: ")) + cause(err), publish);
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
    button.disabled = true; button.textContent = say("正在做视频…", "Making the movie…");
    try {
      const job = await watch(await post(`trips/${name}/days/${date}/reel`, {shape, pictures: slides()}));
      if (job.state !== "done") throw new Error((job.log || "").trim().split("\n").pop() || job.error || say("退出码 ", "exit code ") + job.exit);
      const again = await api(`trips/${name}/days/${date}/day.private.json`);
      if (again.made.finished !== record.made.finished) throw new Error(say("这一天在服务上重做过，刷新后再试", "This day was made again on the service. Reload the page and try again."));
      record.reels = again.reels; record.movies = again.movies;
      if (!movie()) note.textContent = say("这一组在做的时候又改过，再点一次“做成视频”。", "The carousel changed while the movie was being made. Select “Make a movie” again.");
    } catch (err) { note.textContent = say("视频没做成：", "The movie was not made: ") + why(err); }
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
      return unread($("unsent"), say(`没读到原片，这里撤回不了：${cause(list)}。`, `The originals could not be read, so none can be withdrawn here: ${cause(list)}`),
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
    if (!confirm(say(`从这趟旅行撤回这张照片（${parts.map(f => f.name).join("、")}）？撤回以后它就删掉了，这一天和整本书会不带它重新做。`,
      `Withdraw this photo (${parts.map(f => f.name).join(", ")}) from the trip? It is then deleted, and the day and the whole book are made again without it.`))) return;
    // The studio goes at once, since what it shows is withheld from the moment the photograph is withdrawn.
    view.innerHTML = `<p class="quiet">${say("正在撤回……", "Withdrawing…")}</p>`;
    await post(`trips/${name}/files/${sha}/remove`).catch(err => alert(say("没撤回：", "Not withdrawn: ") + why(err)));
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
      note.textContent = elsewhere(err) ? say("这一天刚在别处改过，没换成，等它重新做好后再换。", "This day was just changed elsewhere, so the photo was not swapped. Swap it once the day is made again.")
        : say("没换成：", "Not swapped: ") + why(err);
      return;
    } finally { writes--; }
    shared = true; swapped = [out, taken]; digest = saved?.base || null;
    note.textContent = say("换上了，这一天正在为大家重做。", "Swapped for everyone. The day is being made again for everyone.");
    clearTimeout(timer); timer = null;
    const given = standing(), count = ++changes;
    if (await queue(() => put(given, count)) === "saved" && stored === changes) calm();
    sessionStorage.setItem(`at:${name}/${date}`, taken);
    const job = await build(name, date).catch(err => err);
    if (job.state === "done" || job.message === SIGNED_OUT || !strip.isConnected) return;
    note.textContent = say("换上了，但重做这一天时出了问题：", "Swapped for everyone, but something went wrong making the day again: ") + (job instanceof Error ? cause(job) : ended(job));
  };
  $("zip").onclick = async () => {
    const button = $("zip"), list = slides();
    button.disabled = true; button.textContent = say("正在打包…", "Packing…");
    try {
      // Every picture or none, so that no post goes out with one missing.
      const files = await Promise.all(list.map(async (f, k) => {
        const r = await fetch(full(f), {credentials: "same-origin"});
        if (r.status === 409) throw new Error(say("这一天在服务上重做过，刷新后再下载", "This day was made again on the service. Reload the page and download again."));
        if (!r.ok) throw new Error(say(`第 ${k + 1} 张没下载下来（${r.status}）`, `Picture ${k + 1} did not arrive (${r.status}).`));
        return {name: `${String(k + 1).padStart(2, "0")}.jpg`, data: new Uint8Array(await r.arrayBuffer())};
      }));
      const a = document.createElement("a");
      a.href = URL.createObjectURL(zip(files));
      a.download = `${say("梧桐记", "Sycamo")}-${date}-${named(look())}.zip`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    } catch (err) { note.textContent = say("没打包成：", "Could not download: ") + why(err); }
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
  const yours = () => (retitle.hidden ? "" : say("你写的还留在原处，看一眼再存。", " Yours are kept in their fields. Look over them, then save."));
  // Once the day changed elsewhere, it shows as it is now, with the words typed over it, and says so. When it could not
  // be read, the note says so, with a way to try again.
  const reshow = async () => {
    const moved = await stand();
    if (!strip.isConnected || moved instanceof Error && moved.message === SIGNED_OUT) return;
    retitle.disabled = false;
    if (!(moved instanceof Error)) {
      note.textContent = say("这一天刚在别处改过，这里换上了它现在的字。", "This day was just changed elsewhere, so its words now show as they stand.") + yours();
      return;
    }
    failure(note, say(`这一天刚在别处改过，它现在的字没读到：${cause(moved)}。你写的还留在原处。`,
      `This day was just changed elsewhere, and its words as they stand could not be read: ${cause(moved)} Yours are kept in their fields.`), moved, reshow);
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
        if (moved instanceof Error) return failure(note, say("文字没存上：", "The words were not saved: ") + cause(moved), moved, reword);
        note.textContent = say("这里换上了这一天现在的字。", "The day's words now show as they stand.") + yours();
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
        note.textContent = say("文字没存上：", "The words were not saved: ") + cause(err);
        retitle.disabled = false;
        return;
      }
      for (const [f, words] of sent) f.dataset.held = words;
      digest = saved?.base || null;
      sessionStorage.removeItem(draft);
      shared = true;
    }
    note.textContent = say("文字存好了，这一天正在为大家重做。", "The words are saved for everyone. The day is being made again for everyone.");
    const job = await build(name, date).catch(err => err);
    if (job.state === "done" || job.message === SIGNED_OUT || !strip.isConnected) return;
    note.textContent = say("文字存好了，但重做这一天时出了问题：", "The words are saved for everyone, but something went wrong making the day again: ")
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
  if (can) $("again").onclick = remake;
  const redo = $("redo");
  if (redo) redo.onclick = remake;
  // What the day leaves for later, said above the choices while the service makes it, or that it was not made.
  function upcoming() {
    const parts = following || !stale(made, t) ? left() : [], one = parts.length === 1 && parts[0] === "video";
    report($("coming"), !parts.length ? "" : following
      ? say(`${parted(parts)}还在做，做好就在这里出来。`, `${parted(parts)} ${one ? "is" : "are"} still being made, and ${one ? "comes" : "come"} in here once made.`)
      : say(`${parted(parts)}没做成。${can ? "在“设置”里重做这一天，会再做一次。" : ""}`,
        `${parted(parts)} could not be made.${can ? ` Make the day again under Settings to make ${one ? "it" : "them"}.` : ""}`), following && parts.length > 0, parting);
    paintFilm();
  }
  // What the day left for later comes in once it is made, and what is chosen on the page stays as it is. A read that
  // fails says so in place of the line above the choices, with a way to try again.
  async function arrive() {
    const again = await api(`trips/${name}/days/${date}/day.private.json`).catch(err => err);
    if (!strip.isConnected || (again instanceof Error && again.message === SIGNED_OUT)) return;
    if (again instanceof Error) return unread($("coming"), say(`这一天后来做好的没读到：${cause(again)}。`, `What the day has made since could not be read: ${cause(again)}`), arrive);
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
      $("remade").innerHTML = `<span>${say("这一天重新做好了。", "This day has been made again.")}</span><button id="fresh" class="small">${say("看新的", "See the new one")}</button>`;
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
  if (choice.recheck) note.textContent = say("之前存的页面对不上重做后的这一天，请再看一遍要哪几页。", "The pages saved before no longer match the day as made again. Check which pages you want.");
  else if (!retitle.hidden) {
    note.textContent = carried ? say("这一天重新做好了，你写了还没存的字留在原处，看一眼再存。",
      "This day has been made again. The words you typed and have not saved are kept in their fields. Look over them, then save.")
      : say("上次没存上的字还在这里，看一眼再存。", "The words that were not saved last time are still here. Look over them, then save.");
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

// A person's own page: their devices, a code that lets another device of theirs in, a code for an agent that may only
// send originals to one trip, and leaving the service.
async function account() {
  const [devices, list] = await Promise.all([api("devices"), api("trips")]);
  const titles = Object.fromEntries(list.map(t => [t.trip, t.title])), ours = list.filter(t => t.role !== "viewer");
  const always = () => me.faces ? say("不再为每一趟旅行同意", "Stop agreeing for every trip") : say("为我在的每一趟旅行同意", "Agree for every trip I am in");
  view.innerHTML = `<nav class="crumbs"><a href="#/">‹ ${say("旅行", "Trips")}</a></nav><h1>${esc(me.name)}</h1>
    <h2>${say("登录着的设备", "Signed-in devices")}</h2><table id="devices">${devices.map(d => `<tr><td>${KIND[d.kind] || esc(d.kind)}${d.this ? say("（这一台）", " (this one)") : ""}</td>
      <td>${d.added ? say(dateOf(d.added) + "登录", "Signed in " + dateOf(d.added)) : ""}${d.scope === "upload" ? `<br><small class="quiet">${say(`只能往“${esc(titles[d.trip] || d.trip)}”发原片，${dateOf(d.until)}以前${d.bytes ? `，已发 ${sized(d.sent)}，最多 ${sized(d.bytes)}` : ""}`,
        `Sends originals only to “${esc(titles[d.trip] || d.trip)}”, until ${dateOf(d.until)}${d.bytes ? `, ${sized(d.sent)} of ${sized(d.bytes)} sent` : ""}`)}</small>` : ""}</td>
      <td><button class="small light" data-forget="${esc(d.name)}">${d.this ? say("退出登录", "Sign out") : say("移除", "Remove")}</button></td></tr>`).join("")}</table>
    <h2>${say("让另一台设备登录", "Sign in another device")}</h2><p class="quiet">${say("在那台设备上打开梧桐记，登录时填这里给出的配对码。配对码十分钟内有效，只能用一次。",
      "Open Sycamo on that device and, when you sign in, enter the pairing code made here. A pairing code works once, for ten minutes.")}</p>
    <div class="row" id="pairs"><button class="light" data-pair="browser">${say("给另一个浏览器", "For another browser")}</button><button class="light" data-pair="phone">${say("给 iPhone 上的梧桐记", "For Sycamo on iPhone")}</button></div>
    <div id="paired"></div>
    ${ours.length ? `<h2>${say("给 AI 助手的上传码", "Upload code for an AI assistant")}</h2><p class="quiet">${say("拿到这个码的 AI 助手或者电脑上的 <code>sycamo upload</code> 只能往你选的一趟旅行发原片，别的都看不到，到期或者发够了就失效。",
        "With this code, an AI assistant or <code>sycamo upload</code> on a computer can send originals to the trip you choose and see nothing else. The code stops working once it expires or has sent as much as it may.")}</p>
      <form class="box" id="agent"><label>${say("发到哪趟旅行", "Trip to send to")}</label><select name="trip">${ours.map(t => `<option value="${esc(t.trip)}">${esc(t.title)}</option>`).join("")}</select>
        <div class="row numbers"><label>${say("几天内有效", "Days")}</label><input name="days" type="number" min="1" max="30" value="7">
          <label>${say("最多发多少 GB，可不填", "Limit in GB (optional)")}</label><input name="gb" type="number" min="0.1" step="0.1"></div>
        <div class="row"><button>${say("生成上传码", "Make an upload code")}</button></div><div id="agentcode"></div></form>` : ""}
    <h2>${say("分辨人脸", "Telling faces apart")}</h2><p class="quiet">${say("一趟旅行要里面每个人都同意，才会分辨人脸。在这里同意，就是为你在的每一趟旅行同意，你还可以在任何一趟里收回。",
      "A trip tells faces apart only once everyone in it agreed. Agreeing here counts for every trip you are in, and you can still take it back in any of them.")}</p>
    <div class="row"><button class="light" id="always">${always()}</button></div>
    <h2>${say("删除账号", "Delete account")}</h2><p class="quiet">${say("你建的旅行会整个删掉，你发到别人旅行里的原片都会撤回，你也会离开每一趟旅行。删掉以后找不回来。",
      "The trips you started are deleted in full, the originals you sent to other trips are withdrawn, and you leave every trip. This cannot be undone.")}</p>
    <div class="row"><button id="forsake" class="light danger">${say("删除我的账号", "Delete my account")}</button></div>`;
  const $ = id => document.getElementById(id);
  // A code to type on the device to be let in, in two groups of five.
  const shown = (code, line) => `<p class="code">${code.slice(0, 5)} ${code.slice(5)}</p><p class="quiet">${line}</p>`;
  $("devices").onclick = async e => {
    const button = e.target.closest("[data-forget]"), d = button && devices.find(x => x.name === button.dataset.forget);
    if (!d || !confirm(d.this ? say("在这台设备上退出登录？", "Sign out on this device?")
      : say(`移除这台${KIND[d.kind] || "设备"}？它马上就进不来了。`, `Remove this ${(KIND[d.kind] || "device").toLowerCase()}? It is signed out at once.`))) return;
    try {
      await post(`devices/${encodeURIComponent(d.name)}/remove`);
      if (d.this) signIn(say("已经退出登录。", "Signed out.")); else route();
    } catch (err) { alert(say("没成：", "That did not work: ") + why(err)); }
  };
  $("pairs").onclick = async e => {
    const button = e.target.closest("[data-pair]");
    if (!button) return;
    try {
      const made = await post("pairings", {kind: button.dataset.pair});
      $("paired").innerHTML = shown(made.code, say(`${clock(made.until)}以前，在${button.dataset.pair === "phone" ? " iPhone 上的梧桐记" : "另一个浏览器打开的梧桐记"}里登录时填这个码。`,
        `Enter this code before ${clock(made.until)}, when you sign in to ${button.dataset.pair === "phone" ? "Sycamo on iPhone" : "Sycamo in the other browser"}.`));
    } catch (err) { $("paired").textContent = say("没生成：", "Not made: ") + why(err); }
  };
  if (ours.length) $("agent").onsubmit = async e => {
    e.preventDefault();
    const f = new FormData(e.target), gb = parseFloat(f.get("gb")), days = +f.get("days");
    try {
      const made = await post("pairings", {kind: "computer", scope: "upload", trip: f.get("trip"), days, bytes: gb > 0 ? Math.round(gb * 1e9) : null});
      $("agentcode").innerHTML = shown(made.code, say(`把这个码和服务的地址 ${esc(location.origin)} 一起交给 AI 助手。它要在 ${clock(made.until)} 以前用上这个码，之后 ${days} 天里能往“${esc(titles[f.get("trip")])}”发原片。`,
        `Give the AI assistant this code with the service's address, ${esc(location.origin)}. It must use the code before ${clock(made.until)}, and can then send originals to “${esc(titles[f.get("trip")])}” for ${many(days, "day")}.`));
    } catch (err) { $("agentcode").textContent = say("没生成：", "Not made: ") + why(err); }
  };
  $("always").onclick = async e => {
    e.target.disabled = true;
    try {
      me.faces = (await post("me/faces", {always: !me.faces})).faces;
      e.target.textContent = always();
    } catch (err) { alert(say("没成：", "That did not work: ") + why(err)); }
    e.target.disabled = false;
  };
  $("forsake").onclick = async () => {
    const typed = prompt(say(`删除以后找不回来。确定要删，就输入你的名字“${me.name}”。`, `This cannot be undone. To delete your account, type your name, “${me.name}”.`));
    if (typed === null) return;
    if (typed.trim() !== me.name.trim()) return alert(say("名字对不上，没有删。", "The name does not match, so nothing was deleted."));
    try {
      await post("me/remove");
      me = null;
      $("who").textContent = "";
      view.innerHTML = `<div class="start"><h1>${say("账号删掉了", "Your account is deleted")}</h1><p class="quiet">${say("你建的旅行和你发的原片都删掉了。谢谢你用过梧桐记。",
        "The trips you started and the originals you sent are deleted. Thank you for using Sycamo.")}</p></div>`;
    } catch (err) {
      alert(err.status === 409 ? say("你的一趟旅行还有任务在排队或进行中，做完以后再删。", "One of your trips has a job queued or in progress. Delete your account once it is done.")
        : say("没删完：", "Not all deleted: ") + why(err));
    }
  };
}

let opened = "";
// What keeps the studio's words typed and not saved under the day when it is drawn again in place, as when the day is
// made again, and whether it kept any, which the day then says.
let keepWords = null, carried = false;
async function route() {
  clearTimeout(ticking);
  tracking++;
  paging++;
  heard();
  carried = Boolean(keepWords && location.hash === opened && keepWords());
  keepWords = null;
  const parts = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean).map(decodeURIComponent);
  try {
    if (parts[0] === "join") return await join(parts[1]);
    me = await api("me");
    // A device that waits on its request to join a trip may only learn how the request stands.
    if (me.request && location.hash !== "#/wait/" + me.request) history.replaceState(null, "", "#/wait/" + me.request);
    document.getElementById("who").innerHTML = me.person ? `<a href="#/me">${esc(me.name)}</a>` : me.request ? "" : esc(me.device);
    if (me.request) pending(me.request);
    else if (parts[0] === "wait" && parts[1] && accounts()) pending(parts[1]);
    else if (parts[0] === "trip" && parts[1]) await trip(parts[1]);
    else if (parts[0] === "day" && parts[1] && parts[2]) await day(parts[1], parts[2]);
    else if (parts[0] === "me" && accounts()) await account();
    else await trips();
    // A page drawn again in place, as when a day is made, keeps where it was read.
    if (location.hash !== opened) scrollTo(0, 0);
    opened = location.hash;
  } catch (err) {
    // What could not be opened is said with a way to load it again.
    if (err.message !== SIGNED_OUT) {
      view.innerHTML = `<p class="quiet" id="failed"></p>`;
      unread(document.getElementById("failed"), err.status === 410 ? say("这趟旅行有照片不再给大家看了，这一天正在不带它们重新做，过一会儿再打开。",
        "Some photos are no longer shown to everyone in this trip, and this day is being made again without them. Open it again in a while.")
        : say(`出错了：${why(err)}。`, `Something went wrong: ${why(err)}`), () => route());
    }
  }
}
window.addEventListener("hashchange", route);
route();
