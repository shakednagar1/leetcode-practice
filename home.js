// The Today page: what to do today, this week, and the streak.
{
const LC = window.LC, JB = window.JOBS;
const HKEY = "today-v1";
const GOALS = [3, 7, 14, 30, 60, 100, 150, 200, 365];
const DAYS = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
const iso = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const parse = s => { const [y,m,d] = s.split("-").map(Number); return new Date(y, m-1, d); };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate()+n); return x; };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
const $ = id => document.getElementById(id);
const { today, todayS, dow, weekS } = LC;

let H;
try { H = JSON.parse(localStorage.getItem(HKEY)) || {}; } catch (e) { H = {}; }
if (!H.start) { H.start = todayS; try { localStorage.setItem(HKEY, JSON.stringify(H)); } catch (e) {} }   // the streak counts from the first day you opened this page

// ---------- did a day count? ----------
function dayOK(dS) {
  const S = LC.S(), d = parse(dS), dw = d.getDay(), wS = iso(addDays(d, -dw));
  if (dw <= 4) {
    const W = S.weeks[wS]; if (!W) return false;
    const doneBy = W.list.filter(n => { const a = S.attempts.find(x => x.num === n && !x.redo); return a && a.date <= dS; }).length;
    const need = Math.min(W.list.length, 2 * Math.max(0, dw - W.startDow + 1));
    return doneBy >= need && JB.appsBy(wS, dS) >= Math.min(JB.GOAL, dw + 1);
  }
  const list = ((S.weekends2 || {})[wS] || []).concat((S.reviews || {})[wS] || []);
  if (!list.length) return true;
  const done = n => S.attempts.some(a => a.num === n && a.redo && a.date >= wS && a.date <= dS);
  return dw === 5 ? list.some(done) : list.every(done);
}
function streak() {
  let c = 0, d = today;
  if (!dayOK(todayS)) d = addDays(today, -1);
  while (iso(d) >= H.start && dayOK(iso(d))) { c++; d = addDays(d, -1); }
  let best = 0, run = 0;
  for (let x = parse(H.start); iso(x) <= todayS; x = addDays(x, 1)) { run = dayOK(iso(x)) ? run + 1 : 0; best = Math.max(best, run); }
  return { c, best: Math.max(best, c) };
}

function render() {
  if (LC.isWeekend) { LC.weekendList(); LC.reviewList(); }   // make sure this weekend's redo list is saved before counting
  const S = LC.S();
  $("dateline").textContent = `${DAYS[dow]}, ${today.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}`;

  // streak bar
  const { c, best } = streak();
  const next = GOALS.find(g => g > c) || c + 100, prev = [...GOALS].reverse().find(g => g <= c) || 0;
  $("streak").innerHTML = `
    <div class="streakhead"><span class="fire" aria-hidden="true">🔥</span><b>${c}</b><span>day${c === 1 ? "" : "s"} streak</span>
      <span class="next">Next goal: <strong>${next} days</strong></span></div>
    <div class="sbar" role="progressbar" aria-valuemin="0" aria-valuemax="${next}" aria-valuenow="${c}" aria-label="Streak ${c} of ${next} days">
      <span style="width:${Math.max(c ? 6 : 0, c / next * 100)}%"></span><em>${c} / ${next}</em></div>
    <p class="small">${dayOK(todayS) ? "Today counts. ✓" : "Finish today's list to keep it going."} ${next - c} more day${next - c === 1 ? "" : "s"} to ${next}. Best streak: ${best}.</p>`;
  $("goals").innerHTML = GOALS.map(g => `<div class="goal ${best >= g ? "won" : g === next ? "now" : ""}"><b>${g}</b><span>days</span>${best >= g ? "<i>✓</i>" : ""}</div>`).join("");

  // today's tasks
  const tasks = [];
  let cards = [];
  if (!LC.isWeekend) {
    const { todo, doneToday } = LC.todayList();
    doneToday.forEach(n => tasks.push({ done: true, html: `LeetCode: <strong>${esc(LC.byNum[n].name)}</strong>` }));
    todo.forEach(n => { const p = LC.byNum[n];
      tasks.push({ html: `LeetCode: <a href="${LC.url(p)}" target="_blank" rel="noopener"><strong>${esc(p.name)}</strong></a> <span class="small ${p.diff}">${p.diff}</span>
        <div class="small">Open its card below, solve it, then click "I finished it" to rate it.</div>` }); });
    cards = todo.map(n => LC.card(LC.byNum[n], "new"));
    if (!todo.length && !doneToday.length) tasks.push({ done: true, html: "LeetCode: you're ahead, nothing left for today" });
    const left = JB.leftToday();
    if (left > 0) {
      const top = JB.ranked()[0];
      tasks.push({ html: `Send ${left > 1 ? `${left} job applications <span class="small warn">(you're ${left - 1} behind this week)</span>` : "1 job application"}
        ${top ? `<div class="small">Best open job: <a href="${esc(top.link)}" target="_blank" rel="noopener"><strong>${esc(top.company)}</strong>, ${esc(top.role)}</a></div>` : '<div class="small">Find one and add it on the <a href="jobs.html">Jobs page</a>.</div>'}
        <div class="row" style="margin-top:6px"><button type="button" class="mini" data-applied="${top ? top.id : ""}">I applied</button><a class="small" href="#top5">Or pick from the top 5 below</a></div>` });
    } else tasks.push({ done: true, html: `Job application: done (${JB.thisWeek()} of ${JB.GOAL} this week)` });
  } else {
    const all = LC.weekendList().map(n => [n, "Redo"]).concat(LC.reviewList().map(n => [n, "Memory check"]));
    all.forEach(([n, kind]) => { const p = LC.byNum[n], done = LC.redoneOn(n, weekS);
      tasks.push({ done, html: `${kind}: <a href="${LC.url(p)}" target="_blank" rel="noopener"><strong>${esc(p.name)}</strong></a>
        ${done ? "" : '<div class="small">Solve it from zero, then click "I finished it" on its card below.</div>'}` }); });
    cards = all.filter(([n]) => !LC.redoneOn(n, weekS)).map(([n, kind]) => LC.card(LC.byNum[n], kind === "Redo" ? "redo" : "review"));
    if (JB.thisWeek() < JB.GOAL) { const top = JB.ranked()[0];
      tasks.push({ optional: true, html: `Optional: send a job application (${JB.thisWeek()} of ${JB.GOAL} this week)${top ? `. Best one: <a href="${esc(top.link)}" target="_blank" rel="noopener"><strong>${esc(top.company)}</strong>, ${esc(top.role)}</a>` : ""}
        <div class="row" style="margin-top:6px"><button type="button" class="mini" data-applied="${top ? top.id : ""}">I applied</button>${top ? '<a class="small" href="#top5">Or pick from the top 5 below</a>' : ""}</div>` }); }
    if (!all.length) tasks.push({ done: true, html: "Free weekend: no redos. Rest, see you Sunday." });
  }
  const leftN = tasks.filter(t => !t.done && !t.optional).length;
  $("todoTitle").textContent = leftN ? "To do today" : "All done for today 🎉";
  $("todoLead").textContent = leftN ? `${leftN} thing${leftN > 1 ? "s" : ""} left.` + (LC.isWeekend ? " Weekend redos keep your streak going." : "") : "Your streak is safe. See you tomorrow.";
  $("tasks").innerHTML = tasks.map(t => `<li class="${t.done ? "done" : t.optional ? "opt" : ""}"><span class="ck" aria-hidden="true">${t.done ? "✓" : ""}</span><div>${t.html}</div></li>`).join("");
  document.title = leftN ? `${leftN} left today` : "Done for today";

  $("cards").innerHTML = cards.join("");

  // the rest of this week's problems: work ahead on weekdays, catch up on the weekend
  const W = LC.W;
  const shown = LC.isWeekend ? [] : LC.todayList().todo;
  const rest = W.list.filter(n => !LC.isDone(n) && !shown.includes(n));
  $("more").innerHTML = rest.length ? `<details class="more"${LC.isWeekend ? " open" : ""}>
    <summary><h3>${LC.isWeekend ? `Not finished this week (${rest.length})` : `Work ahead: the rest of this week (${rest.length})`}</h3></summary>
    <p class="small">${LC.isWeekend ? "Optional. Finish them now and they count for this week." : "Optional. Doing one early counts, so you won't need to do it on its day."}</p>
    <div class="cards">${rest.map(n => LC.card(LC.byNum[n], "new")).join("")}</div></details>` : "";

  // top 5 jobs to apply to
  const top = JB.ranked().slice(0, JB.GOAL);
  $("top5").innerHTML = top.length ? `<h3 style="margin-top:28px">Top 5 jobs to apply to</h3>
    <p class="small">Sorted by learn and grow (counts double), then location. <a href="jobs.html">All open jobs</a></p>
    <ol class="top5">${top.map(t => `<li><div><a href="${esc(t.link)}" target="_blank" rel="noopener"><strong>${esc(t.company)}</strong>, ${esc(t.role)}</a>
      <div class="small">${esc(t.location || "")}${t.checked === "unknown" ? ' · <span class="warn">couldn\'t check if it\'s open</span>' : ""}</div>
      <div class="small">Learn ${JB.stars(t.learn)} Location ${JB.stars(t.loc)}</div></div>
      <button type="button" class="mini" data-applied="${t.id}">I applied</button></li>`).join("")}</ol>`
    : `<h3 style="margin-top:28px">Top 5 jobs to apply to</h3>
    <p class="empty">No jobs saved in this browser yet. Go to the <a href="jobs.html#jobImport">Jobs page</a>, scroll to "Add from a file" and pick my-applications.json from Documents\\projects. Then your top 5 shows up here.</p>`;

  // this week
  $("days").innerHTML = DAYS.map((name, i) => {
    const dS = iso(addDays(parse(weekS), i)), past = dS < todayS, isToday = dS === todayS;
    const lc = S.attempts.filter(a => a.date === dS && (i <= 4 ? !a.redo : a.redo)).length;
    const jobs = JB.get().apps.filter(a => a.date === dS).length;
    const ok = dS >= H.start && dS <= todayS && dayOK(dS);
    const state = ok ? "ok" : isToday ? "now" : past ? (dS < H.start ? "before" : "miss") : "later";
    const label = ok ? "✓ counted" : isToday ? "today" : past ? (dS < H.start ? "before the streak" : "missed") : "";
    return `<li class="${state}"><span class="day">${name}</span>
      <span>${i <= 4 ? `LeetCode ${lc}` : `Redos ${lc}`}</span>${i <= 4 ? `<span>Jobs ${jobs}</span>` : ""}
      <span class="st">${label}</span></li>`;
  }).join("");
}
JB.onChange(render);
LC.onRated(render);
render();
}
