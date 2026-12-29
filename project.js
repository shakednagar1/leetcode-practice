// The project you're building to get a job: your own task list with urgency, notes and progress.
// Shared by index.html (Today shows the most urgent task) and project.html (the full page).
// Saved only in this browser, under its own key.
{
const PKEY = "project-v1";
const URG = { 3: "Urgent", 2: "Soon", 1: "Later" };
const iso = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const parse = s => { const [y,m,d] = s.split("-").map(Number); return new Date(y, m-1, d); };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate()+n); return x; };
const now = new Date();
const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
const todayS = iso(today);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
const safeUrl = u => /^https?:\/\//i.test(u || "") ? u : "";
const $ = id => document.getElementById(id);
const nice = s => parse(s).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

let Pj;
try { Pj = JSON.parse(localStorage.getItem(PKEY)); } catch (e) { Pj = null; }
if (!Pj || !Array.isArray(Pj.tasks)) {
  Pj = { start: todayS, name: "", repo: "", tasks: [
    { id: uid(), title: "Research and decide on a project", urg: 3, created: todayS, done: null, note: "" } ] };
}
const save = () => { try { localStorage.setItem(PKEY, JSON.stringify(Pj)); } catch (e) {} };
save();
const listeners = [];
const changed = () => { save(); listeners.forEach(f => f()); };

const open = () => Pj.tasks.filter(t => !t.done);
const doneList = () => Pj.tasks.filter(t => t.done).sort((a, b) => (a.done < b.done ? 1 : a.done > b.done ? -1 : 0));
// most urgent first, then the order you put them in
const ordered = () => open().map((t, i) => [t, i]).sort((a, b) => b[0].urg - a[0].urg || a[1] - b[1]).map(x => x[0]);
const next = () => ordered()[0] || null;
// a day counts for the project if you finished a task, worked on one ("not done yet"), or added new ones that day
const workedOn = dS => Pj.tasks.some(t => t.done === dS || (t.worked || []).includes(dS) || t.created === dS && dS !== Pj.start);
const workedToday = t => t.done === todayS || (t.worked || []).includes(todayS);
const doneOn = dS => Pj.tasks.filter(t => t.done === dS).length;
function streak() {
  let c = 0, d = today;
  if (!workedOn(todayS)) d = addDays(d, -1);
  while (iso(d) >= Pj.start && workedOn(iso(d))) { c++; d = addDays(d, -1); }
  return c;
}

// ---------- "I did it" dialog, added to whichever page loads this ----------
document.body.insertAdjacentHTML("beforeend", `
<dialog id="pjDlg">
  <form method="dialog" id="pjForm">
    <h3 id="pjTitle">Done</h3>
    <label for="pjNote">What did you learn? <span class="small">(a sentence or two you could say in an interview)</span></label>
    <textarea id="pjNote" rows="4" placeholder="e.g. Map-matching snaps noisy GPS points to the nearest road using a hidden Markov model"></textarea>
    <p class="small" style="margin:0">Next, add the steps that come after this one, so tomorrow has a task.</p>
    <label for="pjNext1">Next tasks (optional, up to 3)</label>
    <input id="pjNext1" autocomplete="off" placeholder="1.">
    <input id="pjNext2" autocomplete="off" placeholder="2.">
    <input id="pjNext3" autocomplete="off" placeholder="3.">
    <div class="row end">
      <button type="button" class="ghost" id="pjCancel">Cancel</button>
      <button type="submit">Save</button>
    </div>
  </form>
</dialog>`);
const dlg = $("pjDlg");
let current = null;
function finish(id) {
  current = Pj.tasks.find(t => t.id === id); if (!current) return;
  $("pjTitle").textContent = `Done: ${current.title}`;
  $("pjNote").value = current.note || "";
  ["pjNext1", "pjNext2", "pjNext3"].forEach(i => $(i).value = "");
  dlg.showModal();
}
$("pjCancel").addEventListener("click", () => dlg.close());
$("pjForm").addEventListener("submit", () => {
  if (!current) return;
  current.done = todayS; current.note = $("pjNote").value.trim();
  addTasks(["pjNext1", "pjNext2", "pjNext3"].map(i => $(i).value), 2);
  current = null; changed();
});
function addTasks(titles, urg) {
  titles.map(s => s.trim()).filter(Boolean).forEach(title => Pj.tasks.push({ id: uid(), title, urg: urg || 2, created: todayS, done: null, note: "" }));
}
document.addEventListener("click", e => {
  const b = e.target.closest("[data-pjdone]"); if (b) finish(b.dataset.pjdone);
  const w = e.target.closest("[data-pjwork]");
  if (w) { const t = Pj.tasks.find(x => x.id === w.dataset.pjwork);
    if (t) { t.worked = t.worked || []; if (!t.worked.includes(todayS)) t.worked.push(todayS); changed(); } }
});

// ---------- the Project page ----------
function renderPage() {
  const all = Pj.tasks.length, d = doneList().length, pct = all ? Math.round(d / all * 100) : 0;
  $("pjHead").textContent = Pj.name ? Pj.name : "No project chosen yet";
  $("pjBar").style.width = pct + "%";
  $("pjProg").textContent = `${d} of ${all} tasks done · ${streak()} day project streak`;
  $("pjName").value = Pj.name || ""; $("pjRepo").value = Pj.repo || "";
  const r = safeUrl(Pj.repo);
  $("pjRepoLink").innerHTML = r ? `<a href="${esc(r)}" target="_blank" rel="noopener">Open the repo</a>` : "";

  const list = ordered();
  $("pjOpen").innerHTML = list.length ? list.map((t, i) => `<li data-id="${t.id}">
      <div class="pjmain"><input class="pjt" value="${esc(t.title)}" aria-label="Task">
        <div class="small">Added ${nice(t.created)}${(t.worked || []).length ? ` · worked on it ${t.worked.length} day${t.worked.length > 1 ? "s" : ""}` : ""}${i === 0 ? ' · <b>on Today</b>' : ""}</div></div>
      <select class="pju" aria-label="Urgency">${[3, 2, 1].map(u => `<option value="${u}"${t.urg === u ? " selected" : ""}>${URG[u]}</option>`).join("")}</select>
      <div class="row pjbtns">
        <button type="button" class="ghost mini" data-mv="-1" aria-label="Move up">↑</button>
        <button type="button" class="ghost mini" data-mv="1" aria-label="Move down">↓</button>
        <button type="button" class="mini" data-pjdone="${t.id}">I did it</button>
        <button type="button" class="ghost mini" data-del aria-label="Delete task">✕</button>
      </div></li>`).join("")
    : `<li class="empty">No tasks left. Add your next 1–3 steps below.</li>`;

  const dl = doneList();
  $("pjDone").innerHTML = dl.length ? dl.map(t => `<li><div><strong>${esc(t.title)}</strong> <span class="small">${nice(t.done)}</span>
      ${t.note ? `<p>${esc(t.note)}</p>` : '<p class="small">No note</p>'}</div>
      <button type="button" class="ghost mini" data-undo="${t.id}">Undo</button></li>`).join("")
    : `<li class="empty">Nothing done yet. Your notes on what you learned will collect here.</li>`;
}
if ($("pjOpen")) {
  renderPage();
  listeners.push(renderPage);
  $("pjAdd").addEventListener("submit", e => {
    e.preventDefault();
    addTasks(["pjA1", "pjA2", "pjA3"].map(i => $(i).value), +$("pjAU").value);
    ["pjA1", "pjA2", "pjA3"].forEach(i => $(i).value = "");
    changed();
  });
  $("pjInfo").addEventListener("submit", e => e.preventDefault());
  $("pjInfo").addEventListener("change", () => { Pj.name = $("pjName").value.trim(); Pj.repo = $("pjRepo").value.trim(); changed(); });
  $("pjOpen").addEventListener("change", e => {
    const li = e.target.closest("li[data-id]"); if (!li) return;
    const t = Pj.tasks.find(x => x.id === li.dataset.id); if (!t) return;
    if (e.target.classList.contains("pjt")) { const v = e.target.value.trim(); if (v) t.title = v; }
    if (e.target.classList.contains("pju")) t.urg = +e.target.value;
    changed();
  });
  $("pjOpen").addEventListener("click", e => {
    const li = e.target.closest("li[data-id]"); if (!li) return;
    const id = li.dataset.id, t = Pj.tasks.find(x => x.id === id);
    if (e.target.closest("[data-del]")) { if (confirmDel(t)) { Pj.tasks = Pj.tasks.filter(x => x.id !== id); changed(); } return; }
    const mv = e.target.closest("[data-mv]"); if (!mv) return;
    // move within the same urgency, by swapping places in the stored list
    const same = ordered().filter(x => x.urg === t.urg), k = same.indexOf(t), other = same[k + +mv.dataset.mv];
    if (!other) return;
    const a = Pj.tasks.indexOf(t), b = Pj.tasks.indexOf(other);
    [Pj.tasks[a], Pj.tasks[b]] = [Pj.tasks[b], Pj.tasks[a]];
    changed();
  });
  $("pjDone").addEventListener("click", e => {
    const b = e.target.closest("[data-undo]"); if (!b) return;
    const t = Pj.tasks.find(x => x.id === b.dataset.undo); if (t) { t.done = null; changed(); }
  });
}
// deleting needs a second click on the same button (no browser pop-ups)
const armed = {};
function confirmDel(t) {
  if (armed[t.id] && Date.now() - armed[t.id] < 4000) return true;
  armed[t.id] = Date.now();
  const btn = document.querySelector(`li[data-id="${t.id}"] [data-del]`);
  if (btn) { btn.textContent = "Delete?"; setTimeout(() => { if (btn.isConnected) btn.textContent = "✕"; }, 4000); }
  return false;
}

window.PJ = { get: () => Pj, next, open, workedOn, workedToday, doneOn, streak, URG, onChange: f => listeners.push(f), start: () => Pj.start };
}
