// Job applications: shared by index.html (the "I applied" box) and jobs.html (the full list).
// Saved only in this browser, under its own key, so it never mixes with the LeetCode data.
{
const JKEY = "job-apps-v1";
const GOAL = 5;                       // one a day, Sunday to Thursday
const STATUSES = ["Applied", "Interview", "Rejected", "Offer", "No answer"];
const SOURCES = ["LinkedIn", "Company site", "A friend", "Job board", "University", "Other"];

const iso = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const parse = s => { const [y,m,d] = s.split("-").map(Number); return new Date(y, m-1, d); };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate()+n); return x; };
const now = new Date();
const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
const todayS = iso(today);
const dow = today.getDay();
const weekStartOf = s => iso(addDays(parse(s), -parse(s).getDay()));
const weekS = iso(addDays(today, -dow));

let J;
try { J = JSON.parse(localStorage.getItem(JKEY)) || { apps: [] }; } catch (e) { J = { apps: [] }; }
if (!Array.isArray(J.apps)) J.apps = [];
const save = () => { try { localStorage.setItem(JKEY, JSON.stringify(J)); } catch (e) {} };

const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
const safeUrl = u => /^https?:\/\//i.test(u || "") ? u : "";
const $ = id => document.getElementById(id);
const nice = s => parse(s).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });

const thisWeek = () => J.apps.filter(a => weekStartOf(a.date) === weekS).length;
// Same rule as LeetCode: 1 a day Sunday to Thursday, doing one early counts.
function leftToday() {
  if (dow >= 5) return 0;
  return Math.max(0, Math.min(GOAL, dow + 1) - thisWeek());
}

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
    <label for="jNotes">Notes (optional)</label>
    <textarea id="jNotes" rows="2" placeholder="e.g. sent the English resume, recruiter name"></textarea>
    <div class="row end">
      <button type="button" class="ghost" id="jobCancel">Cancel</button>
      <button type="submit">Save</button>
    </div>
  </form>
</dialog>`);
const dlg = $("jobDlg");
function openForm() {
  ["jCompany", "jRole", "jLink", "jNotes"].forEach(id => $(id).value = "");
  $("jSource").selectedIndex = 0;
  $("jobSub").textContent = `Saved with today's date (${nice(todayS)}).`;
  if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "");
  $("jCompany").focus();
}
$("jobCancel").onclick = () => dlg.close();
$("jobForm").onsubmit = e => {
  const company = $("jCompany").value.trim(), role = $("jRole").value.trim();
  if (!company || !role) { e.preventDefault(); $("jobSub").textContent = "Please fill in the company and the job title."; return; }
  J.apps.push({ id: Date.now(), date: todayS, company, role, link: safeUrl($("jLink").value.trim()),
                source: $("jSource").value, notes: $("jNotes").value.trim(), status: "Applied" });
  save(); renderAll();
};
document.addEventListener("click", e => { if (e.target.closest("[data-applied]")) openForm(); });

// ---------- main page box ----------
function renderBox() {
  const el = $("jobBox"); if (!el) return;
  const n = thisWeek(), left = leftToday(), weekend = dow >= 5;
  const msg = weekend
    ? (n >= GOAL ? "You hit 5 this week. Rest." : "Weekend. Nothing required, but you can still log one.")
    : left > 1 ? `Send one today. You are ${left - 1} behind this week.` : left > 0 ? "Send one job application today." : "Done for today.";
  el.innerHTML = `<div class="jobbox ${left > 0 ? "" : "ok"}">
    <div><h3>Job application today</h3>
      <p class="small" style="margin:0">${msg} <strong>${n} of ${GOAL} this week.</strong> <a href="jobs.html">See all applications</a></p>
      <div class="dots" aria-hidden="true">${Array.from({ length: GOAL }, (_, i) => `<i class="${i < n ? "on" : ""}"></i>`).join("")}</div></div>
    <button type="button" data-applied>I applied</button></div>`;
}

// ---------- jobs page ----------
function renderPage() {
  const el = $("jobList"); if (!el) return;
  $("jobWeek").textContent = `${thisWeek()} of ${GOAL} this week`;
  $("jobTotal").textContent = `${J.apps.length} application${J.apps.length === 1 ? "" : "s"} in total`;
  // weeks, newest first, from the first application to this week
  const weeks = {};
  J.apps.forEach(a => { const w = weekStartOf(a.date); weeks[w] = (weeks[w] || 0) + 1; });
  weeks[weekS] = weeks[weekS] || 0;
  $("jobWeeks").innerHTML = Object.keys(weeks).sort().reverse().map(w => {
    const c = weeks[w];
    return `<li class="${c >= GOAL ? "hit" : ""}"><span class="day">Week of ${nice(w)}${w === weekS ? " (this week)" : ""}</span><b>${c} / ${GOAL}</b>${c >= GOAL ? " ✓" : ""}</li>`;
  }).join("");
  if (!J.apps.length) { el.innerHTML = '<p class="empty">No applications yet. Click "I applied" after you send one.</p>'; return; }
  const rows = [...J.apps].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.id - a.id));
  el.innerHTML = `<div class="tablewrap"><table class="jobs">
    <thead><tr><th>Date</th><th>Company</th><th>Job</th><th>Found on</th><th>Status</th><th>Notes</th><th></th></tr></thead>
    <tbody>${rows.map(a => `<tr>
      <td>${nice(a.date)}</td>
      <td><strong>${esc(a.company)}</strong></td>
      <td>${a.link ? `<a href="${esc(a.link)}" target="_blank" rel="noopener">${esc(a.role)}</a>` : esc(a.role)}</td>
      <td>${esc(a.source || "")}</td>
      <td><select data-status="${a.id}" aria-label="Status for ${esc(a.company)}" class="st ${esc((a.status || "Applied").replace(" ", ""))}">${STATUSES.map(s => `<option${s === a.status ? " selected" : ""}>${s}</option>`).join("")}</select></td>
      <td class="small">${esc(a.notes || "")}</td>
      <td><button type="button" class="ghost mini" data-del="${a.id}" aria-label="Delete ${esc(a.company)}">Delete</button></td>
    </tr>`).join("")}</tbody></table></div>`;
}
document.addEventListener("change", e => {
  const s = e.target.closest("[data-status]"); if (!s) return;
  const a = J.apps.find(x => x.id === +s.dataset.status); if (a) { a.status = s.value; save(); renderAll(); }
});
document.addEventListener("click", e => {
  const d = e.target.closest("[data-del]"); if (!d) return;
  if (d.dataset.sure) { J.apps = J.apps.filter(x => x.id !== +d.dataset.del); save(); renderAll(); return; }
  d.dataset.sure = "1"; d.textContent = "Sure?";
  setTimeout(() => { if (d.isConnected) { delete d.dataset.sure; d.textContent = "Delete"; } }, 3000);
});

// add applications from a file (merges, never deletes)
document.addEventListener("change", async e => {
  if (e.target.id !== "jobImport") return;
  const f = e.target.files[0]; if (!f) return;
  const msg = $("jobImportMsg");
  try {
    const d = JSON.parse(await f.text());
    const list = Array.isArray(d.apps) ? d.apps : d.jobs && Array.isArray(d.jobs.apps) ? d.jobs.apps : null;
    if (!list) throw 0;
    const key = a => `${a.date}|${a.company}|${a.role}`.toLowerCase();
    const have = new Set(J.apps.map(key));
    let added = 0;
    list.forEach((a, i) => {
      if (!a || !/^\d{4}-\d{2}-\d{2}$/.test(a.date || "") || !a.company || !a.role || have.has(key(a))) return;
      J.apps.push({ id: Date.now() + i, date: a.date, company: String(a.company), role: String(a.role), link: safeUrl(a.link),
                    source: String(a.source || "Other"), notes: String(a.notes || ""), status: STATUSES.includes(a.status) ? a.status : "Applied" });
      have.add(key(a)); added++;
    });
    save(); renderAll();
    msg.textContent = added ? `Added ${added} application${added > 1 ? "s" : ""}.` : "Nothing new in that file.";
  } catch (err) { msg.textContent = "That file doesn't have applications in it."; }
  e.target.value = "";
});

function renderAll() { renderBox(); renderPage(); }
window.JOBS = { key: JKEY, get: () => J, set: d => { J = { apps: Array.isArray(d && d.apps) ? d.apps : [] }; save(); } };
renderAll();
}
