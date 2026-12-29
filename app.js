{
const KEY = "lc-practice-v1";
const P = window.PROBLEMS.map((a, i) => ({ i, num: a[0], name: a[1], slug: a[2], topic: a[3], diff: a[4], desc: a[5], hint: a[6], premium: window.PREMIUM.includes(a[0]) }));
const byNum = Object.fromEntries(P.map(p => [p.num, p]));
const TOPICS = [...new Set(P.map(p => p.topic))];
const DAYS = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];

// ---------- dates (local, never UTC) ----------
const iso = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const parse = s => { const [y,m,d] = s.split("-").map(Number); return new Date(y, m-1, d); };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate()+n); return x; };
const now = new Date();
const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
const todayS = iso(today);
const dow = today.getDay();                 // 0 Sunday ... 6 Saturday
const weekStart = addDays(today, -dow);
const weekS = iso(weekStart);
const isWeekend = dow >= 5;

// ---------- storage ----------
const seed = () => ({
  attempts: [
    { num: 217, date: "2026-11-22", logic: 1, syntax: 4, notes: "", redo: false },
    { num: 242, date: "2026-11-22", logic: 1, syntax: 4, notes: "", redo: false },
    { num: 1,   date: "2026-11-23", logic: 2, syntax: 4, notes: "", redo: false }
  ],
  weeks: {},      // weekStart -> {start: date it was made, list: [nums]}
  weekends: {}    // weekStart -> [nums]
});
let S;
try { S = JSON.parse(localStorage.getItem(KEY)) || seed(); } catch (e) { S = seed(); }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };

const firstAttempt = num => S.attempts.find(a => a.num === num && !a.redo);
const isDone = num => !!firstAttempt(num);
const redoneOn = (num, fromS) => S.attempts.some(a => a.num === num && a.redo && a.date >= fromS);

// ---------- plan ----------
function studyDaysLeft(fromDow) { let n = 0; for (let d = fromDow; d <= 4; d++) n++; return n; }
function ensureWeek() {
  if (S.weeks[weekS]) return S.weeks[weekS];
  const startDow = isWeekend ? 0 : dow;            // if first opened on a weekend, plan the full coming week
  const size = 2 * (isWeekend ? 5 : studyDaysLeft(dow));
  const list = P.filter(p => !isDone(p.num)).slice(0, size).map(p => p.num);
  S.weeks[weekS] = { startDow, list };
  save();
  return S.weeks[weekS];
}
const W = ensureWeek();
function plannedDay(idx) { return Math.min(4, W.startDow + Math.floor(idx / 2)); }

// Required: 1 problem a day, Sunday to Thursday (doing one early counts). The week's list still has 2 a day,
// so the second one each day is optional.
const PER_DAY = 1;
const requiredBy = d => Math.min(W.list.length, PER_DAY * Math.max(0, d - W.startDow + 1));
function todayList() {
  if (isWeekend) return { todo: [], doneToday: [], optional: null };
  const doneCount = W.list.filter(isDone).length;
  const left = Math.max(0, Math.min(PER_DAY, requiredBy(dow) - doneCount));
  const doneToday = S.attempts.filter(a => !a.redo && a.date === todayS && W.list.includes(a.num)).map(a => a.num);
  const notDone = W.list.filter(n => !isDone(n));
  const todo = notDone.slice(0, left);
  const optional = notDone[left] || null;
  return { todo, doneToday, optional };
}

function weekendList() {
  // v2: a problem comes back while its LATEST rating (first try or a redo) is 4 or 5.
  S.weekends2 = S.weekends2 || {};
  if (S.weekends2[weekS]) return S.weekends2[weekS];
  const friS = iso(addDays(weekStart, 5));
  const latest = {};
  S.attempts.forEach(a => { if (a.date < friS) latest[a.num] = a; });   // later entries win
  const hard = Object.values(latest)
    .filter(a => Math.max(a.logic, a.syntax) >= 4)
    .sort((a, b) => Math.max(b.logic, b.syntax) - Math.max(a.logic, a.syntax) || (b.logic + b.syntax) - (a.logic + a.syntax) || (a.date < b.date ? -1 : 1));
  const list = hard.map(a => a.num).slice(0, 4);
  if (isWeekend) { S.weekends2[weekS] = list; save(); }
  return list;
}

// latest attempt per problem (optionally only before a date)
function latestMap(beforeS) {
  const m = {};
  S.attempts.forEach(a => { if (!beforeS || a.date < beforeS) m[a.num] = a; });
  return m;
}
const hardOf = a => Math.max(a.logic, a.syntax);
// problems that were hard once (4-5), were redone, and now feel easier (3 or less)
function improvedList(beforeS) {
  const latest = latestMap(beforeS);
  return Object.values(latest).filter(a => a.redo && hardOf(a) <= 3 &&
    S.attempts.some(x => x.num === a.num && hardOf(x) >= 4 && (!beforeS || x.date < beforeS)));
}
// weekend review: up to 2 problems that got easier, practised before this week, longest-waiting first
function reviewList() {
  S.reviews = S.reviews || {};
  if (S.reviews[weekS]) return S.reviews[weekS];
  const hard = weekendList();
  const list = improvedList(iso(addDays(weekStart, 5)))
    .filter(a => a.date < weekS && !hard.includes(a.num))
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))
    .slice(0, 2).map(a => a.num);
  if (isWeekend) { S.reviews[weekS] = list; save(); }
  return list;
}

// shared with the Momentum page (index.html), which loads this file without the LeetCode page's parts
window.LC = { S: () => S, P, byNum, W, PER_DAY, todayList, weekendList, reviewList, isDone, redoneOn, firstAttempt, latestMap, plannedDay,
              url: p => `https://leetcode.com/problems/${p.slug}/`, today, todayS, dow, weekS, isWeekend, save: () => save() };
// ---------- problem card + rating dialog (used by the Today page) ----------
{
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
const $ = id => document.getElementById(id);
const url = p => `https://leetcode.com/problems/${p.slug}/`;
const rated = [];
window.LC.onRated = f => rated.push(f);
window.LC.card = (p, kind) => {
  const done = kind === "new" ? isDone(p.num) : redoneOn(p.num, weekS);
  return `<article class="card ${done ? "done" : ""}">
    <div><span class="tag">${esc(p.topic)}</span><span class="tag ${p.diff}">${p.diff}</span>${kind === "redo" ? '<span class="tag">Redo</span>' : kind === "review" ? '<span class="tag">Memory check</span>' : ""}</div>
    <h3><a href="${url(p)}" target="_blank" rel="noopener">${p.num}. ${esc(p.name)}</a></h3>
    <p>${esc(p.desc)}</p>
    ${p.premium ? '<p class="small">This one needs LeetCode Premium. Solve it free at <a href="https://neetcode.io/practice" target="_blank" rel="noopener">neetcode.io/practice</a> (search the name).</p>' : ""}
    <details><summary>Show hint</summary><p>${esc(p.hint)}</p></details>
    <div class="row">
      <a class="btn" href="${url(p)}" target="_blank" rel="noopener">Solve on LeetCode</a>
      ${done ? '<span class="small">Done ✓</span>' : `<button class="ghost" data-rate="${p.num}" data-kind="${kind}">I finished it</button>`}
    </div>
  </article>`;
};
if ($("rate")) {
const dlg = $("rate");
let cur = null;
function scale(el, name) {
  el.innerHTML = [1,2,3,4,5].map(v => `<button type="button" data-v="${v}" aria-pressed="false" aria-label="${name} ${v}">${v}</button>`).join("");
  el.onclick = e => { const b = e.target.closest("button"); if (!b) return; cur[name] = +b.dataset.v; [...el.children].forEach(c => c.setAttribute("aria-pressed", c === b)); };
}
function openRate(num, kind) {
  const p = byNum[num];
  cur = { num, kind, logic: 0, syntax: 0 };
  $("rateTitle").textContent = p.name;
  $("rateSub").textContent = "1 = very easy, 5 = very hard";
  scale($("logicScale"), "logic"); scale($("syntaxScale"), "syntax");
  $("notes").value = "";
  if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "");
}
document.addEventListener("click", e => {
  const b = e.target.closest("[data-rate]");
  if (b) openRate(+b.dataset.rate, b.dataset.kind);
});
$("rateCancel").onclick = () => dlg.close();
$("rateForm").onsubmit = e => {
  if (!cur.logic || !cur.syntax) { e.preventDefault(); $("rateSub").textContent = "Please pick a number for both logic and syntax."; return; }
  S.attempts.push({ num: cur.num, date: todayS, logic: cur.logic, syntax: cur.syntax, notes: $("notes").value.trim(), redo: cur.kind === "redo" || isDone(cur.num) });
  save(); rated.forEach(f => f());
};
}
}

if (document.getElementById("weekList")) {
// ---------- render helpers ----------
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
const url = p => `https://leetcode.com/problems/${p.slug}/`;
const $ = id => document.getElementById(id);

function card(p, kind) {
  const done = kind === "new" ? isDone(p.num) : redoneOn(p.num, weekS);
  return `<article class="card ${done ? "done" : ""}">
    <div><span class="tag">${esc(p.topic)}</span><span class="tag ${p.diff}">${p.diff}</span>${kind === "redo" ? '<span class="tag">Redo</span>' : kind === "review" ? '<span class="tag">Memory check</span>' : ""}</div>
    <h3><a href="${url(p)}" target="_blank" rel="noopener">${p.num}. ${esc(p.name)}</a></h3>
    <p>${esc(p.desc)}</p>
    ${p.premium ? '<p class="small">This one needs LeetCode Premium. Solve it free at <a href="https://neetcode.io/practice" target="_blank" rel="noopener">neetcode.io/practice</a> (search the name).</p>' : ""}
    <details><summary>Show hint</summary><p>${esc(p.hint)}</p></details>
    <div class="row">
      <a class="btn" href="${url(p)}" target="_blank" rel="noopener">Solve on LeetCode</a>
      ${done ? '<span class="small">Done ✓</span>' : `<button class="ghost" data-rate="${p.num}" data-kind="${kind}">I finished it</button>`}
    </div>
  </article>`;
}

function render() {
  const doneN = P.filter(p => isDone(p.num)).length;
  $("dateline").textContent = `${DAYS[dow]}, ${today.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}`;
  $("progbar").style.width = (doneN / 150 * 100) + "%";
  $("progtext").textContent = `${doneN} of 150 problems done`;

  // Today (only on pages that still show it)
  if ($("todayList")) {
  if (!isWeekend) {
    const { todo, doneToday } = todayList();
    $("todayTitle").textContent = "Today";
    if (todo.length === 0) {
      const ahead = W.list.filter(isDone).length - requiredBy(dow);
      $("todayLead").textContent = "";
      $("todayList").innerHTML = `<div class="donebig"><strong>Done for today.</strong>${ahead > 0 ? `You are ${ahead} ahead this week. ` : ""}${W.list.every(isDone) ? "You finished the whole week. " : ""}See you tomorrow.</div>`;
      document.title = "Done for today - LeetCode practice";
    } else {
      $("todayLead").textContent = `${todo.length} problem${todo.length > 1 ? "s" : ""} left for today. Open it on LeetCode, solve it, then come back and tap "I finished it".`;
      $("todayList").innerHTML = todo.map(n => card(byNum[n], "new")).join("");
      document.title = `${todo.length} left today - LeetCode practice`;
    }
  } else {
    const wl = weekendList(), rl = reviewList();
    const left = wl.concat(rl).filter(n => !redoneOn(n, weekS));
    $("todayTitle").textContent = "Redo day";
    if (left.length === 0) {
      $("todayLead").textContent = "";
      $("todayList").innerHTML = `<div class="donebig"><strong>Free weekend.</strong>${wl.length + rl.length ? "You did your redos. " : "Nothing is rated 4 or 5 right now, so no redos. "}Rest, and see you Sunday.</div>`;
      document.title = "Free weekend - LeetCode practice";
    } else {
      $("todayLead").textContent = "Optional: solve these again from zero, any time on Friday or Saturday. Redo = still rated 4 or 5. Memory check = was hard before and got easier, a blast from the past so you don't forget it.";
      $("todayList").innerHTML = wl.map(n => card(byNum[n], "redo")).join("") + rl.map(n => card(byNum[n], "review")).join("");
      document.title = `${left.length} redo left - LeetCode practice`;
    }
  }

  }

  // Week
  $("weekList").innerHTML = W.list.map((n, i) => {
    const p = byNum[n], d = isDone(n);
    return `<li class="${d ? "done" : ""}"><span class="day">${DAYS[plannedDay(i)]}${d ? " · done" : ""}</span><a href="${url(p)}" target="_blank" rel="noopener">${esc(p.name)}</a> <span class="small ${p.diff}">${p.diff}</span></li>`;
  }).join("");
  const wl2 = weekendList(), rl2 = reviewList();
  $("weekendBox").innerHTML = `<div class="weekend"><h3>Friday and Saturday: redo days</h3>
    <p class="small" style="margin:0 0 6px"><strong>Redo (up to 4):</strong> problems whose latest rating is 4 or 5. ${wl2.length ? esc(wl2.map(n => byNum[n].name).join(", ")) + "." : "None right now."}</p>
    <p class="small" style="margin:0"><strong>Memory check (up to 2):</strong> <em>blast from the past.</em> problems that were hard, you redid them, and now they are 3 or less. Practised before this week, longest-waiting first. ${rl2.length ? esc(rl2.map(n => byNum[n].name).join(", ")) + "." : "None yet."}</p></div>`;

  renderStats();
  renderProgress();
  renderAll();
}

function renderProgress() {
  const firsts = S.attempts.filter(a => !a.redo);
  const redos = S.attempts.filter(a => a.redo);
  const weekOf = d => iso(addDays(parse(d), -parse(d).getDay()));
  const weeks = {};
  S.attempts.forEach(a => { const w = weekOf(a.date); weeks[w] = weeks[w] || { n: 0, r: 0 }; a.redo ? weeks[w].r++ : weeks[w].n++; });
  weeks[weekS] = weeks[weekS] || { n: 0, r: 0 };
  const keys = Object.keys(weeks).sort().slice(-10);
  const max = Math.max(10, ...keys.map(k => weeks[k].n + weeks[k].r));
  const doneW = W.list.filter(isDone).length;
  const need = isWeekend ? PER_DAY * (5 - W.startDow) : requiredBy(dow);
  const diff = doneW - need;
  const left = 150 - P.filter(p => isDone(p.num)).length;
  const weeksLeft = Math.ceil(left / 5);
  $("progress").innerHTML = `
    <div class="big">
      <div class="accent"><b>${firsts.length}</b>problems solved</div>
      <div><b>${redos.length}</b>redos done</div>
      <div><b style="color:${diff < 0 ? "var(--hard)" : "var(--easy)"}">${diff > 0 ? "+" + diff : diff}</b>${diff < 0 ? "behind" : diff > 0 ? "ahead" : "on track"} this week</div>
      <div><b>${weeksLeft}</b>weeks to finish all 150 at 5 a week (fewer if you do the optional ones)</div>
    </div>
    <h3>Problems per week</h3>
    <p class="key">Last 10 weeks<i style="background:var(--blue)"></i>New<i style="background:var(--med)"></i>Redo</p>
    <div class="weekbars">${keys.map(k => `<div class="wb" title="${weeks[k].n} new, ${weeks[k].r} redo">
      <div class="col"><span class="r" style="height:${weeks[k].r / max * 100}%"></span><span class="n" style="height:${weeks[k].n / max * 100}%"></span></div>
      <b>${weeks[k].n + weeks[k].r}</b><span class="small">${parse(k).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</span></div>`).join("")}</div>`;
}

function avg(a) { return a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0; }
function bars(label, rows) {
  return rows.map(r => `<div class="brow"><div>${esc(r.label)}<div class="small">${r.n} done</div></div><div class="bars">
    <div class="b l" style="width:${r.l / 5 * 100}%" title="Logic ${r.l.toFixed(1)}"></div>
    <div class="b s" style="width:${r.s / 5 * 100}%" title="Syntax ${r.s.toFixed(1)}"></div></div></div>`).join("");
}
const STOP = new Set("the a an and or to of in on is was it i my for with that this but not be at as by from had have do did too very so if then just how what when".split(" "));
function renderStats() {
  const ALL = S.attempts;
  const A = Object.values(latestMap());     // your latest rating of each problem
  if (!A.length) { $("stats").innerHTML = '<p class="empty">Finish a problem and rate it to see your stats.</p>'; return; }
  const L = avg(A.map(a => a.logic)), Sy = avg(A.map(a => a.syntax));
  const group = key => {
    const m = {};
    A.forEach(a => { const k = key(byNum[a.num]); (m[k] = m[k] || []).push(a); });
    return Object.entries(m).map(([k, v]) => ({ label: k, n: v.length, l: avg(v.map(a => a.logic)), s: avg(v.map(a => a.syntax)) }));
  };
  const topics = group(p => p.topic).sort((a, b) => (b.l + b.s) - (a.l + a.s));
  const diffs = group(p => p.diff).sort((a, b) => ["Easy","Medium","Hard"].indexOf(a.label) - ["Easy","Medium","Hard"].indexOf(b.label));
  const hardest = [...A].sort((a, b) => Math.max(b.logic, b.syntax) - Math.max(a.logic, a.syntax) || (b.logic + b.syntax) - (a.logic + a.syntax)).slice(0, 5);
  const words = {};
  ALL.forEach(a => (a.notes || "").toLowerCase().match(/[a-z']{3,}/g)?.forEach(w => { if (!STOP.has(w)) words[w] = (words[w] || 0) + 1; }));
  const topWords = Object.entries(words).sort((a, b) => b[1] - a[1]).slice(0, 12);
  const main = Math.abs(L - Sy) < 0.3 ? "Logic and syntax are about the same for you." : (Sy > L ? "Syntax is harder for you than logic. Practise Python basics." : "Logic is harder for you than syntax. Spend more time on the idea before coding.");
  $("stats").innerHTML = `
    <div class="big">
      <div class="accent"><b>${L.toFixed(1)}</b>avg logic (1-5)</div>
      <div><b style="color:var(--med)">${Sy.toFixed(1)}</b>avg syntax (1-5)</div>
      <div><b>${topics[0].label === undefined ? "-" : esc(topics[0].label)}</b>hardest topic so far</div>
    </div>
    <p><strong>${main}</strong></p>
    <p class="key">Uses your latest rating of each problem. Longer bar = harder<i style="background:var(--blue)"></i>Logic<i style="background:var(--med)"></i>Syntax</p>
    <div class="grid">
      <div><h3>By topic</h3>${bars("", topics)}</div>
      <div><h3>By kind of problem</h3>${bars("", diffs)}
        <h3 style="margin-top:22px">Hardest problems</h3>
        <ol class="hardlist">${hardest.map(a => `<li><a href="${url(byNum[a.num])}" target="_blank" rel="noopener">${esc(byNum[a.num].name)}</a> <span class="small">logic ${a.logic}, syntax ${a.syntax}${a.redo ? " (after redo)" : ""}</span></li>`).join("")}</ol>
        <h3 style="margin-top:22px">Memory check <span class="small" style="font-family:Inter,sans-serif;font-weight:400">blast from the past</span></h3>
        ${(() => { const imp = improvedList(); return imp.length ? `<ol class="hardlist">${imp.map(a => { const first = firstAttempt(a.num) || a; return `<li>${esc(byNum[a.num].name)} <span class="small">was logic ${first.logic}, syntax ${first.syntax}, now ${a.logic}, ${a.syntax}</span></li>`; }).join("")}</ol>` : '<p class="empty">When a hard problem feels easier on a redo, it shows here.</p>'; })()}
      </div>
      <div><h3>Words in your notes</h3>${topWords.length ? `<div class="chips">${topWords.map(([w, c]) => `<span class="chip">${esc(w)} ×${c}</span>`).join("")}</div>` : '<p class="empty">Write notes when you rate a problem to see them here.</p>'}
        <h3 style="margin-top:22px">Latest notes</h3>
        ${ALL.filter(a => a.notes).slice(-5).reverse().map(a => `<p class="small"><strong>${esc(byNum[a.num].name)}:</strong> ${esc(a.notes)}</p>`).join("") || '<p class="empty">No notes yet.</p>'}
      </div>
    </div>`;
}

function renderAll() {
  $("all").innerHTML = TOPICS.map(t => {
    const ps = P.filter(p => p.topic === t), d = ps.filter(p => isDone(p.num)).length;
    const open = d > 0 && d < ps.length || (d === 0 && TOPICS.slice(0, TOPICS.indexOf(t)).every(x => P.filter(p => p.topic === x).every(p => isDone(p.num))));
    return `<details class="topic"${open ? " open" : ""}><summary><h3>${esc(t)} <span>${d} / ${ps.length}</span></h3></summary><ul class="plist">${ps.map(p => {
      const a = isDone(p.num) ? latestMap()[p.num] : null;
      return `<li class="${a ? "done" : ""}"><span class="ck">${a ? "✓" : ""}</span>
        <span><a href="${url(p)}" target="_blank" rel="noopener">${p.num}. ${esc(p.name)}</a> <span class="small ${p.diff}">${p.diff}</span></span>
        <span class="meta">${a ? `logic ${a.logic} · syntax ${a.syntax}` : ""}</span></li>`;
    }).join("")}</ul></details>`;
  }).join("");
}

// ---------- backup ----------
$("exportBtn").onclick = () => {
  const blob = new Blob([JSON.stringify(Object.assign({}, S, { jobs: window.JOBS ? window.JOBS.get() : undefined }), null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = `leetcode-backup-${todayS}.json`; a.click();
  $("backupMsg").textContent = "Backup downloaded.";
};
$("importFile").onchange = async e => {
  const f = e.target.files[0]; if (!f) return;
  try {
    const d = JSON.parse(await f.text());
    if (!Array.isArray(d.attempts)) throw 0;
    S = { attempts: d.attempts, weeks: d.weeks || {}, weekends: d.weekends || {}, weekends2: d.weekends2 || {}, reviews: d.reviews || {} };
    if (d.jobs && window.JOBS) window.JOBS.set(d.jobs);
    save(); location.reload();
  } catch (err) { $("backupMsg").textContent = "That file is not a backup from this site."; }
};

render();
}   // end of LeetCode page parts
}
