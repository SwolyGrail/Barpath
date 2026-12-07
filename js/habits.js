/* Barpath habits: streak freezes, missed workouts, stalls, goals, Monday recap, block review,
   weekly ring, readiness check-in, calendar reminders, app badge, install prompt. */
(function () {
  "use strict";
  var BP = window.BP, $ = BP.$, esc = BP.esc, ic = BP.ic, R = BP.routes;
  var ymd = BP.ymd, mondayOf = BP.mondayOf, addDays = BP.addDays, parseYmd = BP.parseYmd;
  function S() { return BP.S; }
  function G() { var g = BP.S.game; g.frozen = g.frozen || {}; return g; }
  function weekTarget() { return BP.S.plan ? Math.max(1, BP.planDays().length) : 1; }
  function weekSessions(k) { return BP.S.sessions.filter(function (s) { return ymd(mondayOf(parseYmd(s.date))) === k; }).length; }

  /* ---------- streaks with freezes ---------- */
  /* Walk finished weeks once. A short week uses a freeze if you have one (and a streak to protect).
     Every 4 straight full weeks earns a freeze (max 3). */
  BP.processWeeks = function () {
    var g = G(), cur = mondayOf(new Date()), first = BP.S.sessions.length ? mondayOf(parseYmd(BP.S.sessions.reduce(function (m, s) { return s.date < m ? s.date : m; }, "9999"))) : cur;
    var w = g.lastWeek ? addDays(parseYmd(g.lastWeek), 7) : first, events = [];
    for (var guard = 0; w < cur && guard < 600; guard++, w = addDays(w, 7)) {
      var k = ymd(w), ok = weekSessions(k) >= weekTarget();
      if (!ok && (g.run || 0) > 0 && g.freezes > 0) { g.freezes--; g.frozen[k] = 1; ok = true; events.push({ type: "used", week: k }); }
      if (ok) { g.run = (g.run || 0) + 1; if (!g.frozen[k] && g.run % 4 === 0 && g.freezes < 3) { g.freezes++; events.push({ type: "earned", week: k }); } }
      else g.run = 0;
      g.lastWeek = k;
    }
    if (events.length) { g.events = events; BP.save(); }
    return events;
  };
  BP.weekStreak = function () {
    var g = G(), t = weekTarget(), m = mondayOf(new Date()), n = weekSessions(ymd(m)) >= t ? 1 : 0;
    for (var i = 1; i < 520; i++) { var k = ymd(addDays(m, -7 * i)); if (weekSessions(k) >= t || g.frozen[k]) n++; else break; }
    return n;
  };

  /* ---------- missed workouts (never miss twice) ---------- */
  BP.missed = function () {
    var plan = BP.S.plan; if (!plan) return [];
    var mon = mondayOf(new Date()), wk = ymd(mon), map = BP.weekMap(new Date()), today = new Date(); today.setHours(0, 0, 0, 0);
    var days = BP.planDays(), doneIdx = {}, skips = (plan.skips || {})[wk] || {};
    BP.S.sessions.forEach(function (s) { if (s.planKey === BP.planKey() && parseYmd(s.date) >= mon && s.dayIdx != null) doneIdx[s.dayIdx] = 1; });
    var out = [];
    Object.keys(map).forEach(function (d) {
      d = +d; var date = addDays(mon, (d + 6) % 7);
      if (date < today && !doneIdx[map[d]] && !skips[d] && days[map[d]]) out.push({ dow: d, idx: map[d], name: days[map[d]].name, date: date });
    });
    return out.sort(function (a, b) { return a.date - b.date; });
  };
  BP.skipMissed = function (dow) { var p = BP.S.plan, k = ymd(mondayOf(new Date())); p.skips = p.skips || {}; (p.skips[k] = p.skips[k] || {})[dow] = 1; BP.save(); };

  /* ---------- stalls ---------- */
  BP.stallOf = function (id) {
    var e = BP.ex(id); if (BP.isTimed(e) || e.t === "Cardio") return null;
    var st = (BP.S.stall || {})[id]; if (st && BP.S.sessions.length < st.until) return null;
    var h = BP.exHistory(id); if (h.length < 4) return null;
    var recent = h.slice(-3), prior = h.slice(0, -3);
    var mp = Math.max.apply(null, prior.map(function (x) { return x.e1rm; })), mr = Math.max.apply(null, recent.map(function (x) { return x.e1rm; }));
    if (!(mp > 0) || mr > mp * 1.005) return null;
    return { best: mp, recent: mr, last: h[h.length - 1] };
  };
  BP.snoozeStall = function (id, sessions) { BP.S.stall = BP.S.stall || {}; BP.S.stall[id] = { until: BP.S.sessions.length + sessions }; BP.save(); };

  /* ---------- goals ---------- */
  BP.goalStatus = function (g) {
    var cur = BP.bestE1rm(g.ex) || g.start || 0, now = Date.now(), t0 = new Date(g.startDate).getTime(), t1 = parseYmd(g.by).getTime();
    var frac = Math.max(0, Math.min(1, (now - t0) / Math.max(1, t1 - t0))), span = g.target - g.start;
    var pct = span > 0 ? Math.max(0, Math.min(1, (cur - g.start) / span)) : (cur >= g.target ? 1 : 0);
    var weeksLeft = Math.max(0, (t1 - now) / (7 * 864e5)), perWeek = weeksLeft > 0.5 ? (g.target - cur) / weeksLeft : g.target - cur;
    var expected = g.start + span * frac, done = cur >= g.target - 0.01;
    return { cur: cur, pct: pct, done: done, late: !done && now > t1, onTrack: done || cur >= expected - 0.5, perWeek: perWeek, weeksLeft: weeksLeft };
  };
  BP.checkGoals = function () {
    var hit = [];
    (BP.S.goals || []).forEach(function (g) { if (!g.achieved && BP.goalStatus(g).done) { g.achieved = BP.today(); hit.push(g); } });
    if (hit.length) BP.save();
    return hit;
  };
  function goalRow(g) {
    var st = BP.goalStatus(g), e = BP.ex(g.ex);
    var tag = g.achieved ? '<span class="pill" style="background:var(--good);color:#fff">Done ' + BP.fmtDate(g.achieved) + "</span>" : st.late ? '<span class="pill">Past date</span>' : st.onTrack ? '<span class="pill" style="background:rgba(31,157,107,.14);color:var(--good)">On track</span>' : '<span class="pill amber">Behind</span>';
    return '<button class="card flat" data-goal-edit="' + g.id + '" style="width:100%;text-align:left"><div class="row between"><b>' + esc(e.n) + "</b>" + tag + '</div><div class="row between mono small" style="margin-top:8px"><span>' + BP.fmtW(st.cur) + '</span><span class="muted">→ ' + BP.fmtW(g.target) + " by " + BP.fmtDate(g.by) + '</span></div><div class="wk-prog" style="height:8px;border-radius:4px"><i style="width:' + Math.round(st.pct * 100) + "%;background:" + (g.achieved || st.onTrack ? "var(--good)" : "var(--amber)") + '"></i></div>' +
      (g.achieved ? "" : '<div class="small muted" style="margin-top:6px">' + (st.perWeek > 0 ? "Need +" + BP.fmtW(st.perWeek) + " a week on your estimated 1RM · " + Math.round(st.weeksLeft) + " weeks left" : "Goal reached on paper. Log a set to lock it in.") + "</div>") + "</button>";
  }
  BP.goalRow = goalRow;
  BP.goalSheet = function (exId, editId) {
    var goals = BP.S.goals = BP.S.goals || [], ex0 = editId ? goals.filter(function (g) { return g.id === editId; })[0] : null;
    var st = { ex: ex0 ? ex0.ex : exId || null, target: ex0 ? BP.toDisp(ex0.target) : "", by: ex0 ? ex0.by : ymd(addDays(new Date(), 84)) };
    var lifts = {}; ["barbell-bench-press", "back-squat", "deadlift", "overhead-press"].forEach(function (i) { lifts[i] = 1; });
    BP.S.sessions.forEach(function (s) { s.items.forEach(function (it) { if (it.sets.some(function (x) { return x.w > 0 && !x.warm; })) lifts[it.ex] = 1; }); });
    if (st.ex) lifts[st.ex] = 1;
    function draw() {
      var cur = st.ex ? BP.bestE1rm(st.ex) : 0;
      if (st.ex && !st.target && cur) st.target = Math.round(BP.toDisp(cur) * 1.1 / BP.step()) * BP.step();
      var sh = BP.sheet('<h3 class="d">' + (ex0 ? "Edit goal" : "Set a goal") + '</h3><p class="sub">A target for your estimated 1-rep max. Barpath shows the weekly pace you need.</p>' +
        '<div class="field"><label>Lift</label><div class="chips">' + Object.keys(lifts).slice(0, 14).map(function (i) { return '<button class="chip ' + (st.ex === i ? "on" : "") + '" data-gl="' + i + '">' + esc(BP.ex(i).n) + "</button>"; }).join("") + "</div></div>" +
        (st.ex ? '<p class="small muted" style="margin:10px 0 0">Now: ' + (cur ? BP.fmtW(cur) + " estimated 1RM" : "no data yet. Log it once, or add an estimate in onboarding") + "</p>" : "") +
        '<div class="field-row" style="margin-top:12px"><div class="field"><label>Target (' + BP.unit() + ')</label><input id="glT" inputmode="decimal" value="' + esc(st.target) + '"></div><div class="field"><label>By</label><input id="glB" type="date" value="' + esc(st.by) + '" min="' + BP.today() + '"></div></div>' +
        '<button class="btn" id="glSave" style="margin-top:14px">Save goal</button>' + (ex0 ? '<button class="btn ghost" id="glDel">Delete goal</button>' : ""));
      var sync = function () { st.target = $("#glT").value; st.by = $("#glB").value; };
      BP.$$("[data-gl]", sh).forEach(function (b) { b.onclick = function () { sync(); if (st.ex !== b.getAttribute("data-gl")) st.target = ""; st.ex = b.getAttribute("data-gl"); draw(); }; });
      $("#glSave", sh).onclick = function () {
        sync(); var t = BP.toKg(st.target);
        if (!st.ex || !(t > 0) || !st.by) { BP.toast("Pick a lift, a target and a date."); return; }
        var cur2 = BP.bestE1rm(st.ex) || 0;
        if (ex0) { ex0.ex = st.ex; ex0.target = t; ex0.by = st.by; delete ex0.achieved; }
        else goals.push({ id: "g" + BP.uid(), ex: st.ex, target: t, by: st.by, start: cur2, startDate: new Date().toISOString() });
        BP.checkGoals(); BP.save(); BP.closeSheet(); BP.rerender(); BP.toast("Goal saved.");
      };
      if (ex0) $("#glDel", sh).onclick = function () { BP.S.goals = goals.filter(function (g) { return g !== ex0; }); BP.save(); BP.closeSheet(); BP.rerender(); };
    }
    draw();
  };

  /* ---------- recap + block review ---------- */
  function weekStats(mon) {
    var end = addDays(mon, 7), ss = BP.S.sessions.filter(function (s) { var d = parseYmd(s.date); return d >= mon && d < end; });
    var b = { n: 0, of: 0 }, prs = 0, wins = 0, vol = 0, lifts = {};
    ss.forEach(function (s) { if (s.beat) { b.n += s.beat.n; b.of += s.beat.of; } prs += (s.prs || []).length; wins += (s.wins || []).length; vol += s.volume || 0; s.items.forEach(function (it) { lifts[it.ex] = 1; }); });
    return { n: ss.length, beat: b, prs: prs, wins: wins, vol: vol, lifts: Object.keys(lifts) };
  }
  BP.focusLifts = function () {
    var out = [], seen = {}, add = function (id, why) { if (!seen[id] && out.length < 3) { seen[id] = 1; out.push({ ex: id, why: why }); } };
    var lifts = {}; BP.S.sessions.slice(-12).forEach(function (s) { s.items.forEach(function (it) { lifts[it.ex] = 1; }); });
    Object.keys(lifts).forEach(function (id) { if (BP.stallOf(id)) add(id, "Stalled. Try a reset or a new rep range"); });
    (BP.S.goals || []).forEach(function (g) { if (!g.achieved && !BP.goalStatus(g).onTrack) add(g.ex, "Behind goal pace"); });
    (BP.S.goals || []).forEach(function (g) { if (!g.achieved) add(g.ex, "Goal lift"); });
    if (BP.S.plan) { var d = BP.buildDay(0); if (d) d.items.forEach(function (it) { var e = BP.ex(it.ex); if (e.t === "Compound" && !BP.isTimed(e) && e.t !== "Cardio") add(it.ex, "Beat last week's top set"); }); }
    return out;
  };
  function recapCard() {
    var g = G(), mon = mondayOf(new Date()), k = ymd(mon); if (g.recapSeen === k) return "";
    var prev = weekStats(addDays(mon, -7)); if (!prev.n && !BP.S.plan) return "";
    var before = weekStats(addDays(mon, -14)), t = weekTarget(), dv = before.vol ? Math.round((prev.vol - before.vol) / before.vol * 100) : null;
    var focus = BP.focusLifts();
    var ev = (g.events || []).filter(function (e) { return e.week === ymd(addDays(mon, -7)); });
    var h = '<div class="card" id="recap" style="margin-top:12px"><div class="row between"><div class="eyebrow">Last week</div><button class="small muted" id="recapX">Dismiss</button></div>' +
      '<div class="d" style="font-size:24px;margin:6px 0 10px">' + (prev.n >= t ? "Full week. Nice." : prev.n ? prev.n + " of " + t + " sessions" : "Missed week") + "</div>" +
      '<div class="stats" style="grid-template-columns:repeat(3,1fr)"><div class="stat"><div class="v">' + prev.n + "/" + t + '</div><div class="l">Sessions</div></div><div class="stat"><div class="v">' + (prev.beat.of ? Math.round(prev.beat.n / prev.beat.of * 100) + "%" : "—") + '</div><div class="l">Beat last time</div></div><div class="stat"><div class="v">' + (prev.prs + prev.wins) + '</div><div class="l">PRs + wins</div></div></div>' +
      (dv != null ? '<p class="small muted" style="margin:10px 0 0">Volume ' + (dv >= 0 ? "up " : "down ") + Math.abs(dv) + "% vs the week before.</p>" : "") +
      ev.map(function (e) { return '<p class="small" style="margin:8px 0 0">' + (e.type === "used" ? "❄ A streak freeze saved your streak." : "❄ You earned a streak freeze for 4 full weeks.") + "</p>"; }).join("") +
      (focus.length ? '<div class="eyebrow" style="margin-top:14px">This week\'s focus</div>' + focus.map(function (f) { return '<div class="exline"><b>' + esc(BP.ex(f.ex).n) + '</b><span class="small muted" style="text-align:right">' + esc(f.why) + "</span></div>"; }).join("") : "") + "</div>";
    return h;
  }
  function blockCard() {
    var plan = BP.S.plan; if (!plan || plan.type !== "program") return "";
    var wk = BP.planWeek(); if (wk.block < 2 || wk.wib > 1) return "";
    var key = BP.planKey() + ":" + wk.block, g = G(); if (g.blockSeen === key) return "";
    var start = mondayOf(new Date(plan.startedAt)), bStart = addDays(start, 7 * ((wk.block - 2) * 4 - (plan.weekOffset || 0))), bEnd = addDays(bStart, 28);
    var ss = BP.S.sessions.filter(function (s) { var d = parseYmd(s.date); return d >= bStart && d < bEnd; });
    var mains = {}; BP.planDays().forEach(function (d) { d.slots.forEach(function (sl) { if (sl[0] === "m") mains[sl[1]] = 1; }); });
    var rows = Object.keys(mains).map(function (id) {
      var h = BP.exHistory(id), before = h.filter(function (x) { return parseYmd(x.date) < bStart; }), inB = h.filter(function (x) { var d = parseYmd(x.date); return d >= bStart && d < bEnd; });
      if (!inB.length) return null;
      var a = before.length ? Math.max.apply(null, before.map(function (x) { return x.e1rm; })) : inB[0].e1rm, b = Math.max.apply(null, inB.map(function (x) { return x.e1rm; }));
      return { id: id, a: a, b: b };
    }).filter(Boolean);
    var bt = { n: 0, of: 0 }; ss.forEach(function (s) { if (s.beat) { bt.n += s.beat.n; bt.of += s.beat.of; } });
    var cur = BP.buildDay(0), prevB = BP.buildDay(0, addDays(new Date(), -28)), changed = [];
    BP.planDays().forEach(function (d, i) { var x = BP.buildDay(i), y = BP.buildDay(i, addDays(new Date(), -28)); x.items.forEach(function (it, j) { if (y.items[j] && y.items[j].ex !== it.ex && changed.length < 4) changed.push(BP.ex(it.ex).n); }); });
    return '<div class="card ink" id="blockRev" style="margin-top:12px"><div class="row between"><div class="eyebrow">Block ' + (wk.block - 1) + ' review</div><button class="small" style="color:#9097A6" id="blockX">Dismiss</button></div>' +
      '<div class="d" style="font-size:24px;margin:6px 0 10px">' + ss.length + " sessions" + (bt.of ? " · " + Math.round(bt.n / bt.of * 100) + "% beat" : "") + "</div>" +
      (rows.length ? rows.map(function (r) { var d = r.b - r.a; return '<div class="row between" style="padding:6px 0;border-top:1px solid #262A36"><span>' + esc(BP.ex(r.id).n) + '</span><span class="mono" style="color:' + (d > 0.5 ? "var(--good)" : "#9097A6") + '">' + BP.fmtW(r.b, true) + " " + (d > 0.5 ? "+" + BP.fmtW(d, true) : "±0") + "</span></div>"; }).join("") : '<p class="small" style="color:#9097A6">Log your main lifts to see block-over-block progress.</p>') +
      '<p class="small" style="color:#9097A6;margin:12px 0 0">Block ' + wk.block + " starts at Volume week again, a little heavier than before." + (changed.length ? " New accessories: " + esc(changed.join(", ")) + "." : "") + "</p></div>";
  }
  function missedCard() {
    var ms = BP.missed(); if (!ms.length || BP.S.active) return "";
    var m = ms[ms.length - 1], twice = ms.length >= 2;
    return '<div class="card" style="margin-top:12px;border-color:' + (twice ? "var(--ir)" : "var(--line)") + '"><div class="eyebrow' + (twice ? " accent" : "") + '">' + (twice ? "Don't miss twice" : "Missed workout") + "</div>" +
      '<div style="font-weight:700;margin:6px 0 2px">' + esc(m.name) + " was " + BP.DOW[m.dow] + (twice ? ". You've missed " + ms.length + " this week." : ".") + '</div><div class="small muted">' + (twice ? "One miss is life. Two starts a habit. Even a short session today keeps you on track." : "Make it up today or move it to later this week.") + "</div>" +
      '<div class="row" style="margin-top:12px"><button class="btn sm" data-mk="' + m.idx + '">Do it today</button><button class="btn sm secondary" data-mvd="' + m.dow + '">Move it</button><button class="btn sm ghost" data-skp="' + m.dow + '">Skip</button></div></div>';
  }
  function goalMini() {
    var gs = (BP.S.goals || []).filter(function (g) { return !g.achieved; }); if (!gs.length) return "";
    return '<div class="section-h"><h2>Goals</h2><button data-go="/progress/goals">All goals</button></div><div class="list">' + gs.slice(0, 2).map(goalRow).join("") + "</div>";
  }
  function installCard() {
    if (G().installHide || isStandalone()) return "";
    var ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
    if (!ios && !deferredPrompt) return "";
    return '<div class="card" style="margin-top:12px"><div class="row between"><div class="eyebrow">Get the app</div><button class="small muted" id="insX">Not now</button></div><div style="font-weight:700;margin:6px 0 4px">Install Barpath on your home screen</div><div class="small muted">Full screen, works offline, opens like any other app.</div>' +
      (ios ? '<div class="small" style="margin-top:10px">Tap <b>Share</b> ' + ic("share").replace('class=""', 'style="width:15px;height:15px;vertical-align:-2px"') + " then <b>Add to Home Screen</b>.</div>" : '<button class="btn sm" id="insGo" style="margin-top:10px">Install</button>') + "</div>";
  }
  /* Home hook: cards between hero and week strip */
  BP.homeCards = function () { BP.processWeeks(); return installCard() + missedCard() + blockCard() + recapCard(); };
  BP.homeGoals = goalMini;
  BP.bindHome = function () {
    var g = G();
    BP.$$("[data-mk]").forEach(function (b) { b.onclick = function () { BP.startWorkout({ dayIdx: +b.getAttribute("data-mk") }); }; });
    BP.$$("[data-mvd]").forEach(function (b) { b.onclick = function () { BP.moveSheet(+b.getAttribute("data-mvd")); }; });
    BP.$$("[data-skp]").forEach(function (b) { b.onclick = function () { BP.skipMissed(+b.getAttribute("data-skp")); BP.rerender(); BP.toast("Skipped. Next one counts."); }; });
    BP.$$("[data-goal-edit]").forEach(function (b) { b.onclick = function () { BP.goalSheet(null, b.getAttribute("data-goal-edit")); }; });
    if ($("#recapX")) $("#recapX").onclick = function () { g.recapSeen = ymd(mondayOf(new Date())); g.events = []; BP.save(); BP.rerender(); };
    if ($("#blockX")) $("#blockX").onclick = function () { g.blockSeen = BP.planKey() + ":" + BP.planWeek().block; BP.save(); BP.rerender(); };
    if ($("#insX")) $("#insX").onclick = function () { g.installHide = true; BP.save(); BP.rerender(); };
    if ($("#insGo")) $("#insGo").onclick = function () { if (deferredPrompt) { deferredPrompt.prompt(); deferredPrompt.userChoice.finally(function () { deferredPrompt = null; BP.rerender(); }); } };
  };
  /* Weekly ring stat */
  BP.weekRing = function () {
    var t = weekTarget(), n = weekSessions(ymd(mondayOf(new Date()))), pct = Math.min(1, n / t), r = 19, c = 2 * Math.PI * r;
    return '<div class="stat" style="display:flex;align-items:center;gap:8px;padding:10px"><svg viewBox="0 0 48 48" style="width:46px;height:46px;flex:none"><circle cx="24" cy="24" r="' + r + '" fill="none" stroke="var(--surface-2)" stroke-width="6"/><circle cx="24" cy="24" r="' + r + '" fill="none" stroke="' + (pct >= 1 ? "var(--good)" : "var(--ir)") + '" stroke-width="6" stroke-linecap="round" stroke-dasharray="' + c + '" stroke-dashoffset="' + c * (1 - pct) + '" transform="rotate(-90 24 24)"/></svg><div><div class="v" style="font-size:18px">' + n + "/" + t + '</div><div class="l">This week</div></div></div>';
  };
  BP.streakStat = function () {
    var f = G().freezes || 0;
    return '<div class="stat"><div class="v">' + BP.weekStreak() + '</div><div class="l">Week streak' + (f ? ' · <span title="Streak freezes">❄' + f + "</span>" : "") + "</div></div>";
  };

  /* ---------- readiness check-in ---------- */
  var origStart = BP.startWorkout;
  BP.startWorkout = function (opts) {
    if (opts.empty || opts.noCheck || !BP.S.settings.checkin || BP.S.active) return origStart(opts);
    var st = { sleep: 1, energy: 1, sore: 1 };
    function row(k, label, opts3) { return '<div class="field" style="margin-top:12px"><label>' + label + '</label><div class="seg">' + opts3.map(function (o, i) { return '<button data-ck="' + k + '" data-v="' + i + '" class="' + (st[k] === i ? "on" : "") + '">' + o + "</button>"; }).join("") + "</div></div>"; }
    function draw() {
      var sh = BP.sheet('<h3 class="d">Quick check-in</h3><p class="sub">10 seconds. Barpath adjusts today\'s targets.</p>' + row("sleep", "Sleep", ["Poor", "OK", "Great"]) + row("energy", "Energy", ["Low", "Normal", "High"]) + row("sore", "Soreness", ["Very sore", "A little", "Fresh"]) +
        '<button class="btn" id="ckGo" style="margin-top:18px">Start workout</button><button class="btn ghost" id="ckSkip">Skip check-in</button>');
      BP.$$("[data-ck]", sh).forEach(function (b) { b.onclick = function () { st[b.getAttribute("data-ck")] = +b.getAttribute("data-v"); draw(); }; });
      $("#ckSkip", sh).onclick = function () { BP.closeSheet(); origStart(Object.assign({}, opts, { noCheck: true })); };
      $("#ckGo", sh).onclick = function () {
        BP.closeSheet(); var before = BP.S.active; origStart(opts); var a = BP.S.active; if (!a || a === before) return;
        var score = st.sleep + st.energy + st.sore; a.checkin = { sleep: st.sleep, energy: st.energy, sore: st.sore, score: score };
        if (score <= 2) {
          a.items.forEach(function (it, i) {
            if (it.target.presc) return; it.target.rpe = Math.max(6, (it.target.rpe || 8) - 1);
            var work = it.sets.filter(function (x) { return !x.warm; }); if (i > 0 && work.length > 2) it.sets.splice(it.sets.indexOf(work[work.length - 1]), 1);
            if (it.sug) { it.sug = BP.roundLoad(it.sug * 0.95, BP.ex(it.ex)); it.why = "Low readiness today: 5% lighter and one less set on accessories. Showing up is the win."; }
          });
          a.easy = true; BP.save(); BP.toast("Easier day: targets lowered a little.");
        } else if (score >= 5) BP.toast("Green light. Go after the beat-it targets.");
        BP.save(); BP.rerender();
      };
    }
    draw();
  };

  /* ---------- calendar reminders + app badge ---------- */
  function icsEsc(s) { return String(s).replace(/[,;\\]/g, "\\$&"); }
  BP.reminderSheet = function () {
    var plan = BP.S.plan; if (!plan) { BP.toast("Pick a plan first."); return; }
    var st = { time: (BP.S.settings.remindAt || "17:30"), before: 30 };
    var sh = BP.sheet('<h3 class="d">Workout reminders</h3><p class="sub">Adds your training days to your phone\'s Calendar with an alert, so you get a real notification even when Barpath is closed.</p>' +
      '<div class="field-row"><div class="field"><label>Workout time</label><input id="rmT" type="time" value="' + st.time + '"></div><div class="field"><label>Remind me</label><select id="rmB"><option value="0">At start</option><option value="15">15 min before</option><option value="30" selected>30 min before</option><option value="60">1 hour before</option></select></div></div>' +
      '<p class="small muted">Days: ' + BP.splitDaysLabel() + '</p><button class="btn" id="rmGo">Add to Calendar</button><p class="small muted" style="margin-top:10px">Moved your days later? Delete the old Barpath events and add them again.</p>');
    $("#rmGo", sh).onclick = function () {
      var t = $("#rmT").value || "17:30", before = +$("#rmB").value; BP.S.settings.remindAt = t; BP.save();
      var hm = t.split(":"), codes = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"], days = BP.planDays(), map = BP.weekMap(BP.addDays(new Date(), 7));
      var lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Barpath//Workouts//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH"];
      Object.keys(map).forEach(function (d) {
        d = +d; var dt = new Date(); dt.setHours(+hm[0], +hm[1], 0, 0); while (dt.getDay() !== d || dt < new Date()) dt = BP.addDays(dt, 1);
        var p2 = function (n) { return (n < 10 ? "0" : "") + n; }, st0 = dt.getFullYear() + p2(dt.getMonth() + 1) + p2(dt.getDate()) + "T" + p2(dt.getHours()) + p2(dt.getMinutes()) + "00";
        lines.push("BEGIN:VEVENT", "UID:barpath-" + d + "-" + BP.uid() + "@barpath", "DTSTAMP:" + new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, ""), "DTSTART:" + st0, "DURATION:PT1H", "RRULE:FREQ=WEEKLY;BYDAY=" + codes[d],
          "SUMMARY:" + icsEsc("Barpath · " + (days[map[d]] ? days[map[d]].name : "Workout")), "DESCRIPTION:" + icsEsc("Open Barpath and beat last time: " + location.href.split("#")[0]),
          "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + icsEsc("Barpath workout"), "TRIGGER:-PT" + before + "M", "END:VALARM", "END:VEVENT");
      });
      lines.push("END:VCALENDAR");
      var blob = new Blob([lines.join("\r\n")], { type: "text/calendar" }), a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = "barpath-workouts.ics"; document.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); }, 1500);
      BP.closeSheet(); BP.toast("Open the file and tap Add All to save the reminders.");
      if ("Notification" in window && Notification.permission === "default" && "setAppBadge" in navigator) Notification.requestPermission().then(BP.updateBadge);
    };
  };
  BP.splitDaysLabel = function () { var m = BP.weekMap(BP.addDays(new Date(), 7)), d = BP.planDays(); return [1, 2, 3, 4, 5, 6, 0].filter(function (x) { return m[x] != null; }).map(function (x) { return BP.DOW[x] + " " + (d[m[x]] ? d[m[x]].name : ""); }).join(" · "); };
  /* Home-screen icon badge: 1 when today's workout isn't done yet */
  BP.updateBadge = function () {
    if (!("setAppBadge" in navigator) || !BP.S) return;
    try {
      var idx = BP.S.plan ? BP.dayIdxForDate(new Date()) : null, done = BP.sessionOn(new Date()).length > 0;
      if ((idx != null && !done) || BP.S.active) navigator.setAppBadge(1).catch(function () {}); else navigator.clearAppBadge().catch(function () {});
    } catch (e) {}
  };
  document.addEventListener("visibilitychange", BP.updateBadge);

  /* ---------- install prompt ---------- */
  var deferredPrompt = null;
  function isStandalone() { return (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true; }
  BP.isStandalone = isStandalone;
  window.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); deferredPrompt = e; if (/home/.test(location.hash) || !location.hash) BP.rerender && BP.S && BP.rerender(); });

  /* ---------- routes ---------- */
  /* #/start — manifest shortcut: resume or start today's workout */
  R.start = function () {
    setTimeout(function () {
      if (BP.S.active) { BP.go("/workout", true); return; }
      var nx = BP.nextUp(); if (nx) { BP.go("/home", true); BP.startWorkout({ dayIdx: nx.dayIdx }); } else BP.go("/home", true);
    }, 0);
    return '<div class="screen"></div>';
  };
})();
