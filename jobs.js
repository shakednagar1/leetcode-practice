// Job applications: shared by index.html (Today) and jobs.html.
// Saved only in this browser, under its own key, so it never mixes with the LeetCode data.
{
const JKEY = "job-apps-v1";
const GOAL = 10;                      // two a day, Sunday to Thursday
const PER_DAY = 2;
const STATUSES = ["Applied", "Interview", "Rejected", "Offer", "No answer"];
const ANSWERED = ["Interview", "Rejected", "Offer"];
const STALE_DAYS = 30;                // "Applied" with no answer for longer than this counts as no answer
// Where an application ended up: waiting, none (no answer), Rejected, Interview or Offer.
const stage = a => a.status === "No answer" ? "none"
  : a.status === "Applied" ? (daysBetween(a.date, todayS) > STALE_DAYS ? "none" : "wait")
  : a.status;
const stillOpen = a => ["wait", "Interview", "Offer"].includes(stage(a));
const SOURCES = ["LinkedIn", "Company site", "A friend", "WhatsApp group", "Job board", "University", "Other"];

const iso = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const parse = s => { const [y,m,d] = s.split("-").map(Number); return new Date(y, m-1, d); };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate()+n); return x; };
const daysBetween = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
const now = new Date();
const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
const todayS = iso(today);
const dow = today.getDay();
const weekStartOf = s => iso(addDays(parse(s), -parse(s).getDay()));
const weekS = iso(addDays(today, -dow));

let J;
try { J = JSON.parse(localStorage.getItem(JKEY)) || { apps: [] }; } catch (e) { J = { apps: [] }; }
if (!Array.isArray(J.apps)) J.apps = [];
if (!Array.isArray(J.todo)) J.todo = [];   // open jobs you still want to apply to
const save = () => { try { localStorage.setItem(JKEY, JSON.stringify(J)); } catch (e) {} };

const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
const safeUrl = u => /^https?:\/\//i.test(u || "") ? u : "";
const $ = id => document.getElementById(id);
const nice = s => parse(s).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
const clamp = n => Math.max(1, Math.min(5, Math.round(+n) || 0)) || 0;

const thisWeek = () => J.apps.filter(a => weekStartOf(a.date) === weekS).length;
const appsBy = (weekStart, dayS) => J.apps.filter(a => weekStartOf(a.date) === weekStart && a.date <= dayS).length;
// Same rule as LeetCode: 1 a day Sunday to Thursday, doing one early counts.
// The 2-a-day rule started on a set day (saved with the Today page's data). Days before it needed 1 a day.
let RULES2 = todayS;
try { const H = JSON.parse(localStorage.getItem("today-v1")) || {};
  if (!H.rules2) { H.rules2 = todayS; localStorage.setItem("today-v1", JSON.stringify(H)); }
  RULES2 = H.rules2; } catch (e) {}
// how many applications a week needs by day d (0 = Sunday) of the week that starts on wS
function needBy(d, wS = weekS) {
  let n = 0;
  for (let i = 0; i <= Math.min(d, 4); i++) n += iso(addDays(parse(wS), i)) < RULES2 ? 1 : PER_DAY;
  return Math.min(GOAL, n);
}
function leftToday() {
  if (dow >= 5) return 0;
  return Math.max(0, needBy(dow) - thisWeek());
}

// ---------- ranking: two kinds of pick, taking turns ----------
// "chance" pick: chance of getting in (counts double) and location, then learn and grow.
// "growth" pick: learn and grow (counts double) and location, then chance.
// Every 2 applications, one is a chance pick and one a growth pick. Which comes next depends on how many you sent.
const growthScore = t => (t.learn || 0) * 2 + (t.loc || 0);
const chanceScore = t => (t.chance || 0) * 2 + (t.loc || 0);
const byMode = {
  chance: (a, b) => chanceScore(b) - chanceScore(a) || (b.learn || 0) - (a.learn || 0),
  growth: (a, b) => growthScore(b) - growthScore(a) || (b.chance || 0) - (a.chance || 0)
};
const PICKS = { chance: "Good chance", growth: "Best job" };
const nextMode = () => J.apps.length % 2 ? "growth" : "chance";
// The list takes turns: next pick, then the other kind, and so on. Jobs not checked as open go last.
// Each job gets t.pick ("chance" or "growth") saying which turn it was chosen for.
function ranked() {
  const known = J.todo.filter(t => t.checked !== "unknown"), unk = J.todo.filter(t => t.checked === "unknown");
  const lists = { chance: [...known].sort(byMode.chance), growth: [...known].sort(byMode.growth) };
  const out = [], used = new Set();
  let mode = nextMode();
  while (out.length < known.length) {
    // a chance pick skips jobs with almost nothing to learn (learn 1), unless nothing else is left
    const t = lists[mode].find(x => !used.has(x.id) && (mode === "growth" || (x.learn || 0) >= 2)) || lists[mode].find(x => !used.has(x.id));
    used.add(t.id); out.push(Object.assign(t, { pick: mode }));
    mode = mode === "chance" ? "growth" : "chance";
  }
  unk.sort(byMode.growth).forEach(t => { delete t.pick; out.push(t); });
  return out;
}
const pickTag = t => t.pick ? `<span class="tag pick ${t.pick}">${PICKS[t.pick]}</span>` : "";
// a good match: decent learning AND a decent location. The rest are shown only when the good ones run out.
const isGood = t => (t.learn || 0) >= 3 && (t.loc || 0) >= 3 && t.checked !== "unknown";
const goodLeft = () => J.todo.filter(isGood).length;
// running low: fewer good jobs than 2 days of applications
const lowStock = () => goodLeft() < PER_DAY * 2;
function markLow() {
  document.querySelectorAll('.links a[href="jobs.html"]').forEach(a => {
    const d = a.querySelector(".dot");
    if (lowStock() && !d) a.insertAdjacentHTML("beforeend", '<span class="dot" title="Running low on good jobs. Add more."></span>');
    if (!lowStock() && d) d.remove();
  });
}
const stars = n => n ? `<span class="stars" aria-label="${n} of 5">${"●".repeat(n)}<span>${"●".repeat(5 - n)}</span></span>` : "";

// ---------- the form (one dialog, added to whichever page loads this) ----------
document.body.insertAdjacentHTML("beforeend", `
<dialog id="jobDlg">
  <form method="dialog" id="jobForm">
    <h3>I applied</h3>
    <p class="small" id="jobSub">Saved with today's date.</p>
    <label for="jCompany">Company</label>
    <input id="jCompany" autocomplete="off" required>
    <label for="jRole">Job title</label>
    <input id="jRole" autocomplete="off" required placeholder="e.g. Junior Software Engineer">
    <label for="jLink">Link to the job (optional)</label>
    <input id="jLink" type="url" autocomplete="off" placeholder="https://...">
    <label for="jSource">Where did you find it?</label>
    <select id="jSource">${SOURCES.map(s => `<option>${s}</option>`).join("")}</select>
    <label for="jResume">Which resume did you send?</label>
    <div class="row" style="flex-wrap:nowrap"><input id="jResume" autocomplete="off" list="jResumes" placeholder="e.g. Mobileye Deep Learning / Shaked_Nagar_CV.pdf" style="flex:1">
      <button type="button" class="ghost mini" id="jResumePick">Choose the job's folder</button><input type="file" id="jResumeFile" webkitdirectory hidden></div>
    <p class="small" style="margin:4px 0 0">Pick the job's folder (like "Mobileye Deep Learning"). Only the folder and file names are copied here. If Chrome asks to "upload" the files, nothing leaves your computer: the site never sends them anywhere.</p>
    <datalist id="jResumes"></datalist>
    <label for="jText">Paste the job text <span class="small">(so you have it even after the page is gone)</span></label>
    <textarea id="jText" rows="4" placeholder="Copy the job description from the job page and paste it here"></textarea>
    <label for="jNotes">Notes (optional)</label>
    <textarea id="jNotes" rows="2" placeholder="e.g. recruiter name, referral"></textarea>
    <div class="row end">
      <button type="button" class="ghost" id="jobCancel">Cancel</button>
      <button type="submit">Save</button>
    </div>
  </form>
</dialog>`);
const dlg = $("jobDlg");
let fromTodo = null;   // the open job this form came from, if any
function openForm(t) {
  fromTodo = t ? t.id : null;
  $("jCompany").value = t ? t.company : ""; $("jRole").value = t ? t.role : "";
  $("jLink").value = t ? t.link || "" : ""; $("jResume").value = "";
  $("jText").value = ""; $("jNotes").value = "";
  $("jSource").value = t && SOURCES.includes(t.source) ? t.source : SOURCES[0];
  const names = [...new Set(J.apps.map(x => x.resume).filter(Boolean))];
  $("jResumes").innerHTML = names.map(n => `<option value="${esc(n)}">`).join("");
  $("jobSub").textContent = `Saved with today's date (${nice(todayS)}).`;
  if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "");
  $("jCompany").focus();
}
$("jobCancel").onclick = () => dlg.close();
$("jResumePick").onclick = () => $("jResumeFile").click();
$("jResumeFile").onchange = e => {
  const files = [...e.target.files], f = files.find(x => /\.(pdf|docx?)$/i.test(x.name)) || files[0];
  if (f) { const parts = (f.webkitRelativePath || f.name).split("/"); $("jResume").value = parts.length > 1 ? `${parts[parts.length - 2]} / ${f.name}` : f.name; }
  e.target.value = "";
};
$("jobForm").onsubmit = e => {
  const company = $("jCompany").value.trim(), role = $("jRole").value.trim();
  if (!company || !role) { e.preventDefault(); $("jobSub").textContent = "Please fill in the company and the job title."; return; }
  const t = fromTodo ? J.todo.find(x => x.id === fromTodo) : null;
  J.apps.push({ id: Date.now(), date: todayS, company, role, link: safeUrl($("jLink").value.trim()),
                source: $("jSource").value, resume: $("jResume").value.trim(), jobText: $("jText").value.trim(),
                notes: $("jNotes").value.trim(), status: "Applied", statusDate: todayS,
                location: t ? t.location || "" : "", learn: t ? t.learn || 0 : 0, loc: t ? t.loc || 0 : 0,
                chance: t ? t.chance || 0 : 0 });
  if (fromTodo) J.todo = J.todo.filter(x => x.id !== fromTodo);
  fromTodo = null;
  save(); renderAll();
};
document.addEventListener("click", e => {
  const a = e.target.closest("[data-applied]"); if (!a) return;
  openForm(a.dataset.applied ? J.todo.find(t => t.id === +a.dataset.applied) : null);
});

// ---------- jobs page ----------
function todoRow(t) {
  return `<tr>
    <td>${pickTag(t)}<strong>${esc(t.company)}</strong><div class="small">${esc(t.location || "")}</div></td>
    <td>${t.link ? `<a href="${esc(t.link)}" target="_blank" rel="noopener">${esc(t.role)}</a>` : esc(t.role)}
      ${t.checked === "unknown" ? '<div class="small warn">Couldn\'t check if it\'s open. Open the link first.</div>' : t.checked ? `<div class="small">Checked open ${nice(t.checked)}</div>` : ""}</td>
    <td>${stars(t.learn)}<div class="small">${esc(t.learnWhy || "")}</div></td>
    <td>${stars(t.loc)}<div class="small">${esc(t.locWhy || "")}</div></td>
    <td>${stars(t.chance)}<div class="small">${esc(t.chanceWhy || "")}</div></td>
    <td class="small">${esc(t.notes || "")}</td>
    <td><button type="button" class="ghost mini" data-deltodo="${t.id}" aria-label="Remove ${esc(t.company)}">Remove</button></td>
  </tr>`;
}
const todoTable = rows => `<div class="tablewrap"><table class="jobs">
  <thead><tr><th>Company</th><th>Job</th><th>Learn and grow</th><th>Location</th><th>Chance to get in</th><th>Good to know</th><th></th></tr></thead>
  <tbody>${rows.map(todoRow).join("")}</tbody></table></div>`;

function renderTodo() {
  const el = $("todoList"); if (!el) return;
  $("todoCount").textContent = J.todo.length ? `(${J.todo.length})` : "";
  const low = lowStock() ? `<p class="lowstock"><span class="dot"></span> Running low: ${goodLeft()} good job${goodLeft() === 1 ? "" : "s"} left (good means learn 3+ and location 3+). Find more and add them, or ask Claude to search.</p>` : "";
  el.innerHTML = low + (J.todo.length ? todoTable(ranked()) : '<p class="empty">No open jobs saved. Add some from a file at the bottom of the page.</p>');
}
document.addEventListener("click", e => {
  const d = e.target.closest("[data-deltodo]"); if (!d) return;
  if (d.dataset.sure) { J.todo = J.todo.filter(x => x.id !== +d.dataset.deltodo); save(); renderAll(); return; }
  d.dataset.sure = "1"; d.textContent = "Sure?";
  setTimeout(() => { if (d.isConnected) { delete d.dataset.sure; d.textContent = "Remove"; } }, 3000);
});

function renderStats() {
  const el = $("jobStats"); if (!el) return;
  const A = J.apps, n = A.length;
  if (!n) { el.innerHTML = '<p class="empty">Send your first application to see stats.</p>'; return; }
  const answered = A.filter(a => ANSWERED.includes(a.status));
  const count = s => A.filter(a => a.status === s).length;
  const waits = answered.filter(a => a.statusDate).map(a => daysBetween(a.date, a.statusDate)).filter(d => d >= 0);
  const avgWait = waits.length ? Math.round(waits.reduce((x, y) => x + y, 0) / waits.length) : null;
  const stale = A.filter(a => a.status === "Applied" && daysBetween(a.date, todayS) >= 21);
  const bySource = {};
  A.forEach(a => { const s = a.source || "Other"; bySource[s] = bySource[s] || { n: 0, ans: 0 }; bySource[s].n++; if (ANSWERED.includes(a.status)) bySource[s].ans++; });
  const weeks = {};
  A.forEach(a => { const w = weekStartOf(a.date); weeks[w] = (weeks[w] || 0) + 1; });
  const hit = Object.values(weeks).filter(c => c >= GOAL).length;
  el.innerHTML = `
    <div class="big">
      <div class="accent"><b>${n}</b>applications sent</div>
      <div><b>${Math.round(answered.length / n * 100)}%</b>got an answer</div>
      <div><b style="color:var(--easy)">${count("Interview") + count("Offer")}</b>interviews and offers</div>
      <div><b>${count("Rejected")}</b>rejections</div>
      <div><b>${avgWait === null ? "-" : avgWait}</b>days to an answer, on average</div>
      <div><b>${hit}</b>week${hit === 1 ? "" : "s"} with ${GOAL} sent</div>
    </div>
    <div class="grid">
      <div><h3>Where your answers come from</h3>${Object.entries(bySource).sort((a, b) => b[1].n - a[1].n).map(([s, v]) => `
        <div class="brow"><div>${esc(s)}<div class="small">${v.n} sent, ${v.ans} answered</div></div>
        <div class="bars"><div class="b l" style="width:${v.n / n * 100}%"></div><div class="b s" style="width:${v.ans / n * 100}%"></div></div></div>`).join("")}
        <p class="key"><i style="background:var(--blue)"></i>Sent<i style="background:var(--med)"></i>Answered</p></div>
      <div><h3>Follow up</h3>${stale.length ? `<p class="small" style="margin-top:0">No answer after 3 weeks. Send a short follow-up email, or mark it "No answer".</p><ul class="hardlist">${stale.map(a => `<li><strong>${esc(a.company)}</strong>, ${esc(a.role)} <span class="small">sent ${nice(a.date)}</span></li>`).join("")}</ul>` : '<p class="empty">Nothing waiting more than 3 weeks.</p>'}</div>
    </div>`;
}

function renderPage() {
  renderTodo(); renderStats();
  const el = $("jobList"); if (!el) return;
  $("jobWeek").textContent = `${thisWeek()} of ${GOAL} this week`;
  $("jobTotal").textContent = `${J.apps.length} application${J.apps.length === 1 ? "" : "s"} in total`;
  const weeks = {};
  J.apps.forEach(a => { const w = weekStartOf(a.date); weeks[w] = (weeks[w] || 0) + 1; });
  weeks[weekS] = weeks[weekS] || 0;
  $("jobWeeks").innerHTML = Object.keys(weeks).sort().reverse().map(w => {
    const c = weeks[w];
    return `<li class="${c >= GOAL ? "hit" : ""}"><span class="day">Week of ${nice(w)}${w === weekS ? " (this week)" : ""}</span><b>${c} / ${GOAL}</b>${c >= GOAL ? " ✓" : ""}</li>`;
  }).join("");
  if (!J.apps.length) { el.innerHTML = '<p class="empty">No applications yet. Click "I applied" after you send one.</p>'; return; }
  const sorted = [...J.apps].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.id - a.id));
  const rows = sorted.filter(stillOpen), old = sorted.filter(a => !stillOpen(a));
  const c = { wait: 0, none: 0, Rejected: 0, Interview: 0, Offer: 0 };
  J.apps.forEach(a => { const s = stage(a); c[s]++; });
  const funnel = `<p class="funnel"><b>${J.apps.length}</b> applied &middot; <b>${c.wait}</b> waiting &middot; <b>${c.none}</b> no answer &middot; <b>${c.Rejected}</b> rejected &middot; <b>${c.Interview}</b> interview &middot; <b>${c.Offer}</b> offer</p>`;
  const oldNote = old.length ? `<p class="small">${old.length} older application${old.length === 1 ? " is" : "s are"} hidden (rejected, or no answer for over ${STALE_DAYS} days). They still count in the stats.
    <button type="button" class="ghost mini" id="jobShowOld">${showOld ? "Hide them" : "Show them"}</button></p>` : "";
  el.innerHTML = funnel + (rows.length || showOld ? appTable(showOld ? sorted : rows) : '<p class="empty">Nothing open right now. Time to send a new one.</p>') + oldNote;
}
let showOld = false;
document.addEventListener("click", e => { if (e.target.id === "jobShowOld") { showOld = !showOld; renderAll(); } });
function appTable(rows) {
  return `<div class="tablewrap"><table class="jobs">
    <thead><tr><th>Date</th><th>Company</th><th>Job</th><th>Resume sent</th><th>Status</th><th>Notes</th><th></th></tr></thead>
    <tbody>${rows.map(a => `<tr>
      <td>${nice(a.date)}<div class="small">${esc(a.source || "")}</div></td>
      <td><strong>${esc(a.company)}</strong></td>
      <td>${a.link ? `<a href="${esc(a.link)}" target="_blank" rel="noopener">${esc(a.role)}</a>` : esc(a.role)}
        ${a.jobText ? `<details class="jt"><summary>Job text</summary><p>${esc(a.jobText)}</p></details>` : ""}</td>
      <td class="small">${esc(a.resume || "")}</td>
      <td><select data-status="${a.id}" aria-label="Status for ${esc(a.company)}" class="st ${esc((a.status || "Applied").replace(" ", ""))}">${STATUSES.map(s => `<option${s === a.status ? " selected" : ""}>${s}</option>`).join("")}</select>
        ${a.statusDate && a.status !== "Applied" ? `<div class="small">since ${nice(a.statusDate)}</div>` : ""}</td>
      <td class="small">${esc(a.notes || "")}</td>
      <td><button type="button" class="ghost mini" data-del="${a.id}" aria-label="Delete ${esc(a.company)}">Delete</button></td>
    </tr>`).join("")}</tbody></table></div>`;
}
document.addEventListener("change", e => {
  const s = e.target.closest("[data-status]"); if (!s) return;
  const a = J.apps.find(x => x.id === +s.dataset.status); if (a) { a.status = s.value; a.statusDate = todayS; save(); renderAll(); }
});
document.addEventListener("click", e => {
  const d = e.target.closest("[data-del]"); if (!d) return;
  if (d.dataset.sure) { J.apps = J.apps.filter(x => x.id !== +d.dataset.del); save(); renderAll(); return; }
  d.dataset.sure = "1"; d.textContent = "Sure?";
  setTimeout(() => { if (d.isConnected) { delete d.dataset.sure; d.textContent = "Delete"; } }, 3000);
});

// ---------- add from a file (merges, never deletes; updates ratings of jobs already saved) ----------
document.addEventListener("change", async e => {
  if (e.target.id !== "jobImport") return;
  const f = e.target.files[0]; if (!f) return;
  const msg = $("jobImportMsg");
  try {
    const d = JSON.parse(await f.text());
    const src = d.jobs && typeof d.jobs === "object" ? d.jobs : d;
    if (!Array.isArray(src.apps) && !Array.isArray(src.todo)) throw 0;
    const list = Array.isArray(src.apps) ? src.apps : [], todo = Array.isArray(src.todo) ? src.todo : [];
    const key = a => `${a.date}|${a.company}|${a.role}`.toLowerCase();
    const have = new Set(J.apps.map(key));
    let added = 0, addedT = 0, updated = 0;
    list.forEach((a, i) => {
      if (!a || !/^\d{4}-\d{2}-\d{2}$/.test(a.date || "") || !a.company || !a.role || have.has(key(a))) return;
      J.apps.push({ id: Date.now() + i, date: a.date, company: String(a.company), role: String(a.role), link: safeUrl(a.link),
                    source: String(a.source || "Other"), resume: String(a.resume || ""), jobText: String(a.jobText || ""),
                    notes: String(a.notes || ""), status: STATUSES.includes(a.status) ? a.status : "Applied",
                    statusDate: /^\d{4}-\d{2}-\d{2}$/.test(a.statusDate || "") ? a.statusDate : a.date });
      have.add(key(a)); added++;
    });
    const tkey = t => `${t.company}|${t.role}`.toLowerCase();
    const appliedKeys = new Set(J.apps.map(tkey));
    todo.forEach((t, i) => {
      if (!t || !t.company || !t.role || appliedKeys.has(tkey(t))) return;
      const clean = { company: String(t.company), role: String(t.role), link: safeUrl(t.link), location: String(t.location || ""),
                      source: String(t.source || ""), notes: String(t.notes || ""), resume: String(t.resume || ""),
                      learn: clamp(t.learn), loc: clamp(t.loc), learnWhy: String(t.learnWhy || ""), locWhy: String(t.locWhy || ""),
                      chance: clamp(t.chance), chanceWhy: String(t.chanceWhy || ""),
                      checked: /^\d{4}-\d{2}-\d{2}$|^unknown$/.test(t.checked || "") ? t.checked : "" };
      const old = J.todo.find(x => tkey(x) === tkey(t));
      if (old) { Object.assign(old, clean); updated++; }
      else { J.todo.push(Object.assign({ id: Date.now() + 1000 + i }, clean)); addedT++; }
    });
    save(); renderAll();
    const parts = [];
    if (added) parts.push(`${added} application${added > 1 ? "s" : ""}`);
    if (addedT) parts.push(`${addedT} open job${addedT > 1 ? "s" : ""}`);
    msg.textContent = ((parts.length ? `Added ${parts.join(" and ")}. ` : "") + (updated ? `Updated ${updated} saved job${updated > 1 ? "s" : ""}.` : "")) || "Nothing new in that file.";
  } catch (err) { msg.textContent = "That file doesn't have jobs in it."; }
  e.target.value = "";
});

const listeners = [];
function renderAll() { renderPage(); markLow(); listeners.forEach(f => f()); }
window.JOBS = {
  stars, esc, pickTag, PICKS, nextMode, key: JKEY, GOAL, PER_DAY, needBy, isGood, goodLeft, lowStock, get: () => J, ranked, thisWeek, leftToday, appsBy, weekStartOf,
  onChange: f => listeners.push(f),
  set: d => { J = { apps: Array.isArray(d && d.apps) ? d.apps : [], todo: Array.isArray(d && d.todo) ? d.todo : [] }; save(); }
};
renderAll();
}
