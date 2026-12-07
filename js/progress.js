/* Barpath 2.0 Progress: strength, volume, calendar, body, awards, history + charts + badges. */
(function () {
  "use strict";
  var BP = window.BP, $ = BP.$, esc = BP.esc, ic = BP.ic, R = BP.routes;

  /* ---------- charts (SVG) ---------- */
  BP.lineChart = function (pts, opts) {
    opts = opts || {}; if (!pts.length) return "";
    var W = 320, H = opts.h || 150, L = 34, Rr = 8, T = 10, Bm = 22;
    var ys = pts.map(function (p) { return p.y; }), mn = Math.min.apply(null, ys), mx = Math.max.apply(null, ys);
    if (mx === mn) { mx += 1; mn -= 1; } var padv = (mx - mn) * .15; mn -= padv; mx += padv;
    var X = function (i) { return L + (pts.length === 1 ? (W - L - Rr) / 2 : i * (W - L - Rr) / (pts.length - 1)); }, Y = function (v) { return T + (1 - (v - mn) / (mx - mn)) * (H - T - Bm); };
    var d = pts.map(function (p, i) { return (i ? "L" : "M") + X(i).toFixed(1) + " " + Y(p.y).toFixed(1); }).join(" ");
    var area = d + " L" + X(pts.length - 1).toFixed(1) + " " + (H - Bm) + " L" + X(0).toFixed(1) + " " + (H - Bm) + " Z";
    var grid = [0, .5, 1].map(function (f) { var v = mn + (mx - mn) * f, y = Y(v); return '<line class="grid" x1="' + L + '" x2="' + (W - Rr) + '" y1="' + y + '" y2="' + y + '"/><text x="' + (L - 6) + '" y="' + (y + 3) + '" text-anchor="end">' + Math.round(v) + "</text>"; }).join("");
    var lbl = function (i) { var p = pts[i]; return '<text x="' + X(i) + '" y="' + (H - 6) + '" text-anchor="' + (i === 0 ? "start" : i === pts.length - 1 ? "end" : "middle") + '">' + esc(typeof p.x === "string" && /^\d{4}-/.test(p.x) ? BP.fmtDate(p.x) : p.x) + "</text>"; };
    return '<svg class="chart" viewBox="0 0 ' + W + " " + H + '" role="img"><defs><linearGradient id="gfill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FF4D2E" stop-opacity=".25"/><stop offset="1" stop-color="#FF4D2E" stop-opacity="0"/></linearGradient></defs>' + grid +
      '<path class="ar" d="' + area + '"/><path class="ln" d="' + d + '"/>' + pts.map(function (p, i) { return i === pts.length - 1 ? '<circle class="pt" cx="' + X(i) + '" cy="' + Y(p.y) + '" r="4"/>' : ""; }).join("") +
      lbl(0) + (pts.length > 1 ? lbl(pts.length - 1) : "") + "</svg>";
  };
  BP.barChart = function (bars, opts) {
    opts = opts || {}; var W = 320, H = opts.h || 150, Bm = 20, T = 8, n = bars.length, gap = 6, bw = (W - gap * (n - 1)) / n, mx = Math.max.apply(null, bars.map(function (b) { return b.v; }).concat([1]));
    return '<svg class="chart" viewBox="0 0 ' + W + " " + H + '">' + bars.map(function (b, i) {
      var hh = (b.v / mx) * (H - Bm - T), x = i * (bw + gap);
      return '<rect class="bar ' + (b.cur ? "cur" : "") + '" x="' + x + '" y="' + (H - Bm - hh) + '" width="' + bw + '" height="' + Math.max(hh, b.v ? 2 : 0) + '" rx="3"/>' + (b.l ? '<text x="' + (x + bw / 2) + '" y="' + (H - 6) + '" text-anchor="middle">' + esc(b.l) + "</text>" : "");
    }).join("") + "</svg>";
  };

  /* ---------- badges ---------- */
  var BADGES = [
    { id: "first", name: "First rep", desc: "Finish your first workout", icon: "play", test: function (c) { return c.n >= 1; } },
    { id: "s10", name: "Ten deep", desc: "10 workouts", icon: "check", test: function (c) { return c.n >= 10; } },
    { id: "s50", name: "Fifty strong", desc: "50 workouts", icon: "shield", test: function (c) { return c.n >= 50; } },
    { id: "s100", name: "Centurion", desc: "100 workouts", icon: "star", test: function (c) { return c.n >= 100; } },
    { id: "pr1", name: "Record breaker", desc: "Set your first PR", icon: "trophy", test: function (c) { return c.prs >= 1; } },
    { id: "pr10", name: "On a tear", desc: "10 PRs", icon: "bolt", test: function (c) { return c.prs >= 10; } },
    { id: "pr25", name: "Unstoppable", desc: "25 PRs", icon: "flame", test: function (c) { return c.prs >= 25; } },
    { id: "w4", name: "Full block", desc: "4-week streak", icon: "calendar", test: function (c) { return c.streak >= 4; } },
    { id: "w12", name: "Quarter", desc: "12-week streak", icon: "target", test: function (c) { return c.streak >= 12; } },
    { id: "v10", name: "10 tonnes", desc: "Lift 10,000 kg total", icon: "scale", test: function (c) { return c.vol >= 10000; } },
    { id: "v100", name: "100 tonnes", desc: "Lift 100,000 kg total", icon: "scale", test: function (c) { return c.vol >= 100000; } },
    { id: "v1m", name: "Megaton", desc: "Lift 1,000,000 kg total", icon: "scale", test: function (c) { return c.vol >= 1000000; } },
    { id: "early", name: "Early bird", desc: "Start a workout before 7 am", icon: "timer", test: function (c) { return c.early; } },
    { id: "owl", name: "Night owl", desc: "Start a workout after 9 pm", icon: "timer", test: function (c) { return c.late; } },
    { id: "rpe", name: "Self-aware", desc: "Log RPE on 50 sets", icon: "target", test: function (c) { return c.rpe >= 50; } }
  ];
  function counts() {
    var S = BP.S, c = { n: S.sessions.length, prs: 0, vol: 0, early: false, late: false, rpe: 0, streak: BP.weekStreak() };
    S.sessions.forEach(function (s) {
      c.prs += (s.prs || []).length; c.vol += s.volume || 0;
      if (!s.imported) { var hr = new Date(s.start).getHours(); if (hr < 7) c.early = true; if (hr >= 21) c.late = true; }
      s.items.forEach(function (it) { it.sets.forEach(function (x) { if (x.rpe) c.rpe++; }); });
    });
    return c;
  }
  BP.checkBadges = function () {
    var c = counts(), got = BP.S.game.badges, fresh = [];
    BADGES.forEach(function (b) { if (!got[b.id] && b.test(c)) { got[b.id] = BP.today(); fresh.push(b); } });
    return fresh.map(function (b) { return { name: b.name, desc: b.desc }; });
  };

  /* ---------- screen ---------- */
  var TABS = [["strength", "Strength"], ["goals", "Goals"], ["volume", "Volume"], ["calendar", "Calendar"], ["body", "Body"], ["awards", "Awards"], ["history", "History"]];
  var sel = { lift: null, range: 12 };
  R.progress = function (tab) {
    tab = tab || "strength";
    var h = '<div class="screen"><div class="topbar"><h1 class="d">Progress</h1></div><div class="tabs">' + TABS.map(function (t) { return '<button class="' + (t[0] === tab ? "on" : "") + '" data-go="/progress/' + t[0] + '">' + t[1] + "</button>"; }).join("") + "</div>";
    h += (VIEWS[tab] || VIEWS.strength)();
    return h + "</div>";
  };
  var VIEWS = {};
  VIEWS.strength = function () {
    var S = BP.S, ids = {};
    S.sessions.forEach(function (s) { s.items.forEach(function (it) { if (!BP.isTimed(BP.ex(it.ex)) && it.sets.some(function (x) { return x.w > 0 && !x.warm; })) ids[it.ex] = (ids[it.ex] || 0) + 1; }); });
    var list = Object.keys(ids).sort(function (a, b) { return ids[b] - ids[a]; });
    if (!list.length) return '<div class="empty">Log a weighted set and your strength trends appear here.</div>';
    if (!sel.lift || list.indexOf(sel.lift) < 0) sel.lift = list[0];
    var hist = BP.exHistory(sel.lift), e = BP.ex(sel.lift), pr = S.prs[sel.lift];
    var first = hist[0], last = hist[hist.length - 1], gain = first && last ? last.e1rm - first.e1rm : 0;
    var h = '<div class="chips">' + list.slice(0, 12).map(function (id) { return '<button class="chip ' + (id === sel.lift ? "on" : "") + '" data-lift="' + id + '">' + esc(BP.ex(id).n) + "</button>"; }).join("") + "</div>";
    h += '<div class="card" style="margin-top:12px"><div class="row between"><div><div class="eyebrow">Estimated 1RM</div><div class="mono" style="font-size:34px;font-weight:700">' + BP.fmtW(pr ? pr.e1rm : last.e1rm) + '</div></div><div style="text-align:right"><div class="eyebrow">Since ' + BP.fmtDate(first.date) + '</div><div class="mono ' + (gain >= 0 ? "accent" : "") + '" style="font-size:20px;font-weight:700">' + (Math.abs(gain) < 0.05 ? "±0 " + BP.unit() : (gain > 0 ? "+" : "−") + BP.fmtW(Math.abs(gain))) + "</div></div></div>" +
      BP.lineChart(hist.slice(-24).map(function (x) { return { x: x.date, y: BP.toDisp(x.e1rm) }; }), { h: 170 }) + '<button class="btn sm secondary" style="margin-top:8px" data-go="/ex/' + sel.lift + '">Open ' + esc(e.n) + "</button></div>";
    // strength ratios vs bodyweight
    var bw = S.profile.bw, big = [["barbell-bench-press", "Bench", 1.25], ["back-squat", "Squat", 1.75], ["deadlift", "Deadlift", 2.0], ["overhead-press", "Press", .8]];
    h += '<div class="section-h"><h2>Big lifts</h2><span class="small muted">' + (bw ? "× bodyweight" : "Add bodyweight for ratios") + "</span></div><div class=\"list\">";
    h += big.map(function (b) {
      var p = S.prs[b[0]], v = p ? p.e1rm : 0, ratio = bw && v ? v / bw : 0;
      return '<div class="mgroup" style="grid-template-columns:80px 1fr 90px"><span style="font-weight:650">' + b[1] + '</span><div class="b"><i style="width:' + Math.min(100, ratio / b[2] * 100) + '%;background:var(--ir)"></i></div><span class="n">' + (v ? BP.fmtW(v, true) + (ratio ? " · " + ratio.toFixed(2) + "×" : "") : "—") + "</span></div>";
    }).join("") + '</div><p class="small muted">Bars fill toward a strong intermediate standard.</p>';
    BP.after = function () { BP.$$("[data-lift]").forEach(function (b) { b.onclick = function () { sel.lift = b.getAttribute("data-lift"); BP.rerender(); }; }); };
    return h;
  };
  VIEWS.volume = function () {
    var S = BP.S, mon = BP.mondayOf(new Date()), weeks = [];
    for (var i = 11; i >= 0; i--) weeks.push({ start: BP.addDays(mon, -7 * i), v: 0, sets: 0 });
    var groups = {};
    S.sessions.forEach(function (s) {
      var d = BP.parseYmd(s.date), k = Math.floor((d - weeks[0].start) / (7 * 864e5)); if (k < 0 || k > 11) return;
      weeks[k].v += s.volume || 0;
      if (k >= 8) s.items.forEach(function (it) { var g = BP.ex(it.ex).g, n = it.sets.filter(function (x) { return !x.warm; }).length; groups[g] = (groups[g] || 0) + n; weeks[k].sets += n; });
    });
    var h = '<div class="card"><div class="eyebrow">Weekly volume (' + BP.unit() + ')</div><div class="mono" style="font-size:30px;font-weight:700;margin:4px 0 8px">' + BP.fmtVol(weeks[11].v) + ' <span class="small muted">this week</span></div>' +
      BP.barChart(weeks.map(function (w, i) { return { v: BP.toDisp(w.v), l: i % 3 === 2 || i === 11 ? (i === 11 ? "Now" : BP.fmtDate(w.start)) : "", cur: i === 11 }; })) + "</div>";
    var gk = Object.keys(groups).sort(function (a, b) { return groups[b] - groups[a]; }), mx = gk.length ? groups[gk[0]] : 1;
    h += '<div class="section-h"><h2>Sets per muscle</h2><span class="small muted">Last 4 weeks, per week</span></div>';
    h += gk.length ? '<div class="card flat">' + gk.map(function (g) { var per = groups[g] / 4; return '<div class="mgroup"><span>' + esc(g) + '</span><div class="b"><i style="width:' + (groups[g] / mx * 100) + '%;' + (per >= 10 ? "background:var(--ir)" : "") + '"></i></div><span class="n">' + per.toFixed(1) + "</span></div>"; }).join("") + '<p class="small muted" style="margin:10px 0 0">10–20 hard sets per muscle per week is a common target for growth. Red bars are in that range.</p></div>' : '<div class="empty">No sets in the last 4 weeks.</div>';
    return h;
  };
  VIEWS.calendar = function () {
    var S = BP.S, by = {}; S.sessions.forEach(function (s) { by[s.date] = (by[s.date] || 0) + (s.volume || 1); });
    var vals = Object.keys(by).map(function (k) { return by[k]; }).sort(function (a, b) { return a - b; }), q = function (p) { return vals.length ? vals[Math.floor(p * (vals.length - 1))] : 0; };
    var mon = BP.mondayOf(new Date()), start = BP.addDays(mon, -7 * 25), cells = "", today = BP.today(), total = 0;
    for (var i = 0; i < 26 * 7; i++) {
      var d = BP.addDays(start, i), k = BP.ymd(d), v = by[k], lv = !v ? "" : v <= q(.33) ? "l1" : v <= q(.66) ? "l2" : "l3";
      if (v) total++;
      cells += '<i class="' + (k > today ? "fut" : lv) + '" title="' + k + '"></i>';
    }
    var h = '<div class="card"><div class="row between"><div><div class="eyebrow">Last 6 months</div><div class="mono" style="font-size:28px;font-weight:700">' + total + ' <span class="small muted">sessions</span></div></div><div style="text-align:right"><div class="eyebrow">Week streak</div><div class="mono" style="font-size:28px;font-weight:700">' + BP.weekStreak() + '</div></div></div><div class="heat" style="margin-top:14px">' + cells + '</div><div class="row small muted" style="margin-top:8px;justify-content:flex-end;gap:4px">Less <i style="width:11px;height:11px;border-radius:3px;background:var(--surface-2);display:inline-block"></i><i style="width:11px;height:11px;border-radius:3px;background:rgba(255,77,46,.35);display:inline-block"></i><i style="width:11px;height:11px;border-radius:3px;background:rgba(255,77,46,.65);display:inline-block"></i><i style="width:11px;height:11px;border-radius:3px;background:var(--ir);display:inline-block"></i> More</div></div>';
    // month list
    var now = new Date(), first = new Date(now.getFullYear(), now.getMonth(), 1), dows = ["M", "T", "W", "T", "F", "S", "S"];
    h += '<div class="section-h"><h2>' + first.toLocaleString(undefined, { month: "long", year: "numeric" }) + '</h2></div><div class="card flat"><div class="dow" style="gap:4px">' + dows.map(function (d) { return '<span class="center small muted">' + d + "</span>"; }).join("");
    var off = (first.getDay() + 6) % 7; for (var j = 0; j < off; j++) h += "<span></span>";
    var dim = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    for (var dd = 1; dd <= dim; dd++) {
      var dk = BP.ymd(new Date(now.getFullYear(), now.getMonth(), dd)), ss = BP.sessionOn(dk);
      h += '<button ' + (ss.length ? 'data-go="/summary/' + ss[0].id + '"' : "") + ' style="aspect-ratio:1;border-radius:10px;font-family:var(--mono);font-size:13px;font-weight:600;' + (ss.length ? "background:var(--ir);color:#0A0C12" : dk === BP.today() ? "border:1.5px solid var(--ink)" : "color:var(--muted)") + '">' + dd + "</button>";
    }
    return h + "</div></div>";
  };
  VIEWS.body = function () {
    var S = BP.S, ws = S.body.weights.slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; }), last = ws[ws.length - 1], first = ws[0];
    var h = '<div class="card"><div class="row between"><div><div class="eyebrow">Bodyweight</div><div class="mono" style="font-size:34px;font-weight:700">' + (last ? BP.fmtW(last.kg) : "—") + "</div></div>" + (ws.length > 1 ? '<div style="text-align:right"><div class="eyebrow">Since ' + BP.fmtDate(first.date) + '</div><div class="mono" style="font-size:20px;font-weight:700">' + (Math.abs(last.kg - first.kg) < 0.05 ? "±0 " + BP.unit() : (last.kg - first.kg > 0 ? "+" : "−") + BP.fmtW(Math.abs(last.kg - first.kg))) + "</div></div>" : "") + "</div>" +
      (ws.length > 1 ? BP.lineChart(ws.slice(-30).map(function (w) { return { x: w.date, y: BP.toDisp(w.kg) }; })) : "") +
      '<div class="row" style="margin-top:12px"><input id="bwIn" inputmode="decimal" placeholder="Today\'s weight (' + BP.unit() + ')" class="grow"><button class="btn sm" id="bwSave" style="height:48px">Log</button></div></div>';
    var MEAS = [["waist", "Waist"], ["chest", "Chest"], ["arms", "Arms"], ["thighs", "Thighs"], ["hips", "Hips"]], lm = S.body.meas[S.body.meas.length - 1] || {};
    var cm = BP.unit() === "lb" ? "in" : "cm", conv = function (v) { return cm === "in" ? Math.round(v / 2.54 * 10) / 10 : v; };
    h += '<div class="section-h"><h2>Measurements</h2><span class="small muted">' + (lm.date ? "Last " + BP.fmtDate(lm.date) : cm) + '</span></div><div class="card flat"><div class="field-row">' + MEAS.map(function (m) { return '<div class="field"><label>' + m[1] + " (" + cm + ')</label><input inputmode="decimal" data-m="' + m[0] + '" placeholder="' + (lm[m[0]] ? conv(lm[m[0]]) : "—") + '"></div>'; }).join("") + '</div><button class="btn secondary" style="margin-top:12px" id="msSave">Save measurements</button></div>';
    if (S.body.meas.length > 1) {
      var fm = S.body.meas[0];
      h += '<div class="card flat" style="margin-top:12px"><div class="eyebrow">Change since ' + BP.fmtDate(fm.date) + "</div>" + MEAS.filter(function (m) { return fm[m[0]] && lm[m[0]]; }).map(function (m) { var dlt = conv(lm[m[0]] - fm[m[0]]); return '<div class="exline"><span>' + m[1] + '</span><span class="r">' + (dlt >= 0 ? "+" : "") + dlt.toFixed(1) + " " + cm + "</span></div>"; }).join("") + "</div>";
    }
    BP.after = function () {
      $("#bwSave").onclick = function () { var kg = BP.toKg($("#bwIn").value); if (!(kg > 0)) { BP.toast("Enter a weight."); return; } S.body.weights = S.body.weights.filter(function (w) { return w.date !== BP.today(); }); S.body.weights.push({ date: BP.today(), kg: kg }); S.profile.bw = kg; BP.save(); BP.rerender(); BP.toast("Logged."); };
      $("#msSave").onclick = function () {
        var m = { date: BP.today() }, any = false;
        BP.$$("[data-m]").forEach(function (i) { var v = parseFloat(i.value); if (v > 0) { m[i.getAttribute("data-m")] = cm === "in" ? v * 2.54 : v; any = true; } else if (lm[i.getAttribute("data-m")]) m[i.getAttribute("data-m")] = lm[i.getAttribute("data-m")]; });
        if (!any) { BP.toast("Enter at least one measurement."); return; }
        S.body.meas = S.body.meas.filter(function (x) { return x.date !== m.date; }); S.body.meas.push(m); BP.save(); BP.rerender(); BP.toast("Measurements saved.");
      };
    };
    return h;
  };
  VIEWS.awards = function () {
    var S = BP.S, lv = BP.level(S.game.xp || 0), c = counts(), got = S.game.badges, pct = lv.into / lv.need;
    var r = 32, circ = 2 * Math.PI * r;
    var h = '<div class="card ink"><div class="row" style="gap:16px"><svg class="lvl-ring" viewBox="0 0 76 76"><circle cx="38" cy="38" r="' + r + '" fill="none" stroke="#262A36" stroke-width="7"/><circle cx="38" cy="38" r="' + r + '" fill="none" stroke="#FF4D2E" stroke-width="7" stroke-linecap="round" stroke-dasharray="' + circ + '" stroke-dashoffset="' + circ * (1 - pct) + '" transform="rotate(-90 38 38)"/><text x="38" y="45" text-anchor="middle" font-family="Archivo" font-weight="900" font-size="22" fill="#F2F3F7">' + lv.lvl + '</text></svg><div><div class="eyebrow">Level ' + lv.lvl + '</div><div class="mono" style="font-size:24px;font-weight:700">' + (S.game.xp || 0).toLocaleString() + ' XP</div><div class="small" style="color:#9097A6">' + (lv.need - lv.into) + " XP to level " + (lv.lvl + 1) + "</div></div></div></div>";
    h += '<div class="stats" style="margin-top:12px"><div class="stat"><div class="v">' + c.n + '</div><div class="l">Workouts</div></div><div class="stat"><div class="v">' + c.prs + '</div><div class="l">PRs</div></div><div class="stat"><div class="v">' + c.streak + '</div><div class="l">Week streak</div></div></div>' +
      '<div class="card flat" style="margin-top:12px"><div class="row between"><div><b>Streak freezes: ' + (S.game.freezes || 0) + ' of 3</b><div class="small muted">A freeze covers a short week so your streak survives. Earn one for every 4 full weeks in a row.</div></div><div style="font-size:26px">❄</div></div></div>';
    var n = BADGES.filter(function (b) { return got[b.id]; }).length;
    h += '<div class="section-h"><h2>Awards</h2><span class="small muted">' + n + " of " + BADGES.length + '</span></div><div class="badges">' + BADGES.map(function (b) { return '<div class="badge ' + (got[b.id] ? "got" : "") + '"><div class="bi">' + ic(b.icon) + '</div><div class="t">' + esc(b.name) + '</div><div class="s">' + esc(got[b.id] ? BP.fmtDate(got[b.id]) : b.desc) + "</div></div>"; }).join("") + "</div>";
    h += '<p class="small muted center" style="margin-top:14px">XP: 100 per workout, 10 per working set, 50 per PR.</p>';
    return h;
  };
  VIEWS.goals = function () {
    var gs = BP.S.goals || [], active = gs.filter(function (g) { return !g.achieved; }), done = gs.filter(function (g) { return g.achieved; });
    var h = '<button class="btn" id="gAdd">' + ic("target") + " Set a new goal</button>";
    h += active.length ? '<div class="section-h"><h2>Active</h2></div><div class="list">' + active.map(BP.goalRow).join("") + "</div>" : '<div class="empty" style="margin-top:14px">Pick a lift and a target, like Bench 120 kg by June. Barpath shows the weekly pace and whether you\'re on track.</div>';
    if (done.length) h += '<div class="section-h"><h2>Achieved</h2></div><div class="list">' + done.map(BP.goalRow).join("") + "</div>";
    BP.after = function () { $("#gAdd").onclick = function () { BP.goalSheet(); }; BP.$$("[data-goal-edit]").forEach(function (b) { b.onclick = function () { BP.goalSheet(null, b.getAttribute("data-goal-edit")); }; }); };
    return h;
  };
  VIEWS.history = function () {
    var S = BP.S, list = S.sessions.slice().reverse();
    if (!list.length) return '<div class="empty">No sessions yet.</div>';
    var h = "", lastM = "";
    list.forEach(function (s) {
      var d = BP.parseYmd(s.date), m = d.toLocaleString(undefined, { month: "long", year: "numeric" });
      if (m !== lastM) { h += (lastM ? "</div>" : "") + '<div class="section-h"><h2>' + m + '</h2></div><div class="list">'; lastM = m; }
      h += BP.sessionRow(s);
    });
    return h + "</div>";
  };
})();
