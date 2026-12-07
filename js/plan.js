/* Barpath 2.0 Plan mode: welcome, onboarding, home, train, library, exercise, builder, settings. */
(function () {
  "use strict";
  var BP = window.BP, $ = BP.$, esc = BP.esc, ic = BP.ic, R = BP.routes;
  var G = function () { return window.BP_GOALS; }, LV = function () { return window.BP_LEVELS; };

  /* ================= Welcome + onboarding ================= */
  var D = BP.draft = { goal: "powerbuilding", days: 4, weekdays: [1, 2, 4, 5], level: "I", unit: "kg", bw: "", est: {}, split: "", custom: [] };

  /* ---------- split picker (onboarding + change plan) ---------- */
  function ensureSplit(st) {
    var list = window.BP_PLAN.splits(st.goal, st.days);
    if (st.split !== "custom" && !list.some(function (x) { return x.id === st.split; })) st.split = list[0] ? list[0].id : "custom";
    var base = (list[0] || { days: [] }).days, types = window.BP_PLAN.dayTypes(st.goal).map(function (t) { return t.key; });
    st.custom = (st.custom || []).filter(function (k) { return types.indexOf(k) >= 0; }).slice(0, st.days);
    while (st.custom.length < st.days) st.custom.push(base[st.custom.length] || types[st.custom.length % types.length]);
  }
  function dayKeysFor(st) { ensureSplit(st); return st.split === "custom" ? st.custom.slice() : window.BP_PLAN.split(st.goal, st.split).days.slice(); }
  BP.dayKeysFor = dayKeysFor;
  function orderedWd(wd) { return (wd || []).slice().sort(function (a, b) { return ((a + 6) % 7) - ((b + 6) % 7); }); }
  function splitPicker(st, wd) {
    ensureSplit(st);
    var list = window.BP_PLAN.splits(st.goal, st.days), types = window.BP_PLAN.dayTypes(st.goal), w = orderedWd(wd);
    var dayList = function (keys, editable) {
      var days = window.BP_PLAN.days(st.goal, keys);
      return '<div style="margin-top:10px;border-top:1px solid var(--line);padding-top:4px">' + days.map(function (d, i) {
        var lbl = w[i] != null ? BP.DOW[w[i]] : "Day " + (i + 1);
        if (editable) return '<div class="row" style="padding:6px 0"><span class="mono small muted" style="width:38px">' + lbl + '</span><select data-cday="' + i + '" class="grow" style="padding:9px 10px">' + types.map(function (t) { return '<option value="' + t.key + '"' + (t.key === keys[i] ? " selected" : "") + ">" + esc(t.name) + "</option>"; }).join("") + "</select></div>";
        return '<div style="display:grid;grid-template-columns:38px 1fr;gap:2px 8px;padding:7px 0;border-top:' + (i ? "1px solid var(--line)" : "0") + '"><span class="mono small muted" style="padding-top:2px">' + lbl + "</span><b style=\"font-size:15px\">" + esc(d.name) + '</b><span></span><span class="small muted">' + esc(d.focus) + "</span></div>";
      }).join("") + "</div>";
    };
    var h = '<div class="choices">' + list.map(function (sp) {
      var on = st.split === sp.id;
      return '<div class="choice ' + (on ? "on" : "") + '" data-split="' + sp.id + '" role="button" style="flex-wrap:wrap"><div class="grow"><div class="t" style="font-size:16px">' + esc(sp.name) + "</div>" + (on ? dayList(sp.days, false) : "") + '</div><span class="tick" style="align-self:flex-start"></span></div>';
    }).join("");
    var onC = st.split === "custom";
    h += '<div class="choice ' + (onC ? "on" : "") + '" data-split="custom" role="button"><div class="grow"><div class="t" style="font-size:16px">' + ic("edit").replace('class=""', 'style="width:16px;height:16px;vertical-align:-2px"') + ' Mix your own split</div><div class="s">Pick the session for each training day.</div>' + (onC ? dayList(st.custom, true) : "") + '</div><span class="tick" style="align-self:flex-start"></span></div></div>';
    return h;
  }
  function bindSplitPicker(root, st, redraw) {
    BP.$$("[data-split]", root).forEach(function (b) {
      b.onclick = function (ev) { if (ev.target.closest("select")) return; var id = b.getAttribute("data-split"); if (st.split === id) return; st.split = id; redraw(); };
    });
    BP.$$("[data-cday]", root).forEach(function (sel) { sel.onchange = function () { st.custom[+sel.getAttribute("data-cday")] = sel.value; redraw(); }; });
  }
  R.welcome = function () {
    BP.after = function () { $("#nav").classList.add("hidden"); };
    return '<div class="splash">' + BP.wordmark("#F2F3F7") +
      '<div class="tag">Train with a plan. Lift with intent.</div>' +
      '<p style="color:#9097A6;margin:28px 0 0;max-width:340px">Periodized programs, smart weight suggestions and automatic PRs. Your data stays on this device.</p>' +
      '<button class="btn" data-go="/onboard/1">Build my plan ' + ic("chev") + '</button>' +
      '<button class="btn ghost" style="color:#F2F3F7;margin-top:8px" id="wlImport">I have a backup file</button></div>';
  };
  var OB_STEPS = 6;
  function obShell(step, title, lead, body, foot) {
    var bar = ""; for (var i = 1; i <= OB_STEPS; i++) bar += '<i class="' + (i <= step ? "on" : "") + '"></i>';
    return '<div class="screen no-nav ob"><div class="topbar"><button class="iconbtn ghost" data-go="back" data-fallback="/welcome" aria-label="Back">' + ic("back") + '</button><span class="eyebrow">Step ' + step + " of " + OB_STEPS + '</span><span style="width:40px"></span></div>' +
      '<div class="ob-progress">' + bar + "</div>" + '<h1 class="d">' + title + '</h1><p class="lead">' + lead + "</p>" + body + '<div class="ob-foot">' + foot + "</div></div>";
  }
  function choice(on, t, s, attrs) { return '<button class="choice ' + (on ? "on" : "") + '" ' + attrs + '><div class="grow"><div class="t">' + t + '</div><div class="s">' + s + '</div></div><span class="tick"></span></button>'; }
  R.onboard = function (step) {
    step = +step || 1;
    var h = "";
    if (step === 1) {
      h = obShell(1, "What's the goal?", "Pick one. You can switch any time.", '<div class="choices">' +
        Object.keys(G()).map(function (k) { return choice(D.goal === k, G()[k].name, G()[k].blurb, 'data-goal="' + k + '"'); }).join("") + "</div>" +
        '<button class="btn ghost" style="margin-top:14px" id="obOwn">' + ic("edit") + " I'll build my own routine</button>",
        '<button class="btn" data-go="/onboard/2">Continue</button>');
      BP.after = function () {
        BP.$$("[data-goal]").forEach(function (b) { b.onclick = function () { D.goal = b.getAttribute("data-goal"); BP.rerender(); }; });
        $("#obOwn").onclick = function () { D.own = true; BP.go("/onboard/4"); };
      };
    } else if (step === 2) {
      ensureSplit(D);
      h = obShell(2, "Your week", "How many days, which days, and how to split them.",
        '<div class="field"><label>Days per week</label><div class="seg" id="obDays">' + [2, 3, 4, 5, 6].map(function (n) { return '<button class="' + (D.days === n ? "on" : "") + '" data-n="' + n + '">' + n + "</button>"; }).join("") + "</div></div>" +
        '<div class="section-h"><h2>Which days?</h2><span class="small muted" id="obCnt">' + D.weekdays.length + " of " + D.days + "</span></div>" +
        '<div class="dow">' + [1, 2, 3, 4, 5, 6, 0].map(function (d) { return '<button data-d="' + d + '" class="' + (D.weekdays.indexOf(d) >= 0 ? "on" : "") + '">' + BP.DOW[d].charAt(0) + "</button>"; }).join("") + "</div>" +
        '<div class="section-h"><h2>Split</h2><span class="small muted">' + window.BP_PLAN.splits(D.goal, D.days).length + ' options + your own</span></div>' + splitPicker(D, D.weekdays),
        '<button class="btn" id="obNext" ' + (D.weekdays.length === D.days ? "" : "disabled") + ">Continue</button>");
      BP.after = function () {
        BP.$$("#obDays button").forEach(function (b) { b.onclick = function () { D.days = +b.getAttribute("data-n"); D.weekdays = window.BP_DEFAULT_DAYS[D.days].slice(); BP.rerender(); }; });
        BP.$$(".dow button").forEach(function (b) {
          b.onclick = function () {
            var d = +b.getAttribute("data-d"), i = D.weekdays.indexOf(d);
            if (i >= 0) D.weekdays.splice(i, 1); else if (D.weekdays.length < D.days) D.weekdays.push(d); else { D.weekdays.shift(); D.weekdays.push(d); }
            BP.rerender();
          };
        });
        bindSplitPicker(document, D, BP.rerender);
        $("#obNext").onclick = function () { BP.go("/onboard/3"); };
      };
    } else if (step === 3) {
      h = obShell(3, "Your experience", "This sets your starting volume. It adjusts as you log.", '<div class="choices">' +
        Object.keys(LV()).map(function (k) { var l = LV()[k]; return choice(D.level === k, l.name + ' <span class="muted small" style="font-weight:500">· ' + l.time + "</span>", l.note, 'data-lv="' + k + '"'); }).join("") + "</div>",
        '<button class="btn" data-go="/onboard/4">Continue</button>');
      BP.after = function () { BP.$$("[data-lv]").forEach(function (b) { b.onclick = function () { D.level = b.getAttribute("data-lv"); BP.rerender(); }; }); };
    } else if (step === 4) {
      h = obShell(4, "Units & body", "Bodyweight is optional. It powers bodyweight lifts and strength ratios.",
        '<div class="field"><label>Units</label><div class="seg" id="obUnit"><button data-u="kg" class="' + (D.unit === "kg" ? "on" : "") + '">kg</button><button data-u="lb" class="' + (D.unit === "lb" ? "on" : "") + '">lb</button></div></div>' +
        '<div class="field" style="margin-top:16px"><label>Bodyweight (' + D.unit + ', optional)</label><input id="obBw" inputmode="decimal" placeholder="e.g. ' + (D.unit === "kg" ? "80" : "175") + '" value="' + esc(D.bw) + '"></div>',
        '<button class="btn" id="obNext">Continue</button>');
      BP.after = function () {
        BP.$$("#obUnit button").forEach(function (b) { b.onclick = function () { D.bw = $("#obBw").value; D.unit = b.getAttribute("data-u"); BP.rerender(); }; });
        $("#obNext").onclick = function () { D.bw = $("#obBw").value; if (D.own) finishOnboarding(true); else BP.go("/onboard/5"); };
      };
    } else if (step === 5) {
      var lifts = [["barbell-bench-press", "Bench press"], ["back-squat", "Back squat"], ["deadlift", "Deadlift"], ["overhead-press", "Overhead press"]];
      if (D.goal === "endurance") { BP.go("/onboard/6", true); return ""; }
      h = obShell(5, "Starting estimates", "A recent hard set for each lift. We'll use it to suggest your first weights. Skip any you don't know.",
        '<div class="list">' + lifts.map(function (l) {
          var v = D.est[l[0]] || {};
          return '<div class="b-item"><span class="grow" style="font-weight:650">' + l[1] + '</span><input class="mini w" inputmode="decimal" placeholder="' + D.unit + '" data-w="' + l[0] + '" value="' + esc(v.w || "") + '"><span class="muted">×</span><input class="mini" inputmode="numeric" placeholder="reps" data-r="' + l[0] + '" value="' + esc(v.r || "") + '"></div>';
        }).join("") + '</div><p class="small muted" style="margin-top:12px">Example: 100 × 5 means you did 5 hard reps with 100 ' + D.unit + ".</p>",
        '<button class="btn" id="obNext">Continue</button><button class="btn ghost" style="margin-top:6px" id="obSkip">Skip for now</button>');
      BP.after = function () {
        var read = function () { BP.$$("[data-w]").forEach(function (i) { var id = i.getAttribute("data-w"), r = $('[data-r="' + id + '"]'); D.est[id] = { w: i.value, r: r.value }; }); };
        $("#obNext").onclick = function () { read(); BP.go("/onboard/6"); };
        $("#obSkip").onclick = function () { D.est = {}; BP.go("/onboard/6"); };
      };
    } else {
      var p = { days: window.BP_PLAN.days(D.goal, dayKeysFor(D)) }, wds = orderedWd(D.weekdays);
      h = obShell(6, "Your plan", G()[D.goal].name + " · " + D.days + " days · " + LV()[D.level].name,
        '<div class="card ink"><div class="eyebrow">4-week blocks</div><div class="blockbar">' + window.BP_WEEKS.map(function (w, i) { return '<i class="' + (i === 0 ? "on" : "") + '"></i>'; }).join("") + '</div><div class="row between small" style="margin-top:8px;color:#9097A6">' + window.BP_WEEKS.map(function (w) { return "<span>" + w.name + "</span>"; }).join("") + "</div></div>" +
        '<div class="list" style="margin-top:12px">' + p.days.map(function (d, i) {
          return '<div class="card flat"><div class="row between"><div><div class="eyebrow">' + BP.DOW[wds[i]] + '</div><div style="font-weight:750;font-size:17px">' + esc(d.name) + '</div></div><span class="pill">' + d.slots.length + " exercises</span></div><div class=\"small muted\" style=\"margin-top:4px\">" + esc(d.focus) + "</div></div>";
        }).join("") + "</div>",
        '<button class="btn" id="obGo">Start my plan</button>');
      BP.after = function () { $("#obGo").onclick = function () { finishOnboarding(false); }; };
    }
    return h;
  };
  function finishOnboarding(own) {
    var S = BP.S;
    S.settings.unit = D.unit;
    S.settings.bar = D.unit === "lb" ? 20.41 : 20;
    var bw = BP.toKg(D.bw);
    if (bw > 0) { S.profile.bw = bw; S.body.weights.push({ date: BP.today(), kg: bw }); }
    Object.keys(D.est || {}).forEach(function (id) { var e = D.est[id], w = BP.toKg(e.w), r = parseInt(e.r, 10) || 1; if (w > 0) S.profile.estimates[id] = BP.e1rm(w, r); });
    if (!own) setProgram(D.goal, D.days, D.level, D.weekdays, D.split, dayKeysFor(D));
    S.onboarded = true; BP.save(true);
    if (own) BP.go("/builder/new", true); else { BP.go("/home", true); setTimeout(function () { BP.toast("Plan ready. Week 1 starts now."); }, 300); }
  }
  function setProgram(goal, days, level, weekdays, split, dayKeys) {
    BP.S.plan = { type: "program", id: goal + ":" + split, goal: goal, days: days, split: split, dayKeys: dayKeys.slice(), level: level, startedAt: new Date().toISOString(), weekOffset: 0, weekdays: weekdays.slice(), swaps: {} };
  }
  BP.setProgram = setProgram;

  /* ================= Home ================= */
  R.home = function () {
    var S = BP.S, now = new Date(), plan = S.plan, h = '<div class="screen">';
    h += '<div class="topbar"><div class="row">' + BP.markSvg("currentColor") + '<span class="d" style="font-size:22px">Barpath</span></div><button class="iconbtn" data-go="/settings" aria-label="Settings">' + ic("gear") + "</button></div>";
    h += '<div class="eyebrow" style="margin-bottom:10px">' + BP.fmtDate(now, true) + "</div>";
    if (S.active) {
      var a = S.active, done = 0, tot = 0; a.items.forEach(function (it) { it.sets.forEach(function (s) { if (!s.warm) { tot++; if (s.done) done++; } }); });
      h += '<div class="card ink hero"><div class="eyebrow">In progress · ' + BP.fmtDur(Date.now() - a.start) + '</div><div class="d">' + esc(a.title) + '</div><div class="small" style="color:#9097A6">' + done + " of " + tot + ' sets logged</div><div style="margin-top:18px"><button class="btn" data-go="/workout">' + ic("play") + " Resume workout</button></div></div>";
    } else if (plan) {
      var nx = BP.nextUp(), day = nx ? BP.buildDay(nx.dayIdx) : null, wk = BP.planWeek();
      if (day) {
        var lbl = nx.weekDone ? "Week complete · bonus session" : nx.scheduled ? "Today" : "Up next";
        var est = Math.round(day.items.reduce(function (t, it) { return t + it.target.sets * (BP.ex(it.ex).t === "Cardio" ? 6 : 2.6); }, 0) + 5);
        h += '<div class="card ink hero"><div class="eyebrow">' + lbl + (plan.type === "program" ? " · Block " + wk.block + " · Week " + (wk.wib + 1) : "") + "</div>" +
          '<div class="d">' + esc(day.name) + '</div><div class="small" style="color:#9097A6">' + esc(day.focus) + "</div>" +
          '<div class="meta">' + (plan.type === "program" ? '<span class="pill ir">' + wk.week.name + " · RPE " + wk.week.rpe + "</span>" : "") + '<span class="pill">' + day.items.length + ' exercises</span><span class="pill">~' + est + " min</span></div>" +
          (plan.type === "program" ? '<div class="blockbar">' + [0, 1, 2, 3].map(function (i) { return '<i class="' + (i < wk.wib ? "done" : i === wk.wib ? "on" : "") + '"></i>'; }).join("") + "</div>" : "") +
          '<div style="margin-top:18px" class="row"><button class="btn" id="hmStart">' + ic("play") + ' Start workout</button><button class="btn sm secondary" style="height:52px;background:#262A36;color:#F2F3F7;border-color:#262A36" data-go="/day/' + nx.dayIdx + '" aria-label="Preview">' + ic("note") + "</button></div></div>";
        BP.after = function () { $("#hmStart").onclick = function () { BP.startWorkout({ dayIdx: nx.dayIdx }); }; };
      }
    } else {
      h += '<div class="card ink hero"><div class="eyebrow">No active plan</div><div class="d">Pick a plan</div><div class="small" style="color:#9097A6">Choose a program, build a routine, or just log a quick session.</div><div class="stack" style="margin-top:18px"><button class="btn" data-go="/train">Choose a plan</button><button class="btn secondary" id="hmQuick" style="background:#262A36;color:#F2F3F7;border-color:#262A36">Quick workout</button></div></div>';
      BP.after = function () { $("#hmQuick").onclick = function () { BP.startWorkout({ empty: true }); }; };
    }
    h += BP.homeCards ? BP.homeCards() : "";
    // week strip
    var mon = BP.mondayOf(now);
    h += '<div class="section-h"><h2>This week</h2>' + (plan ? '<button id="hmMove">Move a workout</button>' : '<button data-go="/progress/calendar">Calendar</button>') + '</div><div class="weekstrip">';
    for (var i = 0; i < 7; i++) {
      var d = BP.addDays(mon, i), ds = BP.ymd(d), done = BP.sessionOn(ds).length > 0, tr = plan && BP.dayIdxForDate(d) != null;
      var moved = plan && plan.weekMaps && plan.weekMaps[BP.ymd(mon)] && tr && (plan.weekdays || []).indexOf(d.getDay()) < 0;
      h += '<button class="wd ' + (done ? "done " : "") + (tr ? "train " : "") + (ds === BP.today() ? "today" : "") + '" data-wd="' + d.getDay() + '">' + (moved ? '<span class="mv"></span>' : "") + BP.DOW[d.getDay()].charAt(0) + "<b>" + d.getDate() + '</b><span class="dot"></span></button>';
    }
    h += "</div>";
    // stats
    var monthStart = new Date(now.getFullYear(), now.getMonth(), 1), monthN = S.sessions.filter(function (s) { return BP.parseYmd(s.date) >= monthStart; }).length;
    var wkVol = S.sessions.filter(function (s) { return BP.parseYmd(s.date) >= mon; }).reduce(function (t, s) { return t + (s.volume || 0); }, 0);
    h += '<div class="stats" style="margin-top:12px">' + BP.weekRing() + BP.streakStat() + '<div class="stat"><div class="v">' + BP.fmtVol(wkVol) + '</div><div class="l">Volume this week (' + BP.unit() + ")</div></div></div>";
    // weekly progressive-overload score
    var wkS = S.sessions.filter(function (s) { return BP.parseYmd(s.date) >= mon && s.beat; }), bn = 0, bo = 0;
    wkS.forEach(function (s) { bn += s.beat.n; bo += s.beat.of; });
    if (bo) h += '<div class="card" style="margin-top:12px"><div class="row between"><div><div class="eyebrow">Getting better</div><div style="font-weight:700;margin-top:4px">Beat last time on ' + bn + " of " + bo + ' sets this week</div></div><div class="mono" style="font-size:24px;font-weight:700;color:var(--good)">' + Math.round(bn / bo * 100) + '%</div></div><div class="wk-prog"><i style="width:' + Math.round(bn / bo * 100) + '%;background:var(--good)"></i></div></div>';
    h += BP.homeGoals ? BP.homeGoals() : "";
    // PRs
    var prs = Object.keys(S.prs).map(function (k) { return { id: k, p: S.prs[k] }; }).sort(function (a, b) { return a.p.date < b.p.date ? 1 : -1; }).slice(0, 3);
    if (prs.length) {
      h += '<div class="section-h"><h2>Recent PRs</h2><button data-go="/progress/strength">All lifts</button></div><div class="list">' + prs.map(function (x) {
        var e = BP.ex(x.id); return '<button class="li" data-go="/ex/' + x.id + '">' + BP.exIcon(e.ic) + '<div class="grow"><div class="t">' + esc(e.n) + '</div><div class="s">' + BP.fmtW(x.p.w) + " × " + x.p.r + " · " + BP.fmtDate(x.p.date) + '</div></div><div class="mono" style="text-align:right"><div style="font-weight:700">' + BP.fmtW(x.p.e1rm, true) + '</div><div class="small muted">e1RM</div></div></button>';
      }).join("") + "</div>";
    }
    var prevAfter = BP.after;
    BP.after = function () {
      if (prevAfter) prevAfter();
      if (BP.bindHome) BP.bindHome();
      if (BP.updateBadge) BP.updateBadge();
      if ($("#hmMove")) $("#hmMove").onclick = function () { BP.moveSheet(); };
      BP.$$("[data-wd]").forEach(function (b) { b.onclick = function () { if (plan) BP.moveSheet(+b.getAttribute("data-wd")); }; });
    };
    var recent = S.sessions.slice(-3).reverse();
    h += '<div class="section-h"><h2>Recent sessions</h2>' + (S.sessions.length ? '<button data-go="/progress/history">History</button>' : "") + "</div>";
    h += recent.length ? '<div class="list">' + recent.map(sessionRow).join("") + "</div>" : '<div class="empty">Your finished workouts will show up here.</div>';
    return h + "</div>";
  };
  function sessionRow(s) {
    var n = s.items.filter(function (i) { return i.sets.some(function (x) { return x.done !== false && !x.warm; }); }).length;
    return '<button class="li" data-go="/summary/' + s.id + '"><div class="ico" style="font-family:var(--mono);font-weight:700;font-size:13px;display:grid;place-items:center;text-align:center;line-height:1.1">' + BP.fmtDate(s.date).replace(" ", "<br>") + '</div><div class="grow"><div class="t">' + esc(s.title) + '</div><div class="s">' + n + " exercises · " + BP.fmtVol(s.volume || 0) + " " + BP.unit() + (s.prs && s.prs.length ? " · " + s.prs.length + " PR" + (s.prs.length > 1 ? "s" : "") : "") + "</div></div>" + ic("chev", "chev") + "</button>";
  }
  BP.sessionRow = sessionRow;

  /* Day preview */
  R.day = function (idx) {
    idx = +idx; var day = BP.buildDay(idx); if (!day) { BP.go("/train", true); return ""; }
    var h = '<div class="screen no-nav"><div class="topbar"><button class="iconbtn" data-go="back" data-fallback="/train">' + ic("back") + '</button><span class="eyebrow">Day ' + (idx + 1) + '</span><span style="width:40px"></span></div>';
    h += '<h1 class="d" style="font-size:36px;margin:0 0 6px">' + esc(day.name) + '</h1><p class="muted" style="margin:0 0 16px">' + esc(day.focus) + (BP.S.plan.type === "program" ? " · " + day.week.week.name + " week, RPE " + day.week.week.rpe : "") + "</p>";
    h += '<div class="list">' + day.items.map(function (it) {
      var e = BP.ex(it.ex), sg = BP.suggest(e, it.target.reps, it.target.rpe);
      return '<button class="li" data-go="/ex/' + e.id + '">' + BP.exIcon(e.ic) + '<div class="grow"><div class="t">' + esc(e.n) + '</div><div class="s">' + (it.target.presc ? esc(it.target.presc) : it.target.sets + " × " + esc(it.target.reps)) + (sg ? " · " + BP.fmtW(sg) : "") + "</div></div>" + ic("chev", "chev") + "</button>";
    }).join("") + "</div>";
    h += '<div class="ob-foot"><button class="btn" id="dpStart">' + ic("play") + " Start this workout</button></div></div>";
    BP.after = function () { $("#dpStart").onclick = function () { BP.startWorkout({ dayIdx: idx }); }; };
    return h;
  };

  /* ================= Train ================= */
  R.train = function () {
    var S = BP.S, plan = S.plan, h = '<div class="screen"><div class="topbar"><h1 class="d">Train</h1><button class="iconbtn" data-go="/settings">' + ic("gear") + "</button></div>";
    if (plan) {
      var wk = BP.planWeek(), days = BP.planDays(), wm = BP.weekMap(new Date()), wds = [];
      Object.keys(wm).forEach(function (d) { wds[wm[d]] = +d; });
      h += '<div class="card ink"><div class="eyebrow">Current plan</div><div class="d" style="font-size:26px;margin:8px 0 4px">' + esc(plan.type === "program" ? window.BP_GOALS[plan.goal].name : BP.planName()) + "</div>" + (plan.type === "program" ? '<div style="font-weight:700;margin-bottom:4px">' + esc(BP.splitName()) + "</div>" : "");
      if (plan.type === "program") {
        h += '<div class="small" style="color:#9097A6">' + window.BP_LEVELS[plan.level].name + " · Block " + wk.block + ", week " + (wk.wib + 1) + " of 4 · " + wk.week.name + " (RPE " + wk.week.rpe + ")</div>" +
          '<div class="blockbar">' + [0, 1, 2, 3].map(function (i) { return '<i class="' + (i < wk.wib ? "done" : i === wk.wib ? "on" : "") + '"></i>'; }).join("") + '</div><p class="small" style="color:#9097A6;margin:10px 0 0">' + esc(wk.week.note) + " Accessories rotate each block.</p>";
      }
      h += '<div class="row" style="margin-top:14px"><button class="btn sm" id="trChange">Change plan</button><button class="btn sm secondary" id="trMove" style="background:#262A36;color:#F2F3F7;border-color:#262A36">Move a workout</button><button class="btn sm secondary" id="trDays" style="background:#262A36;color:#F2F3F7;border-color:#262A36">Days</button></div></div>';
      h += '<div class="section-h"><h2>This week</h2></div><div class="list">' + days.map(function (d, i) {
        var bd = BP.buildDay(i);
        return '<div class="card flat"><button class="row between" style="width:100%;text-align:left" data-go="/day/' + i + '"><div><div class="eyebrow">' + (wds[i] != null ? BP.DOW[wds[i]] : "Day " + (i + 1)) + '</div><div style="font-weight:750;font-size:17px">' + esc(d.name) + "</div></div>" + ic("chev", "chev") + '</button><div style="margin-top:8px">' +
          bd.items.map(function (it) { return '<div class="exline"><span>' + esc(BP.ex(it.ex).n) + '</span><span class="r">' + (it.target.presc ? "cardio" : it.target.sets + "×" + esc(it.target.reps)) + "</span></div>"; }).join("") + "</div></div>";
      }).join("") + "</div>";
      BP.after = function () { $("#trChange").onclick = changePlanSheet; $("#trDays").onclick = daysSheet; $("#trMove").onclick = function () { BP.moveSheet(); }; };
    } else {
      h += '<div class="card"><div class="d" style="font-size:24px">No plan yet</div><p class="muted small">Pick a periodized program or use one of your routines.</p><button class="btn" id="trChange">Choose a program</button></div>';
      BP.after = function () { $("#trChange").onclick = changePlanSheet; };
    }
    h += '<div class="section-h"><h2>My routines</h2><button data-go="/builder/new">+ New</button></div>';
    h += S.routines.length ? '<div class="list">' + S.routines.map(function (r) {
      var on = plan && plan.type === "routine" && plan.id === r.id;
      return '<button class="li" data-go="/builder/' + r.id + '"><div class="ico">' + ic("note") + '</div><div class="grow"><div class="t">' + esc(r.name) + (on ? ' <span class="pill ir">Active</span>' : "") + '</div><div class="s">' + r.days.length + " day" + (r.days.length > 1 ? "s" : "") + " · " + r.days.reduce(function (t, d) { return t + d.items.length; }, 0) + " exercises</div></div>" + ic("chev", "chev") + "</button>";
    }).join("") + "</div>" : '<div class="empty">Build your own split or a single workout you can reuse.</div>';
    h += '<div class="section-h"><h2>Just train</h2></div><button class="li" id="trQuick"><div class="ico">' + ic("bolt") + '</div><div class="grow"><div class="t">Quick workout</div><div class="s">Start empty and add exercises as you go</div></div>' + ic("chev", "chev") + "</button>";
    var prev = BP.after;
    BP.after = function () { if (prev) prev(); $("#trQuick").onclick = function () { BP.startWorkout({ empty: true }); }; };
    return h + "</div>";
  };
  function changePlanSheet() {
    var S = BP.S, cur = S.plan && S.plan.type === "program" ? S.plan : null;
    var st = { goal: cur ? cur.goal : "powerbuilding", days: cur ? cur.days : 4, level: cur ? cur.level : "I", split: cur ? cur.split : "", custom: cur && cur.split === "custom" ? cur.dayKeys.slice() : [] };
    var wd = function () { return cur && cur.weekdays.length === st.days ? cur.weekdays : window.BP_DEFAULT_DAYS[st.days]; };
    function draw() {
      var old = $("#sheet"), y = old ? old.scrollTop : 0;
      var sh = BP.sheet('<h3 class="d">Change plan</h3><p class="sub">Switching starts a fresh block. Your history and PRs stay.</p>' +
        '<div class="choices">' + Object.keys(G()).map(function (k) { return choice(st.goal === k, G()[k].name, G()[k].blurb, 'data-goal="' + k + '"'); }).join("") + "</div>" +
        '<div class="field" style="margin-top:14px"><label>Days per week</label><div class="seg">' + [2, 3, 4, 5, 6].map(function (n) { return '<button data-n="' + n + '" class="' + (st.days === n ? "on" : "") + '">' + n + "</button>"; }).join("") + "</div></div>" +
        '<div class="field" style="margin-top:12px"><label>Level</label><div class="seg">' + ["B", "I", "E"].map(function (l) { return '<button data-lv="' + l + '" class="' + (st.level === l ? "on" : "") + '">' + LV()[l].name + "</button>"; }).join("") + "</div></div>" +
        '<div class="section-h"><h2>Split</h2></div>' + splitPicker(st, wd()) +
        '<button class="btn" id="cpGo" style="margin-top:14px">Start this plan</button>' +
        (S.routines.length ? '<div class="section-h"><h2>Or use a routine</h2></div><div class="list">' + S.routines.map(function (r) { return '<button class="li" data-rt="' + r.id + '"><div class="grow"><div class="t">' + esc(r.name) + '</div><div class="s">' + r.days.length + " days</div></div>" + ic("chev", "chev") + "</button>"; }).join("") + "</div>" : ""));
      sh.scrollTop = y;
      BP.$$("[data-goal]", sh).forEach(function (b) { b.onclick = function () { st.goal = b.getAttribute("data-goal"); st.split = ""; st.custom = []; draw(); }; });
      BP.$$("[data-n]", sh).forEach(function (b) { b.onclick = function () { st.days = +b.getAttribute("data-n"); st.split = ""; draw(); }; });
      BP.$$("[data-lv]", sh).forEach(function (b) { b.onclick = function () { st.level = b.getAttribute("data-lv"); draw(); }; });
      bindSplitPicker(sh, st, draw);
      $("#cpGo", sh).onclick = function () {
        setProgram(st.goal, st.days, st.level, wd(), st.split, dayKeysFor(st)); BP.save(); BP.closeSheet(); BP.rerender(); BP.toast("New plan started: " + BP.splitName());
      };
      BP.$$("[data-rt]", sh).forEach(function (b) { b.onclick = function () { BP.useRoutine(b.getAttribute("data-rt")); }; });
    }
    draw();
  }
  BP.useRoutine = function (id) {
    var r = BP.routine(id); if (!r) return;
    var n = r.days.length, wd = window.BP_DEFAULT_DAYS[Math.max(3, Math.min(5, n))].slice(0, n);
    if (n < 3) wd = n === 1 ? [1] : [1, 4]; if (n > 5) wd = [1, 2, 3, 4, 5, 6, 0].slice(0, Math.min(7, n));
    BP.S.plan = { type: "routine", id: id, startedAt: new Date().toISOString(), weekOffset: 0, weekdays: wd, swaps: {} };
    BP.save(); BP.closeSheet(); BP.go("/train"); BP.rerender(); BP.toast(r.name + " is now your plan.");
  };
  /* Move a workout to another day: just this week, or every week */
  BP.moveSheet = function (preFrom) {
    var plan = BP.S.plan, mon = BP.mondayOf(new Date()), today = new Date(); today.setHours(0, 0, 0, 0);
    var st = { from: null, to: null };
    var wm = BP.weekMap(new Date()), days = BP.planDays();
    var dateOf = function (dow) { return BP.addDays(mon, (dow + 6) % 7); };
    var doneOn = function (dow) { return BP.sessionOn(BP.ymd(dateOf(dow))).length > 0; };
    if (preFrom != null && wm[preFrom] != null && !doneOn(preFrom)) st.from = preFrom;
    function draw() {
      var old = $("#sheet"), y = old ? old.scrollTop : 0, h;
      var order = [1, 2, 3, 4, 5, 6, 0];
      if (st.from == null) {
        h = '<h3 class="d">Move a workout</h3><p class="sub">Pick the workout you need to move.</p><div class="list">' + order.filter(function (d) { return wm[d] != null; }).map(function (d) {
          var dn = doneOn(d), past = dateOf(d) < today;
          return '<button class="li" data-from="' + d + '" ' + (dn ? "disabled style=\"opacity:.45\"" : "") + '><div class="ico mono" style="font-weight:700;font-size:13px">' + BP.DOW[d] + '</div><div class="grow"><div class="t">' + esc(days[wm[d]].name) + '</div><div class="s">' + (dn ? "Done" : past ? "Missed. Make it up on another day" : BP.fmtDate(dateOf(d))) + "</div></div>" + ic("chev", "chev") + "</button>";
        }).join("") + "</div>";
      } else {
        h = '<div class="eyebrow">Move ' + esc(days[wm[st.from]].name) + " from " + BP.DOW[st.from] + '</div><h3 class="d">To which day?</h3><p class="sub">If that day already has a workout, the two swap.</p><div class="dow">' +
          order.map(function (d) { var past = dateOf(d) < today, has = wm[d] != null && d !== st.from; return '<button data-to="' + d + '" class="' + (st.to === d ? "on" : "") + '" ' + (d === st.from ? "disabled style=\"opacity:.35\"" : "") + '>' + BP.DOW[d].charAt(0) + (has ? '<span style="display:block;width:5px;height:5px;border-radius:50%;background:' + (st.to === d ? "var(--bg)" : "var(--ink)") + ';margin:3px auto 0"></span>' : "") + "</button>"; }).join("") + "</div>" +
          (st.to != null ? '<div class="choices" style="margin-top:16px"><button class="choice" id="mvOnce"><div class="grow"><div class="t">Just this week</div><div class="s">' + BP.DOW[st.from] + " → " + BP.DOW[st.to] + (dateOf(st.to) < today ? " (counts as a make-up)" : "") + ". Next week goes back to normal.</div></div>" + ic("chev", "chev") + '</button><button class="choice" id="mvAll"><div class="grow"><div class="t">Every week</div><div class="s">Change your schedule from now on.</div></div>' + ic("chev", "chev") + "</button></div>" : "") +
          '<button class="btn ghost" id="mvBack" style="margin-top:8px">Pick a different workout</button>';
      }
      var sh = BP.sheet(h); sh.scrollTop = y;
      BP.$$("[data-from]", sh).forEach(function (b) { b.onclick = function () { if (b.disabled) return; st.from = +b.getAttribute("data-from"); draw(); }; });
      BP.$$("[data-to]", sh).forEach(function (b) { b.onclick = function () { st.to = +b.getAttribute("data-to"); draw(); }; });
      var go = function (once) { var name = days[wm[st.from]].name; BP.moveDay(st.from, st.to, once); BP.save(); BP.closeSheet(); BP.rerender(); BP.toast(name + " moved to " + BP.DOW[st.to] + (once ? " this week." : " every week.")); };
      if ($("#mvOnce", sh)) { $("#mvOnce", sh).onclick = function () { go(true); }; $("#mvAll", sh).onclick = function () { go(false); }; }
      if ($("#mvBack", sh)) $("#mvBack", sh).onclick = function () { st.from = null; st.to = null; draw(); };
    }
    draw();
  };
  function daysSheet() {
    var plan = BP.S.plan, n = BP.planDays().length, sel = (plan.weekdays || []).slice();
    function draw() {
      var sh = BP.sheet('<h3 class="d">Training days</h3><p class="sub">Pick ' + n + ' days. Workouts follow this order through the week.</p><div class="dow">' +
        [1, 2, 3, 4, 5, 6, 0].map(function (d) { return '<button data-d="' + d + '" class="' + (sel.indexOf(d) >= 0 ? "on" : "") + '">' + BP.DOW[d].charAt(0) + "</button>"; }).join("") +
        '</div><button class="btn" style="margin-top:18px" id="dsOk" ' + (sel.length === n ? "" : "disabled") + ">Save days</button>");
      BP.$$("[data-d]", sh).forEach(function (b) { b.onclick = function () { var d = +b.getAttribute("data-d"), i = sel.indexOf(d); if (i >= 0) sel.splice(i, 1); else if (sel.length < n) sel.push(d); else { sel.shift(); sel.push(d); } draw(); }; });
      $("#dsOk", sh).onclick = function () { plan.weekdays = sel.slice(); delete plan.dayAt; plan.weekMaps = {}; BP.save(); BP.closeSheet(); BP.rerender(); };
    }
    draw();
  }

  /* ================= Library ================= */
  var LIB = { q: "", g: "All", e: "All" };
  function filterEx(st) {
    var q = st.q.trim().toLowerCase();
    return BP.allEx().filter(function (e) {
      if (st.g !== "All" && (st.g === "Custom" ? !e.custom : e.g !== st.g)) return false;
      if (st.e !== "All" && e.e !== st.e) return false;
      if (q && (e.n + " " + e.p + " " + e.s + " " + e.e).toLowerCase().indexOf(q) < 0) return false;
      return true;
    }).sort(function (a, b) { return a.n < b.n ? -1 : 1; });
  }
  function exRow(e, attr) {
    return '<button class="li" ' + attr + ">" + BP.exIcon(e.ic) + '<div class="grow"><div class="t">' + esc(e.n) + '</div><div class="s">' + esc(e.g) + " · " + esc(e.e) + (e.custom ? " · Custom" : "") + "</div></div>" + ic("chev", "chev") + "</button>";
  }
  function libControls(st, prefix) {
    var groups = ["All"].concat(BP.GROUPS); if (BP.S.customEx.length) groups.push("Custom");
    return '<div class="searchbox">' + ic("search") + '<input id="' + prefix + 'Q" type="search" placeholder="Search ' + BP.allEx().length + ' exercises" value="' + esc(st.q) + '"></div>' +
      '<div class="chips" id="' + prefix + 'G">' + groups.map(function (g) { return '<button class="chip ' + (st.g === g ? "on" : "") + '" data-g="' + esc(g) + '">' + esc(g) + "</button>"; }).join("") + "</div>" +
      '<div class="chips" id="' + prefix + 'E" style="margin-top:6px">' + ["All"].concat(BP.EQUIP).map(function (g) { return '<button class="chip ' + (st.e === g ? "on" : "") + '" data-e="' + esc(g) + '" style="font-size:12.5px;padding:6px 12px">' + (g === "All" ? "Any equipment" : esc(g)) + "</button>"; }).join("") + "</div>";
  }
  function bindLib(root, st, prefix, redraw) {
    var q = $("#" + prefix + "Q", root);
    q.oninput = function () { st.q = q.value; redraw(true); };
    BP.$$("[data-g]", root).forEach(function (b) { b.onclick = function () { st.g = b.getAttribute("data-g"); redraw(); }; });
    BP.$$("[data-e]", root).forEach(function (b) { b.onclick = function () { st.e = b.getAttribute("data-e"); redraw(); }; });
  }
  R.library = function () {
    var list = filterEx(LIB);
    var h = '<div class="screen"><div class="topbar"><h1 class="d">Library</h1><button class="iconbtn" data-go="/custom-ex/new" aria-label="New exercise">' + ic("plus") + "</button></div>" +
      libControls(LIB, "lb") + '<div class="row between small muted" style="margin:14px 2px 8px"><span id="lbN">' + list.length + ' exercises</span></div><div class="list" id="lbList">' + list.map(function (e) { return exRow(e, 'data-go="/ex/' + e.id + '"'); }).join("") + "</div></div>";
    BP.after = function () {
      bindLib(document, LIB, "lb", function (keepFocus) {
        if (keepFocus) { var l = filterEx(LIB); $("#lbN").textContent = l.length + " exercises"; $("#lbList").innerHTML = l.map(function (e) { return exRow(e, 'data-go="/ex/' + e.id + '"'); }).join("") || '<div class="empty">No matches. Try another word, or add it as a custom exercise.</div>'; BP.hydrateIcons($("#lbList")); }
        else BP.rerender();
      });
    };
    return h;
  };
  /* Picker sheet: cb(exId) */
  BP.pickExercise = function (opts, cb) {
    var st = { q: "", g: (opts && opts.group) || "All", e: "All" };
    function draw(soft) {
      var list = filterEx(st);
      var rows = list.slice(0, 120).map(function (e) { return exRow(e, 'data-pick="' + e.id + '"'); }).join("") || '<div class="empty">No matches.</div>';
      if (soft) { var L = $("#pkList"); L.innerHTML = rows; bindRows(); BP.hydrateIcons(L); return; }
      var sh = BP.sheet('<h3 class="d">' + esc((opts && opts.title) || "Add exercise") + "</h3>" + libControls(st, "pk") + '<div class="list" id="pkList" style="margin-top:12px">' + rows + '</div><button class="btn secondary" style="margin-top:12px" id="pkNew">' + ic("plus") + " Create a custom exercise</button>");
      bindLib(sh, st, "pk", draw); bindRows();
      $("#pkNew", sh).onclick = function () { BP.customExSheet(null, function (id) { cb(id); }); };
    }
    function bindRows() { BP.$$("[data-pick]").forEach(function (b) { b.onclick = function () { BP.closeSheet(); cb(b.getAttribute("data-pick")); }; }); }
    draw();
  };

  /* ================= Exercise detail ================= */
  R.ex = function (id) {
    var e = BP.ex(id), cues = (window.BP_CUES || {})[e.ic] || window.BP_CUES.fallback || [], hist = BP.exHistory(id), pr = BP.S.prs[id];
    var h = '<div class="screen no-nav"><div class="topbar"><button class="iconbtn" data-go="back" data-fallback="/library">' + ic("back") + "</button>" + (e.custom ? '<button class="iconbtn" data-go="/custom-ex/' + e.id + '">' + ic("edit") + "</button>" : '<span style="width:40px"></span>') + "</div>";
    h += BP.exIcon(e.ic, "lg");
    h += '<h1 class="d" style="font-size:32px;margin:16px 0 8px">' + esc(e.n) + '</h1><div class="row" style="flex-wrap:wrap;gap:6px"><span class="pill ink">' + esc(e.g) + '</span><span class="pill">' + esc(e.e) + '</span><span class="pill">' + esc(e.t) + '</span><span class="pill">' + ({ B: "Beginner", I: "Intermediate", A: "Advanced" })[e.l] + "</span></div>";
    h += '<div class="card flat" style="margin-top:16px"><div class="row between"><div><div class="eyebrow">Primary</div><div style="font-weight:650">' + esc(e.p || "—") + '</div></div><div style="text-align:right"><div class="eyebrow">Secondary</div><div style="font-weight:650">' + esc(e.s || "—") + "</div></div></div></div>";
    if (!BP.isTimed(e)) {
      h += '<div class="stats" style="margin-top:12px;grid-template-columns:1fr 1fr"><div class="stat"><div class="v">' + (pr ? BP.fmtW(pr.e1rm, true) : "—") + '</div><div class="l">Best e1RM (' + BP.unit() + ')</div></div><div class="stat"><div class="v">' + (pr ? BP.fmtW(pr.w, true) + "×" + pr.r : "—") + '</div><div class="l">PR set' + (pr ? " · " + BP.fmtDate(pr.date) : "") + "</div></div></div>";
      if (hist.length > 1) h += '<div class="card flat" style="margin-top:12px"><div class="eyebrow">Estimated 1RM</div>' + BP.lineChart(hist.slice(-20).map(function (x) { return { x: x.date, y: BP.toDisp(x.e1rm) }; })) + "</div>";
    }
    if (!BP.isTimed(e) && e.t !== "Cardio") {
      var eg = (BP.S.goals || []).filter(function (g) { return g.ex === id; })[0];
      h += '<div class="section-h"><h2>Goal</h2>' + (eg ? "" : '<button id="exGoal">+ Set a goal</button>') + "</div>" + (eg ? '<div class="list">' + BP.goalRow(eg) + "</div>" : '<p class="small muted" style="margin:0">Set a target and Barpath shows the weekly pace to get there.</p>');
      var stl = BP.stallOf(id); if (stl) h += '<div class="card flat" style="margin-top:12px;border-color:var(--amber)"><b>Stalled for 3 sessions</b><div class="small muted">Best recent ' + BP.fmtW(stl.recent) + " vs " + BP.fmtW(stl.best) + " before. Next workout will offer a fix.</div></div>";
      var prevA = BP.after; BP.after = function () { if (prevA) prevA(); if ($("#exGoal")) $("#exGoal").onclick = function () { BP.goalSheet(id); }; BP.$$("[data-goal-edit]").forEach(function (b) { b.onclick = function () { BP.goalSheet(null, b.getAttribute("data-goal-edit")); }; }); };
    }
    if (cues.length) h += '<div class="section-h"><h2>Form cues</h2></div><div class="card flat"><ol class="cues">' + cues.map(function (c) { return "<li>" + esc(c) + "</li>"; }).join("") + "</ol></div>";
    h += '<div class="section-h"><h2>History</h2></div>';
    h += hist.length ? '<div class="list">' + hist.slice(-8).reverse().map(function (x) {
      return '<div class="card flat"><div class="row between"><b>' + BP.fmtDate(x.date, true) + '</b><span class="mono small muted">' + BP.fmtVol(x.vol) + " " + BP.unit() + '</span></div><div class="mono small" style="margin-top:6px">' + x.sets.map(function (s) { return (s.w > 0 ? BP.fmtW(s.w, true) + "×" : "") + s.r + (s.rpe ? " @" + s.rpe : ""); }).join(" · ") + "</div></div>";
    }).join("") + "</div>" : '<div class="empty">No sets logged yet.</div>';
    return h + "</div>";
  };

  /* ================= Custom exercise ================= */
  function iconChoices(group) {
    var seen = {}, out = [];
    (window.BP_EXERCISES || []).forEach(function (e) { if ((!group || e.g === group) && !seen[e.ic]) { seen[e.ic] = 1; out.push(e.ic); } });
    if (!seen.fallback) out.push("fallback");
    return out;
  }
  BP.customExSheet = function (existing, cb) {
    var st = existing ? JSON.parse(JSON.stringify(existing)) : { n: "", g: "Chest", e: "Dumbbell", t: "Compound", p: "", s: "", ic: "", l: "B" };
    function draw() {
      var icons = iconChoices(st.g); if (!st.ic || icons.indexOf(st.ic) < 0) st.ic = icons[0];
      var sh = BP.sheet('<h3 class="d">' + (existing ? "Edit exercise" : "New exercise") + '</h3><div class="stack">' +
        '<div class="field"><label>Name</label><input id="ceN" value="' + esc(st.n) + '" placeholder="e.g. Seated cable fly"></div>' +
        '<div class="field-row"><div class="field"><label>Muscle group</label><select id="ceG">' + BP.GROUPS.map(function (g) { return "<option " + (g === st.g ? "selected" : "") + ">" + esc(g) + "</option>"; }).join("") + '</select></div><div class="field"><label>Equipment</label><select id="ceE">' + BP.EQUIP.map(function (g) { return "<option " + (g === st.e ? "selected" : "") + ">" + esc(g) + "</option>"; }).join("") + "</select></div></div>" +
        '<div class="field"><label>Type</label><div class="seg" id="ceT">' + ["Compound", "Isolation", "Cardio"].map(function (t) { return '<button data-t="' + t + '" class="' + (st.t === t ? "on" : "") + '">' + t + "</button>"; }).join("") + "</div></div>" +
        '<div class="field"><label>Primary muscle (optional)</label><input id="ceP" value="' + esc(st.p) + '" placeholder="e.g. Upper chest"></div>' +
        '<div class="field"><label>Icon</label><div class="row" style="flex-wrap:wrap;gap:8px" id="ceI">' + icons.slice(0, 12).map(function (s) { return '<button data-icn="' + s + '" style="border-radius:16px;outline:' + (st.ic === s ? "2.5px solid var(--ir)" : "none") + '">' + BP.exIcon(s) + "</button>"; }).join("") + "</div></div>" +
        '<button class="btn" id="ceSave">Save exercise</button>' + (existing ? '<button class="btn ghost" id="ceDel">Delete exercise</button>' : "") + "</div>");
      var sync = function () { st.n = $("#ceN").value; st.p = $("#ceP").value; };
      $("#ceG", sh).onchange = function () { sync(); st.g = this.value; draw(); };
      $("#ceE", sh).onchange = function () { st.e = this.value; };
      BP.$$("[data-t]", sh).forEach(function (b) { b.onclick = function () { sync(); st.t = b.getAttribute("data-t"); draw(); }; });
      BP.$$("[data-icn]", sh).forEach(function (b) { b.onclick = function () { sync(); st.ic = b.getAttribute("data-icn"); draw(); }; });
      $("#ceSave", sh).onclick = function () {
        sync(); var name = st.n.trim(); if (!name) { BP.toast("Give it a name first."); return; }
        if (!existing) {
          var id = "c-" + BP.slugName(name), n = 1; while (BP.allEx().some(function (x) { return x.id === id; })) id = "c-" + BP.slugName(name) + "-" + (++n);
          st.id = id; st.custom = true; st.n = name; BP.S.customEx.push(st);
        } else { Object.assign(BP.S.customEx.filter(function (x) { return x.id === existing.id; })[0], st, { n: name }); }
        BP.rebuildIndex(); BP.save(); BP.closeSheet(); BP.toast("Saved " + name + ".");
        if (cb) cb(st.id); else BP.rerender();
      };
      if (existing) $("#ceDel", sh).onclick = function () {
        BP.S.customEx = BP.S.customEx.filter(function (x) { return x.id !== existing.id; }); BP.rebuildIndex(); BP.save(); BP.closeSheet(); BP.go("/library", true);
      };
    }
    draw();
  };
  R["custom-ex"] = function (id) {
    var ex = id && id !== "new" ? BP.S.customEx.filter(function (x) { return x.id === id; })[0] : null;
    BP.after = function () { BP.customExSheet(ex, function (nid) { BP.go("/ex/" + nid, true); }); };
    return R.library();
  };

  /* ================= Routine builder ================= */
  var B = null;
  R.builder = function (id) {
    if (!B || B.id !== id) {
      var r = id !== "new" ? BP.routine(id) : null;
      B = { id: id, day: 0, r: r ? JSON.parse(JSON.stringify(r)) : { id: "r" + BP.uid(), name: "", days: [{ name: "Day 1", items: [] }] } };
    }
    var r = B.r, day = r.days[B.day] || r.days[0];
    var h = '<div class="screen no-nav"><div class="topbar"><button class="iconbtn" id="bdBack">' + ic("back") + '</button><span class="eyebrow">' + (id === "new" ? "New routine" : "Edit routine") + "</span>" + (id !== "new" ? '<button class="iconbtn" id="bdDel">' + ic("trash") + "</button>" : '<span style="width:40px"></span>') + "</div>";
    h += '<input id="bdName" placeholder="Routine name, e.g. Arm day" value="' + esc(r.name) + '" style="font-size:20px;font-weight:700;margin-bottom:12px">';
    h += '<div class="chips">' + r.days.map(function (d, i) { return '<button class="chip ' + (i === B.day ? "on" : "") + '" data-day="' + i + '">' + esc(d.name) + "</button>"; }).join("") + '<button class="chip" id="bdAddDay">+ Day</button></div>';
    h += '<div class="row" style="margin:12px 0"><input id="bdDayName" value="' + esc(day.name) + '" class="grow" style="padding:10px 12px">' + (r.days.length > 1 ? '<button class="iconbtn" id="bdDelDay" aria-label="Remove day">' + ic("trash") + "</button>" : "") + "</div>";
    var LET = ssLetters(day.items);
    h += '<div class="list" id="bdItems">' + (day.items.length ? day.items.map(function (it, i) {
      var e = BP.ex(it.ex), ss = LET[i];
      return '<div class="b-item" ' + (ss ? 'style="border-left:4px solid var(--amber)"' : "") + ">" + BP.exIcon(e.ic) + '<div class="grow"><div style="font-weight:650;font-size:14px">' + (ss ? '<span class="ss-tag">' + ss + "</span> " : "") + esc(e.n) + '</div><div class="row" style="gap:6px;margin-top:6px"><input class="mini" inputmode="numeric" data-sets="' + i + '" value="' + it.sets + '" aria-label="Sets"><span class="muted small">sets ×</span><input class="mini" data-reps="' + i + '" value="' + esc(it.reps) + '" aria-label="Reps" style="width:70px"></div></div>' +
        '<div style="display:grid;gap:4px"><button class="iconbtn ghost" style="width:30px;height:30px" data-up="' + i + '">' + ic("up") + '</button><button class="iconbtn ghost" style="width:30px;height:30px" data-ss="' + i + '" title="Superset with next">' + ic("link") + '</button><button class="iconbtn ghost" style="width:30px;height:30px" data-rm="' + i + '">' + ic("x") + "</button></div></div>";
    }).join("") : '<div class="empty">Add exercises to this day.</div>') + "</div>";
    h += '<button class="btn secondary" style="margin-top:12px" id="bdAdd">' + ic("plus") + ' Add exercise</button><p class="small muted">Tip: tap ' + ic("link").replace('class=""', 'style="width:14px;height:14px;vertical-align:-2px"') + " to superset an exercise with the one below it.</p>";
    h += '<div class="ob-foot stack"><button class="btn" id="bdSave">Save routine</button><div class="row"><button class="btn secondary" id="bdStart">' + ic("play") + ' Start now</button><button class="btn secondary" id="bdUse">Use as plan</button></div></div></div>';
    BP.after = function () {
      var sync = function () {
        r.name = $("#bdName").value; day.name = $("#bdDayName").value || day.name;
        BP.$$("[data-sets]").forEach(function (i) { day.items[+i.getAttribute("data-sets")].sets = BP.clamp(parseInt(i.value, 10) || 3, 1, 12); });
        BP.$$("[data-reps]").forEach(function (i) { day.items[+i.getAttribute("data-reps")].reps = i.value || "8–12"; });
      };
      var redraw = function () { sync(); BP.rerender(); };
      $("#bdBack").onclick = function () { B = null; BP.back("/train"); };
      BP.$$("[data-day]").forEach(function (b) { b.onclick = function () { sync(); B.day = +b.getAttribute("data-day"); BP.rerender(); }; });
      $("#bdAddDay").onclick = function () { sync(); r.days.push({ name: "Day " + (r.days.length + 1), items: [] }); B.day = r.days.length - 1; BP.rerender(); };
      if ($("#bdDelDay")) $("#bdDelDay").onclick = function () { sync(); r.days.splice(B.day, 1); B.day = 0; BP.rerender(); };
      $("#bdAdd").onclick = function () { sync(); BP.pickExercise({}, function (exId) { var e = BP.ex(exId); day.items.push({ ex: exId, sets: e.t === "Cardio" ? 1 : 3, reps: e.t === "Cardio" ? "20 min" : e.t === "Isolation" ? "10–15" : "6–10" }); BP.rerender(); }); };
      BP.$$("[data-rm]").forEach(function (b) { b.onclick = function () { sync(); day.items.splice(+b.getAttribute("data-rm"), 1); regroup(day); BP.rerender(); }; });
      BP.$$("[data-up]").forEach(function (b) { b.onclick = function () { sync(); var i = +b.getAttribute("data-up"); if (i > 0) { var t = day.items[i]; day.items[i] = day.items[i - 1]; day.items[i - 1] = t; } regroup(day); BP.rerender(); }; });
      BP.$$("[data-ss]").forEach(function (b) { b.onclick = function () { sync(); toggleSS(day.items, +b.getAttribute("data-ss")); BP.rerender(); }; });
      var doSave = function () {
        sync(); if (!r.name.trim()) r.name = r.days.length === 1 ? (r.days[0].name || "My workout") : "My routine";
        r.days = r.days.filter(function (d, i) { return d.items.length || i === 0; });
        var i = BP.S.routines.findIndex(function (x) { return x.id === r.id; });
        if (i >= 0) BP.S.routines[i] = r; else BP.S.routines.push(r);
        BP.save(); B.id = r.id; return r;
      };
      $("#bdSave").onclick = function () { doSave(); B = null; BP.toast("Routine saved."); BP.go("/train", true); };
      $("#bdStart").onclick = function () { if (!day.items.length) { BP.toast("Add an exercise first."); return; } var rr = doSave(); B = null; BP.startWorkout({ routine: rr.id, dayIdx: rr.days.indexOf(day) < 0 ? 0 : rr.days.indexOf(day) }); };
      $("#bdUse").onclick = function () { if (!day.items.length) { BP.toast("Add an exercise first."); return; } var rr = doSave(); B = null; BP.useRoutine(rr.id); };
      if ($("#bdDel")) $("#bdDel").onclick = function () {
        BP.confirm("Delete routine?", "Your logged sessions stay in your history.", "Delete", function () {
          BP.S.routines = BP.S.routines.filter(function (x) { return x.id !== r.id; });
          if (BP.S.plan && BP.S.plan.type === "routine" && BP.S.plan.id === r.id) BP.S.plan = null;
          BP.save(); B = null; BP.go("/train", true);
        }, true);
      };
    };
    return h;
  };
  /* supersets: item.link = "superset with the next item"; letters are derived */
  function toggleSS(items, i) {
    if (i >= items.length - 1) { BP.toast("Move another exercise below it first."); return; }
    items[i].link = !items[i].link;
  }
  function ssLetters(items) {
    var out = [], letter = 64, inRun = false;
    for (var i = 0; i < items.length; i++) {
      var linkedPrev = i > 0 && items[i - 1].link, linkedNext = items[i].link && i < items.length - 1;
      if (linkedNext || linkedPrev) { if (!linkedPrev) letter++; out.push(String.fromCharCode(letter)); } else out.push(null);
    }
    return out;
  }
  function regroup(day) { if (day.items.length) day.items[day.items.length - 1].link = false; }
  BP.toggleSS = toggleSS; BP.ssLetters = ssLetters; BP.regroup = regroup;

  /* ================= Settings ================= */
  R.settings = function () {
    var S = BP.S, st = S.settings, plan = S.plan;
    var sw = function (k, t, s) { return '<div class="setting"><div class="grow"><div class="t">' + t + '</div><div class="s">' + s + '</div></div><button class="switch ' + (st[k] ? "on" : "") + '" data-sw="' + k + '" aria-label="' + t + '"></button></div>'; };
    var stp = function (k, t, s, val) { return '<div class="setting"><div class="grow"><div class="t">' + t + '</div><div class="s">' + s + '</div></div><div class="stepper"><button data-dec="' + k + '">−</button><span>' + val + '</span><button data-inc="' + k + '">+</button></div></div>'; };
    var h = '<div class="screen no-nav"><div class="topbar"><button class="iconbtn" data-go="back" data-fallback="/home">' + ic("back") + '</button><h1 class="d" style="font-size:24px">Settings</h1><span style="width:40px"></span></div>';
    h += '<div class="card flat"><div class="setting"><div class="grow"><div class="t">Units</div></div><div class="seg" style="width:140px"><button data-unit="kg" class="' + (st.unit === "kg" ? "on" : "") + '">kg</button><button data-unit="lb" class="' + (st.unit === "lb" ? "on" : "") + '">lb</button></div></div>' +
      stp("bar", "Barbell weight", "Used for warm-ups and the plate math", BP.fmtW(st.bar)) +
      '<div class="setting"><div class="grow"><div class="t">Bodyweight</div><div class="s">Log it any time in Progress → Body</div></div><input id="stBw" inputmode="decimal" style="width:96px;text-align:center" value="' + (S.profile.bw ? BP.toDisp(S.profile.bw) : "") + '" placeholder="' + st.unit + '"></div></div>';
    h += '<div class="section-h"><h2>Workout</h2></div><div class="card flat">' +
      sw("autoRest", "Auto rest timer", "Starts after every logged set") +
      stp("restMain", "Rest for compound lifts", "Squats, presses, pulls", BP.fmtClock(st.restMain)) +
      stp("restAcc", "Rest for accessories", "Isolation and smaller lifts", BP.fmtClock(st.restAcc)) +
      sw("askRPE", "Ask for RPE", "Rate each set's effort, 6–10") +
      sw("warmups", "Warm-up sets", "Added automatically before heavy barbell lifts") +
      sw("checkin", "Pre-workout check-in", "Sleep, energy, soreness. Eases targets on rough days") +
      sw("smallPlates", "Small plates", "Smaller jumps: " + (st.unit === "lb" ? "2.5 lb" : "1.25 kg") + " steps, so upper-body lifts keep moving") +
      sw("haptics", "Haptics", "Vibrate on sets, timers and PRs") + "</div>";
    if (plan && plan.type === "program") {
      var wk = BP.planWeek();
      h += '<div class="section-h"><h2>Plan</h2></div><div class="card flat"><div class="setting"><div class="grow"><div class="t">Current week</div><div class="s">Block ' + wk.block + " · week " + (wk.wib + 1) + " · " + wk.week.name + '</div></div><div class="stepper"><button id="wkDec">−</button><button id="wkInc">+</button></div></div>' +
        '<div class="setting"><div class="grow"><div class="t">Level</div></div><div class="seg" style="width:180px">' + ["B", "I", "E"].map(function (l) { return '<button data-plv="' + l + '" class="' + (plan.level === l ? "on" : "") + '">' + l + "</button>"; }).join("") + "</div></div>" +
        '<div class="setting"><div class="grow"><div class="t">Saved swaps</div><div class="s">' + Object.keys(plan.swaps || {}).length + ' exercises replaced for this plan</div></div><button class="btn sm secondary" id="stSwaps">Reset</button></div></div>';
    }
    h += '<div class="section-h"><h2>Habits</h2></div><div class="card flat">' +
      '<div class="setting"><div class="grow"><div class="t">Workout reminders</div><div class="s">Adds your training days to Calendar with alerts</div></div><button class="btn sm secondary" id="stRem">' + ic("calendar") + '</button></div>' +
      '<div class="setting"><div class="grow"><div class="t">Lift goals</div><div class="s">' + ((S.goals || []).filter(function (g) { return !g.achieved; }).length || "No") + ' active goals</div></div><button class="btn sm secondary" data-go="/progress/goals">' + ic("target") + "</button></div>" +
      (BP.isStandalone && !BP.isStandalone() ? '<div class="setting"><div class="grow"><div class="t">Install the app</div><div class="s">' + (/iPhone|iPad/.test(navigator.userAgent) ? "Share → Add to Home Screen" : "Use your browser menu → Install app") + "</div></div></div>" : "") + "</div>";
    h += '<div class="section-h"><h2>Data</h2></div><div class="card flat">' +
      '<div class="setting"><div class="grow"><div class="t">Export backup</div><div class="s">Download all your data as a JSON file</div></div><button class="btn sm secondary" id="stExp">' + ic("download") + '</button></div>' +
      '<div class="setting"><div class="grow"><div class="t">Import backup</div><div class="s">Barpath 1.x and 2.x files work</div></div><button class="btn sm secondary" id="stImp">' + ic("upload") + '</button><input type="file" id="stFile" accept="application/json,.json" class="hidden"></div>' +
      '<div class="setting"><div class="grow"><div class="t">Erase everything</div><div class="s">Start over on this device</div></div><button class="btn sm dark" id="stReset">Erase</button></div></div>';
    h += '<p class="center small muted" style="margin-top:24px">' + BP.markSvg("currentColor") + "<br>Barpath " + BP.VERSION + " · Data stays on this device</p></div>";
    BP.after = function () {
      BP.$$("[data-sw]").forEach(function (b) { b.onclick = function () { var k = b.getAttribute("data-sw"); st[k] = !st[k]; BP.save(); b.classList.toggle("on", st[k]); BP.buzz(); }; });
      BP.$$("[data-unit]").forEach(function (b) { b.onclick = function () { st.unit = b.getAttribute("data-unit"); st.bar = st.unit === "lb" ? 20.41 : 20; BP.save(); BP.rerender(); }; });
      var step = { bar: [5 * 0.453592, 2.5], restMain: [15, 15], restAcc: [15, 15] };
      var bump = function (k, dir) {
        if (k === "bar") st.bar = Math.max(0, st.bar + dir * (st.unit === "lb" ? step.bar[0] : step.bar[1]));
        else st[k] = BP.clamp(st[k] + dir * 15, 15, 600);
        BP.save(); BP.rerender();
      };
      BP.$$("[data-inc]").forEach(function (b) { b.onclick = function () { bump(b.getAttribute("data-inc"), 1); }; });
      BP.$$("[data-dec]").forEach(function (b) { b.onclick = function () { bump(b.getAttribute("data-dec"), -1); }; });
      $("#stBw").onchange = function () { var kg = BP.toKg(this.value); if (kg > 0) { S.profile.bw = kg; S.body.weights = S.body.weights.filter(function (w) { return w.date !== BP.today(); }); S.body.weights.push({ date: BP.today(), kg: kg }); BP.save(); BP.toast("Bodyweight saved."); } };
      if ($("#wkInc")) {
        $("#wkInc").onclick = function () { plan.weekOffset = (plan.weekOffset || 0) + 1; BP.save(); BP.rerender(); };
        $("#wkDec").onclick = function () { if (BP.planWeek().idx > 0) { plan.weekOffset = (plan.weekOffset || 0) - 1; BP.save(); BP.rerender(); } };
        BP.$$("[data-plv]").forEach(function (b) { b.onclick = function () { plan.level = b.getAttribute("data-plv"); BP.save(); BP.rerender(); }; });
        $("#stSwaps").onclick = function () { plan.swaps = {}; BP.save(); BP.rerender(); BP.toast("Swaps cleared. The original exercises are back."); };
      }
      $("#stExp").onclick = BP.exportData;
      $("#stRem").onclick = function () { BP.reminderSheet(); };
      $("#stImp").onclick = function () { $("#stFile").click(); };
      $("#stFile").onchange = function () { if (this.files[0]) BP.importFile(this.files[0]); };
      $("#stReset").onclick = function () { BP.confirm("Erase everything?", "This deletes your plan, history and PRs from this device. Export a backup first if you might want it.", "Erase all data", function () { localStorage.removeItem("barpath:v2"); localStorage.removeItem("barpath:v1"); BP.load(); BP.go("/welcome", true); BP.render(); }, true); };
    };
    return h;
  };
  BP.exportData = function () {
    var name = "barpath-backup-" + BP.today() + ".json", text = JSON.stringify(BP.S, null, 1);
    var blob = new Blob([text], { type: "application/json" });
    var file = null; try { file = new File([blob], name, { type: "application/json" }); } catch (e) {}
    var download = function () {
      var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name;
      document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
      BP.toast("Backup downloaded.");
    };
    // Phones: share sheet → Save to Files / AirDrop / Drive. Desktop: download.
    if (file && navigator.canShare && navigator.canShare({ files: [file] }) && /iPhone|iPad|Android/i.test(navigator.userAgent)) {
      navigator.share({ files: [file], title: "Barpath backup" }).then(function () { BP.toast("Backup saved."); }).catch(function (e) { if (!e || e.name !== "AbortError") download(); });
    } else download();
  };
  BP.importFile = function (file) {
    var rd = new FileReader();
    rd.onload = function () {
      try {
        var o = JSON.parse(rd.result), s;
        if (o && o.v === 2) s = o; else if (o && (o.history || o.activeProgram || o.exerciseHistory)) s = BP._migrate(o); else throw new Error("bad");
        BP.confirm("Replace your data?", "This replaces everything on this device with the backup (" + (s.sessions || []).length + " sessions).", "Import backup", function () {
          localStorage.setItem("barpath:v2", JSON.stringify(s)); BP.load(); BP.toast("Backup imported."); BP.go("/home", true); BP.render();
        });
      } catch (e) { BP.toast("That file isn't a Barpath backup."); }
    };
    rd.readAsText(file);
  };
  document.addEventListener("click", function (ev) {
    if (ev.target.closest("#wlImport")) {
      var f = document.createElement("input"); f.type = "file"; f.accept = ".json,application/json";
      f.onchange = function () { if (f.files[0]) BP.importFile(f.files[0]); }; f.click();
    }
  });
})();
