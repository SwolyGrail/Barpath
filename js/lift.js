/* Barpath 2.0 Lift mode: workout logging, RPE, rest timer, plates, supersets, swaps, PRs, summary, share card. */
(function () {
  "use strict";
  var BP = window.BP, $ = BP.$, esc = BP.esc, ic = BP.ic, R = BP.routes;

  /* ================= Start ================= */
  BP.startWorkout = function (opts) {
    var S = BP.S;
    if (S.active) {
      BP.confirm("Workout in progress", "You already have a workout open. Resume it, or discard it and start this one?", "Discard and start new", function () { S.active = null; BP.startWorkout(opts); }, true);
      var sh = $("#sheet"); var b = document.createElement("button"); b.className = "btn"; b.textContent = "Resume current workout"; b.style.marginTop = "10px";
      b.onclick = function () { BP.closeSheet(); BP.go("/workout"); }; $(".stack", sh).prepend(b);
      return;
    }
    var a = { id: "s" + BP.uid(), start: Date.now(), date: BP.today(), title: "Quick workout", items: [], base: {}, note: "" };
    if (opts.routine) {
      var r = BP.routine(opts.routine), d = r.days[opts.dayIdx || 0];
      a.title = r.days.length > 1 ? d.name : r.name; a.routineId = r.id; a.routineDay = opts.dayIdx || 0;
      var fake = { type: "routine", id: r.id, startedAt: new Date().toISOString(), swaps: {} };
      a.items = BP.buildDay(opts.dayIdx || 0, new Date(), fake).items;
      if (S.plan && S.plan.type === "routine" && S.plan.id === r.id) { a.planKey = BP.planKey(); a.dayIdx = opts.dayIdx || 0; a.items = BP.buildDay(opts.dayIdx || 0).items; }
    } else if (opts.dayIdx != null && S.plan) {
      var day = BP.buildDay(opts.dayIdx);
      a.title = day.name; a.items = day.items; a.planKey = BP.planKey(); a.dayIdx = opts.dayIdx;
      if (S.plan.type === "program") { a.week = day.week.idx; a.weekName = day.week.week.name; }
      if (S.plan.type === "routine") a.routineId = S.plan.id;
    }
    var barbells = 0;
    a.items.forEach(function (it) {
      var e = BP.ex(it.ex); fillSets(it, e);
      if (S.settings.warmups && barbells < 2 && e.t === "Compound" && /Barbell|Trap Bar/.test(e.e) && !it.target.deload) {
        var wu = BP.warmups(it.sug, e); if (wu.length) { it.sets = wu.concat(it.sets); barbells++; }
      }
    });
    S.active = a; BP.save(true);
    BP.go("/workout");
  };
  function fillSets(it, e) {
    var t = it.target || (it.target = { sets: 3, reps: "8–12", rpe: 8 });
    var info = BP.suggestInfo(e, t.reps, t.rpe);
    it.sug = info ? info.w : null; it.why = info ? info.why : "";
    if (it.sug && t.deload) { it.sug = BP.roundLoad(it.sug * 0.85, e); it.why = "Deload week: about 15% lighter. Move well, leave reps in the tank."; }
    it.sets = [];
    for (var i = 0; i < (t.sets || 3); i++) it.sets.push({ w: null, r: null, rpe: null, warm: false, done: false });
  }
  function base(ex) { var a = BP.S.active; if (a.base[ex] == null) a.base[ex] = BP.S.prs[ex] ? BP.S.prs[ex].e1rm : 0; return a.base[ex]; }

  /* ================= Workout screen ================= */
  var clockT = null;
  R.workout = function () {
    var S = BP.S, a = S.active;
    if (!a) { BP.go("/home", true); return ""; }
    a.items.forEach(function (it) { base(it.ex); });
    var tot = 0, done = 0; a.items.forEach(function (it) { it.sets.forEach(function (s) { if (!s.warm) { tot++; if (s.done) done++; } }); });
    var cur = a.items.findIndex(function (it) { return it.sets.some(function (s) { return !s.done; }); });
    var LET = BP.ssLetters(a.items);
    var h = '<div class="screen no-nav"><div class="wk-head"><div class="row between"><button class="iconbtn" data-go="/home" aria-label="Minimize">' + ic("down") + '</button><div class="center"><div class="clock" id="wkClock">' + BP.fmtClock((Date.now() - a.start) / 1000) + '</div></div><button class="btn sm" id="wkFinish">Finish</button></div>' +
      '<h1 class="d">' + esc(a.title) + "</h1>" + (a.weekName ? '<div class="small muted">' + esc(a.weekName) + " week · target RPE " + a.items[0].target.rpe + "</div>" : "") +
      '<div class="wk-prog"><i style="width:' + (tot ? Math.round(done / tot * 100) : 0) + '%"></i></div></div>';
    h += a.items.map(function (it, i) { return exCard(it, i, i === cur, LET[i]); }).join("");
    if (!a.items.length) h += '<div class="empty">Add your first exercise to get going.</div>';
    h += '<div class="wk-foot"><button class="btn secondary" id="wkAdd">' + ic("plus") + ' Add exercise</button><textarea id="wkNote" rows="2" placeholder="Session notes (optional)">' + esc(a.note || "") + '</textarea><button class="btn ghost" id="wkDiscard" style="color:var(--muted)">Discard workout</button></div></div>';
    BP.after = bindWorkout;
    return h;
  };
  function targetLine(it, e) {
    var t = it.target; if (t.presc) return esc(t.presc);
    return t.sets + " × " + esc(t.reps) + (t.rpe ? " · RPE " + t.rpe : "") + (it.sug ? ' · <span class="accent">' + BP.fmtW(it.sug) + "</span>" : "") + (t.deload ? " · deload" : "");
  }
  function exCard(it, i, isCur, letter) {
    var e = BP.ex(it.ex), timed = BP.isTimed(e), cardio = e.t === "Cardio", allDone = it.sets.length && it.sets.every(function (s) { return s.done; });
    var colW = cardio ? "km" : timed ? "+" + BP.unit() : BP.unit(), colR = cardio ? "min" : timed ? "sec" : "reps";
    var lo = parseInt(it.target.reps, 10) || "", wn = 0, n = 0;
    var h = '<div class="exc ' + (isCur ? "cur " : "") + (allDone ? "done-all " : "") + (letter ? "in-ss" : "") + '" data-i="' + i + '">';
    var why = it.why || (fillWhy(it, e));
    var last = lastOf(it.ex), lw = last ? last.sets : [];
    h += '<div class="exc-h">' + BP.exIcon(e.ic) + '<div class="grow"><div class="t">' + (letter ? '<span class="ss-tag">' + letter + "</span> " : "") + esc(e.n) + '</div><div class="s">' + targetLine(it, e) + '</div>' + (why ? '<div class="why">' + esc(why) + "</div>" : "") + '</div><button class="iconbtn ghost" data-more="' + i + '" aria-label="More">' + ic("more") + "</button></div>";
    var stl = !it.stallSeen && !it.target.presc ? BP.stallOf(it.ex) : null;
    if (stl && !it.sets.some(function (x) { return x.done && !x.warm; })) h += '<div class="stall"><div class="grow"><b>Stalled for 3 sessions.</b> Same top end since ' + BP.fmtDate(stl.last.date) + '. Want a fix?</div><button class="btn sm" data-stall="' + i + '">Fix it</button></div>';
    h += '<div class="exc-tools"><button data-swap="' + i + '">' + "⇄ Swap</button>" + (/Barbell|Trap Bar|Smith/.test(e.e) && !timed ? '<button data-plates="' + i + '">◎ Plates</button>' : "") + '<button data-cues="' + i + '">Form</button>' + (i < BP.S.active.items.length - 1 ? '<button data-link="' + i + '">' + (it.link ? "Unlink superset" : "Superset ↓") + "</button>" : "") + "</div>";
    if (it.target.presc && cardio) h += '<div class="cardio-box"><div class="presc">' + esc(it.target.presc) + "</div></div>";
    h += '<div class="sets"><div class="set-h"><span class="center">Set</span><span class="center">' + colW + '</span><span class="center">' + colR + '</span><span class="center">RPE</span><span></span></div>';
    h += it.sets.map(function (s, j) {
      var label = s.warm ? "W" + (++wn) : String(++n), ls = s.warm ? null : lw[n - 1];
      var phW = s.warm ? BP.toDisp(s.w) : (it.sug ? BP.toDisp(it.sug) : (timed ? "0" : "—"));
      var phR = s.warm ? s.r : (lo || (cardio ? "20" : timed ? "45" : "8"));
      return '<div class="setr ' + (s.warm ? "warm " : "") + (s.done ? "done " : "") + (s.beat ? "beat " : "") + (s.pr ? "pr" : "") + '">' +
        '<span class="no">' + label + "</span>" +
        '<input inputmode="decimal" data-w="' + i + ":" + j + '" value="' + (s.w != null ? BP.toDisp(s.w) : "") + '" placeholder="' + phW + '" aria-label="Weight">' +
        '<input inputmode="numeric" data-r="' + i + ":" + j + '" value="' + (s.r != null ? s.r : "") + '" placeholder="' + phR + '" aria-label="Reps">' +
        '<button class="rpe ' + (s.rpe ? "set" : "") + '" data-rpe="' + i + ":" + j + '">' + (s.rpe || (s.warm ? "" : "–")) + "</button>" +
        '<button class="ok" data-ok="' + i + ":" + j + '" aria-label="Log set">' + ic("check") + "</button></div>" + ghost(it, s, ls, lo);
    }).join("");
    h += '<button class="addset" data-addset="' + i + '">+ Add set</button></div></div>';
    return h;
  }
  function lastOf(id) { var h = BP.exHistory(id); return h[h.length - 1] || null; }
  function fillWhy(it, e) { if (it.why === undefined && it.target && !it.target.presc) { var inf = BP.suggestInfo(e, it.target.reps, it.target.rpe); it.why = inf ? inf.why : ""; } return it.why || ""; }
  /* Did set s beat last session's matching set? Heavier at similar reps, or more reps at the same weight. */
  function beats(s, ls, lo) {
    if (!ls || !(s.r > 0)) return false;
    if (s.w > ls.w + 0.01 && s.r >= Math.min(ls.r, lo || ls.r)) return true;
    return s.w >= ls.w - 0.01 && s.r > ls.r;
  }
  function beatTarget(it, ls, lo) {
    if (it.sug && it.sug > ls.w + 0.01) return BP.fmtW(it.sug) + " × " + (Math.min(ls.r, lo || ls.r)) + "+";
    return (ls.w > 0 ? BP.fmtW(ls.w) + " × " : "") + (ls.r + 1) + (ls.w > 0 ? "" : " reps");
  }
  function ghost(it, s, ls, lo) {
    if (!ls || it.target.presc) return "";
    var last = "Last " + (ls.w > 0 ? BP.fmtW(ls.w, true) + "×" : "") + ls.r;
    if (s.done) return '<div class="ghost ' + (s.beat ? "win" : "") + '">' + last + (s.beat ? (s.w > ls.w + 0.01 && s.r < ls.r ? " · Heavier ✓" : " · Beat it ✓") : s.r >= ls.r && Math.abs(s.w - ls.w) < .01 ? " · Matched" : "") + (s.repPR ? " · Rep PR" : "") + "</div>";
    return '<div class="ghost">' + last + ' · <b>Beat it: ' + beatTarget(it, ls, lo) + "</b></div>";
  }
  function ij(v) { var p = v.split(":"); return [+p[0], +p[1]]; }
  function bindWorkout() {
    var a = BP.S.active; if (!a) return;
    clearInterval(clockT);
    clockT = setInterval(function () { var c = $("#wkClock"); if (!c || !BP.S.active) { clearInterval(clockT); return; } c.textContent = BP.fmtClock((Date.now() - BP.S.active.start) / 1000); }, 1000);
    wake();
    if (!rest && a.rest && a.rest.end > Date.now() - 45000) startRest(0, "", a.rest);
    BP.$$("[data-w]").forEach(function (inp) { inp.onchange = function () { var p = ij(inp.getAttribute("data-w")), s = a.items[p[0]].sets[p[1]]; s.w = inp.value === "" ? null : BP.toKg(inp.value); BP.save(); }; });
    BP.$$("[data-r]").forEach(function (inp) { inp.onchange = function () { var p = ij(inp.getAttribute("data-r")), s = a.items[p[0]].sets[p[1]]; s.r = inp.value === "" ? null : (parseFloat(inp.value) || 0); BP.save(); }; });
    BP.$$("[data-ok]").forEach(function (b) { b.onclick = function () { logSet(ij(b.getAttribute("data-ok"))); }; });
    BP.$$("[data-rpe]").forEach(function (b) { b.onclick = function () { var p = ij(b.getAttribute("data-rpe")); rpeSheet(p[0], p[1]); }; });
    BP.$$("[data-addset]").forEach(function (b) { b.onclick = function () { var it = a.items[+b.getAttribute("data-addset")], last = it.sets.filter(function (s) { return !s.warm; }).pop(); it.sets.push({ w: last ? last.w : null, r: last ? last.r : null, rpe: null, warm: false, done: false }); BP.save(); BP.rerender(); }; });
    BP.$$("[data-swap]").forEach(function (b) { b.onclick = function () { swapFlow(+b.getAttribute("data-swap")); }; });
    BP.$$("[data-plates]").forEach(function (b) { b.onclick = function () { var it = a.items[+b.getAttribute("data-plates")], nx = it.sets.filter(function (s) { return !s.done; })[0] || it.sets[it.sets.length - 1]; platesSheet((nx && nx.w) || it.sug || BP.S.settings.bar); }; });
    BP.$$("[data-cues]").forEach(function (b) { b.onclick = function () { cuesSheet(a.items[+b.getAttribute("data-cues")].ex); }; });
    BP.$$("[data-link]").forEach(function (b) { b.onclick = function () { BP.toggleSS(a.items, +b.getAttribute("data-link")); BP.save(); BP.rerender(); }; });
    BP.$$("[data-stall]").forEach(function (b) { b.onclick = function () { stallSheet(+b.getAttribute("data-stall")); }; });
    BP.$$("[data-more]").forEach(function (b) { b.onclick = function () { moreSheet(+b.getAttribute("data-more")); }; });
    $("#wkAdd").onclick = function () { BP.pickExercise({}, function (id) { var e = BP.ex(id), it = { ex: id, slot: null, target: { sets: e.t === "Cardio" ? 1 : 3, reps: e.t === "Cardio" ? "20" : e.t === "Isolation" ? "10–15" : "6–10", rpe: 8 }, link: false }; fillSets(it, e); a.items.push(it); base(id); BP.save(); BP.rerender(); setTimeout(function () { var cards = BP.$$(".exc"); cards[cards.length - 1].scrollIntoView({ behavior: "smooth", block: "center" }); }, 60); }); };
    $("#wkNote").onchange = function () { a.note = this.value; BP.save(); };
    $("#wkFinish").onclick = finishFlow;
    $("#wkDiscard").onclick = function () { BP.confirm("Discard workout?", "Nothing from this session will be saved.", "Discard", function () { BP.S.active = null; stopRest(); BP.save(true); BP.go("/home", true); }, true); };
  }

  /* ================= Logging a set ================= */
  function logSet(p) {
    var a = BP.S.active, it = a.items[p[0]], s = it.sets[p[1]], e = BP.ex(it.ex);
    var row = BP.$$(".exc")[p[0]].querySelectorAll(".setr")[p[1]];
    var wi = row.querySelector("[data-w]"), ri = row.querySelector("[data-r]");
    if (s.done) { s.done = false; s.pr = false; s.beat = false; s.repPR = false; BP.save(); BP.rerender(); return; }
    // empty inputs take the placeholder (suggestion / target)
    if (wi.value === "" && wi.placeholder && !isNaN(parseFloat(wi.placeholder))) s.w = BP.toKg(wi.placeholder); else if (wi.value !== "") s.w = BP.toKg(wi.value);
    if (ri.value === "" && !isNaN(parseFloat(ri.placeholder))) s.r = parseFloat(ri.placeholder); else if (ri.value !== "") s.r = parseFloat(ri.value) || 0;
    if (s.w == null) s.w = 0;
    s.done = true; s.at = Date.now();
    BP.buzz(15);
    // carry weight forward to the next empty working set
    var nx = it.sets[p[1] + 1]; if (nx && !nx.warm && !nx.done && nx.w == null && s.w > 0 && !s.warm) nx.w = s.w;
    var isPR = false;
    if (!s.warm && s.w > 0 && s.r > 0 && !BP.isTimed(e)) {
      var b = base(it.ex), best = 0, v = BP.e1rm(s.w, s.r);
      a.items.forEach(function (x) { if (x.ex !== it.ex) return; x.sets.forEach(function (y) { if (y !== s && y.done && !y.warm && y.pr) best = Math.max(best, BP.e1rm(y.w, y.r)); }); });
      if (b > 0 && v > b + 0.01 && v > best + 0.01) { isPR = true; s.pr = true; }
    }
    var isRep = false;
    if (!s.warm && s.r > 0 && !BP.isTimed(e) && e.t !== "Cardio") {
      var k = it.sets.filter(function (y) { return !y.warm; }).indexOf(s), lst = lastOf(it.ex);
      s.beat = !!(lst && beats(s, lst.sets[k], parseInt(it.target.reps, 10)));
      if (!isPR && s.w > 0) {
        var prev = BP.bestRepsAt(it.ex, s.w);
        it.sets.forEach(function (y) { if (y !== s && y.done && !y.warm && y.w >= s.w - 0.01 && y.r > prev) prev = y.r; });
        if (prev > 0 && s.r > prev) { isRep = true; s.repPR = true; }
      }
    }
    BP.save();
    BP.rerender();
    if (isRep) { BP.buzz([20, 40, 20]); BP.toast("Rep PR! Most reps ever at " + BP.fmtW(s.w) + "."); }
    else if (s.beat && !isPR) BP.toast(lst && lst.sets[k] && s.w > lst.sets[k].w + 0.01 && s.r < lst.sets[k].r ? "Heavier than last time. That's progress." : "Beat last time. That's progress.");
    var after = function () {
      if (!s.warm && BP.S.settings.autoRest) {
        var LET = BP.ssLetters(a.items);
        if (!(it.link && p[0] < a.items.length - 1)) startRest(restFor(e, s.warm), LET[p[0]] ? "Superset round done" : "Rest");
      } else if (s.warm && BP.S.settings.autoRest) startRest(60, "Warm-up rest");
    };
    if (isPR) prFlash(e, s, after);
    else if (!s.warm && BP.S.settings.askRPE && !BP.isTimed(e) && e.t !== "Cardio") rpeSheet(p[0], p[1], after);
    else after();
  }
  function restFor(e) { var st = BP.S.settings; return e.t === "Compound" || e.t === "Power" ? st.restMain : st.restAcc; }

  /* ================= RPE ================= */
  function rpeSheet(i, j, then) {
    var a = BP.S.active, s = a.items[i].sets[j], val = s.rpe || a.items[i].target.rpe || 8;
    function draw() {
      var sh = BP.sheet('<h3 class="d">How hard was that?</h3><p class="sub">RPE: rate of perceived exertion. Target today is ' + (a.items[i].target.rpe || 8) + '.</p><div class="rpe-grid">' +
        [6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10].map(function (v) { return '<button data-v="' + v + '" class="' + (v === val ? "on" : "") + '">' + v + "</button>"; }).join("") + '<button data-v="0" style="font-size:13px">Skip</button></div>' +
        '<div class="rpe-desc">' + esc(BP.RPE_TXT[val] || "") + '</div><button class="btn" id="rpeOk">Save RPE ' + val + "</button>", { onClose: then });
      BP.$$("[data-v]", sh).forEach(function (b) { b.onclick = function () { var v = +b.getAttribute("data-v"); if (!v) { BP.closeSheet(); if (then) then(); return; } val = v; draw(); }; });
      $("#rpeOk", sh).onclick = function () { s.rpe = val; BP.save(); BP.closeSheet(); BP.rerender(); if (then) then(); };
    }
    draw();
  }

  /* ================= Rest timer ================= */
  var rest = null, restT = null;
  function startRest(sec, label, resume) {
    stopRest();
    rest = resume || { end: Date.now() + sec * 1000, total: sec, label: label || "Rest", fired: false };
    if (BP.S.active) { BP.S.active.rest = rest; BP.save(); }
    var el = document.createElement("div"); el.className = "restbar"; el.id = "restbar";
    el.innerHTML = '<div class="grow"><div class="lbl" id="rbL"></div><div class="tm" id="rbT"></div></div><button id="rbM">−15</button><button id="rbP">+15</button><button id="rbS">Skip</button><div class="fill" id="rbF"></div>';
    document.body.appendChild(el);
    $("#rbM").onclick = function () { rest.end -= 15000; rest.total = Math.max(15, rest.total - 15); BP.save(); tick(); };
    $("#rbP").onclick = function () { rest.end += 15000; rest.total += 15; rest.fired = false; BP.save(); tick(); };
    $("#rbS").onclick = stopRest;
    tick(); restT = setInterval(tick, 500);
  }
  function tick() {
    if (!rest) return; var el = $("#restbar"); if (!el) { stopRest(); return; }
    var left = (rest.end - Date.now()) / 1000;
    $("#rbT").textContent = left >= 0 ? BP.fmtClock(left) : "+" + BP.fmtClock(-left);
    $("#rbL").textContent = left >= 0 ? rest.label : "Time to lift";
    $("#rbF").style.width = Math.max(0, Math.min(100, (1 - left / rest.total) * 100)) + "%";
    el.classList.toggle("over", left < 0);
    if (left < 0 && !rest.fired) { rest.fired = true; BP.buzz([180, 80, 180]); beep(); }
    if (left < -45) stopRest();
    if (!BP.S.active) stopRest();
  }
  function stopRest() { clearInterval(restT); rest = null; if (BP.S && BP.S.active && BP.S.active.rest) { delete BP.S.active.rest; BP.save(); } var el = $("#restbar"); if (el) el.remove(); }
  BP.stopRest = stopRest;
  var actx = null;
  function beep() { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); var o = actx.createOscillator(), g = actx.createGain(); o.frequency.value = 880; g.gain.setValueAtTime(.12, actx.currentTime); g.gain.exponentialRampToValueAtTime(.001, actx.currentTime + .35); o.connect(g); g.connect(actx.destination); o.start(); o.stop(actx.currentTime + .36); } catch (e) {} }

  /* ================= Wake lock ================= */
  var lock = null;
  function wake() { if (lock || !("wakeLock" in navigator)) return; navigator.wakeLock.request("screen").then(function (l) { lock = l; l.addEventListener("release", function () { lock = null; }); }).catch(function () {}); }
  document.addEventListener("visibilitychange", function () { if (!document.hidden && BP.S && BP.S.active && /workout/.test(location.hash)) wake(); });
  function unwake() { if (lock) { lock.release().catch(function () {}); lock = null; } }

  /* ================= Plates ================= */
  function platesSheet(kg) {
    var cur = kg;
    function draw() {
      var p = BP.platesFor(cur), lb = BP.unit() === "lb";
      var colors = lb ? { 45: "#FF4D2E", 35: "#FFB23E", 25: "#3D7BFF", 10: "#1F9D6B", 5: "#F2F3F7", 2.5: "#9097A6" } : { 25: "#FF4D2E", 20: "#3D7BFF", 15: "#FFB23E", 10: "#1F9D6B", 5: "#F2F3F7", 2.5: "#9097A6", 1.25: "#5D6473" };
      var hgt = function (v) { var mx = lb ? 45 : 25; return 46 + 64 * Math.sqrt(v / mx); };
      var side = p.side.map(function (v) { return '<div class="p" style="height:' + hgt(v) + 'px;width:' + (v >= (lb ? 25 : 10) ? 18 : 12) + 'px;background:' + colors[v] + '">' + v + "</div>"; });
      var sh = BP.sheet('<h3 class="d">Plate math</h3><p class="sub">Per side, on a ' + BP.fmtW(BP.S.settings.bar) + " bar.</p>" +
        '<div class="row" style="justify-content:center;gap:14px"><button class="iconbtn" id="plM">' + ic("minus") + '</button><div class="mono" style="font-size:34px;font-weight:700">' + BP.fmtW(cur) + '</div><button class="iconbtn" id="plP">' + ic("plus") + "</button></div>" +
        '<div class="plates"><div class="sleeve"></div>' + side.slice().reverse().join("") + '<div class="bar"></div>' + side.join("") + '<div class="sleeve"></div></div>' +
        '<p class="center mono">' + (p.side.length ? p.side.join(" + ") + " per side" : "Empty bar") + (p.rest > 0 ? ' <span class="muted">(' + p.rest + " " + BP.unit() + " can't be made)</span>" : "") + "</p>");
      $("#plM", sh).onclick = function () { cur = Math.max(BP.S.settings.bar, cur - BP.toKg(BP.step() * 2) + 0.0001); cur = BP.roundLoad(cur); draw(); };
      $("#plP", sh).onclick = function () { cur = BP.roundLoad(cur + BP.toKg(BP.step() * 2)); draw(); };
    }
    draw();
  }

  /* ================= Form cues ================= */
  function cuesSheet(id) {
    var e = BP.ex(id), cues = (window.BP_CUES || {})[e.ic] || window.BP_CUES.fallback || [], last = BP.exHistory(id).pop();
    BP.sheet(BP.exIcon(e.ic, "lg") + '<h3 class="d" style="margin-top:12px">' + esc(e.n) + '</h3><p class="sub">' + esc(e.p) + (e.s ? " · " + esc(e.s) : "") + '</p><ol class="cues">' + cues.map(function (c) { return "<li>" + esc(c) + "</li>"; }).join("") + "</ol>" +
      (last ? '<div class="card flat" style="margin-top:14px"><div class="eyebrow">Last time · ' + BP.fmtDate(last.date) + '</div><div class="mono" style="margin-top:6px">' + last.sets.map(function (s) { return (s.w > 0 ? BP.fmtW(s.w, true) + "×" : "") + s.r + (s.rpe ? "@" + s.rpe : ""); }).join(" · ") + "</div></div>" : ""));
  }

  /* ================= More menu ================= */
  function moreSheet(i) {
    var a = BP.S.active, it = a.items[i], e = BP.ex(it.ex);
    var sh = BP.sheet('<h3 class="d">' + esc(e.n) + '</h3><div class="list" style="margin-top:12px">' +
      (i > 0 ? '<button class="li" id="mvUp"><div class="ico">' + ic("up") + '</div><div class="grow t">Move up</div></button>' : "") +
      (i < a.items.length - 1 ? '<button class="li" id="mvDn"><div class="ico">' + ic("down") + '</div><div class="grow t">Move down</div></button>' : "") +
      '<button class="li" id="mvWu"><div class="ico">' + ic("flame") + '</div><div class="grow"><div class="t">Add warm-up sets</div><div class="s">Bar, 40%, 60%, 80% of your working weight</div></div></button>' +
      '<button class="li" id="mvRm"><div class="ico">' + ic("trash") + '</div><div class="grow t">Remove from today</div></button></div>');
    var mv = function (d) { var t = a.items[i]; a.items[i] = a.items[i + d]; a.items[i + d] = t; BP.regroup({ items: a.items }); BP.save(); BP.closeSheet(); BP.rerender(); };
    if ($("#mvUp", sh)) $("#mvUp", sh).onclick = function () { mv(-1); };
    if ($("#mvDn", sh)) $("#mvDn", sh).onclick = function () { mv(1); };
    $("#mvWu", sh).onclick = function () {
      var w = (it.sets.filter(function (s) { return !s.warm; })[0] || {}).w || it.sug;
      var wu = BP.warmups(w || 0, e);
      if (!wu.length) { wu = w > 0 ? [{ w: BP.roundLoad(w * .5, e), r: 8 }, { w: BP.roundLoad(w * .75, e), r: 4 }].map(function (x) { return { w: x.w, r: x.r, rpe: null, warm: true, done: false }; }) : []; }
      if (!wu.length) { BP.toast("Enter a working weight first."); return; }
      it.sets = wu.concat(it.sets.filter(function (s) { return !s.warm; })); BP.save(); BP.closeSheet(); BP.rerender();
    };
    $("#mvRm", sh).onclick = function () { if (i > 0 && !it.link) a.items[i - 1].link = false; a.items.splice(i, 1); BP.regroup({ items: a.items }); BP.save(); BP.closeSheet(); BP.rerender(); };
  }

  /* ================= Stall fixes ================= */
  function stallSheet(i) {
    var a = BP.S.active, it = a.items[i], e = BP.ex(it.ex), lo = parseInt(it.target.reps, 10) || 8, last = BP.exHistory(it.ex).pop();
    var newReps = lo <= 6 ? "8–10" : "4–6";
    var sh = BP.sheet('<div class="eyebrow">' + esc(e.n) + '</div><h3 class="d">Break the plateau</h3><p class="sub">Your best set hasn\'t gone up in 3 sessions. That\'s normal. Pick a fix for today.</p><div class="choices">' +
      '<button class="choice" data-fx="reset"><div class="grow"><div class="t">Reset and rebuild</div><div class="s">10% lighter today (' + BP.fmtW(BP.roundLoad(last.top.w * 0.9, e)) + '), then add weight each session to pass your old best.</div></div>' + ic("chev", "chev") + "</button>" +
      '<button class="choice" data-fx="reps"><div class="grow"><div class="t">Change the rep range</div><div class="s">Switch to ' + newReps + " reps for a few sessions. A new stimulus often unlocks progress.</div></div>" + ic("chev", "chev") + "</button>" +
      '<button class="choice" data-fx="swap"><div class="grow"><div class="t">Swap to a variation</div><div class="s">Same muscles, different movement. Come back to it stronger.</div></div>' + ic("chev", "chev") + "</button>" +
      '<button class="choice" data-fx="keep"><div class="grow"><div class="t">Keep pushing</div><div class="s">Stay the course. Focus on adding one rep somewhere.</div></div>' + ic("chev", "chev") + "</button></div>");
    BP.$$("[data-fx]", sh).forEach(function (b) {
      b.onclick = function () {
        var fx = b.getAttribute("data-fx"); it.stallSeen = true;
        if (fx === "reset") { it.sug = BP.roundLoad(last.top.w * 0.9, e); it.why = "Reset: 10% lighter, crisp reps. Add weight each session and pass your old best in a few weeks."; it.sets.forEach(function (x) { if (!x.warm && !x.done) x.w = null; }); BP.snoozeStall(it.ex, 4); }
        else if (fx === "reps") { it.target.reps = newReps; var inf = BP.suggestInfo(e, newReps, it.target.rpe); it.sug = inf ? inf.w : it.sug; it.why = "New rep range (" + newReps + ") to break the plateau. Weight worked out from your best set."; it.sets.forEach(function (x) { if (!x.warm && !x.done) { x.w = null; x.r = null; } }); BP.snoozeStall(it.ex, 4); }
        else if (fx === "keep") { BP.snoozeStall(it.ex, 2); }
        BP.save(); BP.closeSheet();
        if (fx === "swap") { BP.snoozeStall(it.ex, 4); swapFlow(i); } else BP.rerender();
      };
    });
  }

  /* ================= Swap flow ================= */
  function swapFlow(i) {
    var a = BP.S.active, it = a.items[i], e = BP.ex(it.ex), ex = {}; a.items.forEach(function (x) { ex[x.ex] = 1; });
    var sug = BP.swapSuggestions(it.ex, ex);
    var sh = BP.sheet('<div class="eyebrow">Swap exercise</div><h3 class="d">' + esc(e.n) + '</h3><p class="sub">Three options that train the same muscles (' + esc(e.g) + ").</p>" +
      '<div class="list">' + sug.map(function (x) { var last = BP.exHistory(x.id).pop(); return '<button class="li" data-to="' + x.id + '">' + BP.exIcon(x.ic) + '<div class="grow"><div class="t">' + esc(x.n) + '</div><div class="s">' + esc(x.e) + " · " + esc(x.p) + (last ? " · last " + BP.fmtDate(last.date) : "") + "</div></div>" + ic("chev", "chev") + "</button>"; }).join("") + "</div>" +
      '<button class="btn secondary" style="margin-top:14px" id="swLib">' + ic("search") + " Browse the library</button>");
    BP.$$("[data-to]", sh).forEach(function (b) { b.onclick = function () { askKeep(i, b.getAttribute("data-to")); }; });
    $("#swLib", sh).onclick = function () { BP.pickExercise({ group: e.g, title: "Replace " + e.n }, function (id) { askKeep(i, id); }); };
  }
  function askKeep(i, to) {
    var a = BP.S.active, it = a.items[i], from = BP.ex(it.ex), ne = BP.ex(to);
    var canKeep = !!(it.slot && (a.planKey || a.routineId));
    if (!canKeep) { applySwap(i, to, false); return; }
    var sh = BP.sheet('<div class="eyebrow">Swap ' + esc(from.n) + '</div><h3 class="d">' + esc(ne.n) + '</h3><p class="sub">Use it just today, or keep it in your ' + (a.planKey && BP.S.plan.type === "program" ? "program" : "routine") + ' from now on?</p>' +
      '<div class="choices"><button class="choice" id="kpToday"><div class="grow"><div class="t">Just for today</div><div class="s">Next time you\'ll see ' + esc(from.n) + ' again.</div></div>' + ic("chev", "chev") + '</button>' +
      '<button class="choice" id="kpKeep"><div class="grow"><div class="t">Keep it for future workouts</div><div class="s">Replaces ' + esc(from.n) + " in this slot going forward.</div></div>" + ic("chev", "chev") + "</button></div>");
    $("#kpToday", sh).onclick = function () { applySwap(i, to, false); };
    $("#kpKeep", sh).onclick = function () { applySwap(i, to, true); };
  }
  function applySwap(i, to, keep) {
    var S = BP.S, a = S.active, it = a.items[i], e = BP.ex(to);
    if (keep) {
      if (a.planKey && a.planKey === BP.planKey() && S.plan.type === "program") { S.plan.swaps[it.slot] = to; }
      else {
        var rid = a.routineId || (S.plan && S.plan.type === "routine" ? S.plan.id : null), r = rid && BP.routine(rid);
        var pp = it.slot.split(":"); if (r && r.days[+pp[0]] && r.days[+pp[0]].items[+pp[1]]) r.days[+pp[0]].items[+pp[1]].ex = to;
      }
    }
    var keepSets = it.sets.filter(function (s) { return s.done && !s.warm; }).length;
    it.ex = to; base(to);
    var tgt = it.target; fillSets(it, e); it.target = tgt;
    if (keepSets) BP.toast("Logged sets were for the old exercise. Sets reset for " + e.n + ".");
    BP.save(); BP.closeSheet(); BP.rerender();
    BP.toast(keep ? e.n + " saved to your plan." : "Swapped for today.");
  }

  /* ================= PR celebration ================= */
  function prFlash(e, s, then) {
    BP.buzz([30, 40, 30, 40, 120]);
    var el = document.createElement("div"); el.className = "pr-flash";
    el.innerHTML = '<div class="box"><div class="eyebrow" style="color:#9097A6">New personal record</div><div class="big">PR!</div><div class="val">' + BP.fmtW(s.w) + " × " + s.r + '</div><div style="font-weight:700">' + esc(e.n) + '</div><div class="small" style="color:#9097A6;margin-top:6px">Estimated 1RM ' + BP.fmtW(BP.e1rm(s.w, s.r)) + '</div><button class="btn" style="margin-top:26px;width:220px">Keep going</button></div>';
    for (var k = 0; k < 18; k++) { var sp = document.createElement("i"); sp.className = "spark"; var ang = Math.random() * Math.PI * 2, dist = 120 + Math.random() * 120; sp.style.cssText = "left:50%;top:45%;--x:" + Math.cos(ang) * dist + "px;--y:" + Math.sin(ang) * dist + "px;--a:" + (ang * 57 + 90) + "deg;animation-delay:" + (Math.random() * .15) + "s"; el.appendChild(sp); }
    document.body.appendChild(el);
    var close = function () { el.remove(); if (then) then(); };
    el.querySelector(".btn").onclick = close;
    setTimeout(function () { if (el.parentNode) close(); }, 4500);
  }

  /* ================= Finish ================= */
  function finishFlow() {
    var a = BP.S.active, done = 0, left = 0;
    a.items.forEach(function (it) { it.sets.forEach(function (s) { if (!s.warm) { if (s.done) done++; else left++; } }); });
    if (!done) { BP.confirm("Nothing logged yet", "Log at least one set, or discard this workout.", "Discard workout", function () { BP.S.active = null; stopRest(); BP.save(true); BP.go("/home", true); }, true); return; }
    if (left) { BP.confirm("Finish workout?", left + " set" + (left > 1 ? "s are" : " is") + " not logged. Unlogged sets won't be saved.", "Finish workout", finish); return; }
    finish();
  }
  function finish() {
    var S = BP.S, a = S.active;
    var items = a.items.map(function (it) { return { ex: it.ex, slot: it.slot, target: it.target, link: it.link, sets: it.sets.filter(function (s) { return s.done; }).map(function (s) { var o = { w: s.w || 0, r: s.r || 0, rpe: s.rpe || null, warm: !!s.warm, pr: !!s.pr }; if (s.beat) o.beat = true; if (s.repPR) o.repPR = true; return o; }) }; }).filter(function (it) { return it.sets.length; });
    var wins = [], beat = { n: 0, of: 0 };
    items.forEach(function (it) {
      var e = BP.ex(it.ex), last = lastOf(it.ex);
      if (BP.isTimed(e) || e.t === "Cardio") return;
      var work = it.sets.filter(function (x) { return !x.warm; });
      if (last) work.forEach(function (x, k) { if (last.sets[k]) { beat.of++; if (x.beat) beat.n++; } });
      var rp = work.filter(function (x) { return x.repPR; }).sort(function (a, b) { return b.w - a.w; })[0];
      if (rp) wins.push({ ex: it.ex, type: "rep", text: rp.r + " reps at " + BP.fmtW(rp.w) });
      var v = BP.volOf([it]), bv = BP.bestVolume(it.ex);
      if (bv > 0 && v > bv) wins.push({ ex: it.ex, type: "volume", text: "Most volume ever: " + BP.fmtVol(v) + " " + BP.unit() });
    });
    var prs = [];
    items.forEach(function (it) {
      var b = a.base[it.ex] || 0, best = null;
      it.sets.forEach(function (s) { if (s.warm || !(s.w > 0) || !(s.r > 0) || BP.isTimed(BP.ex(it.ex))) return; var v = BP.e1rm(s.w, s.r); if (!best || v > best.e1rm) best = { e1rm: v, w: s.w, r: s.r }; });
      if (best && best.e1rm > b + 0.01) {
        var prev = S.prs[it.ex];
        if (!prev || best.e1rm > prev.e1rm) S.prs[it.ex] = { e1rm: best.e1rm, w: best.w, r: best.r, date: a.date };
        if (b > 0) prs.push({ ex: it.ex, w: best.w, r: best.r, e1rm: best.e1rm, prev: b });
      }
    });
    var sess = { id: a.id, date: a.date, start: a.start, end: Date.now(), title: a.title, planKey: a.planKey || null, dayIdx: a.dayIdx, week: a.week, weekName: a.weekName, routineId: a.routineId || null, items: items, volume: BP.volOf(items), prs: prs, wins: wins, beat: beat, note: a.note || "" };
    var sets = 0; items.forEach(function (it) { it.sets.forEach(function (s) { if (!s.warm) sets++; }); });
    sess.xp = 100 + sets * 10 + prs.length * 50 + wins.length * 20 + beat.n * 5; BP.addXp(sess.xp);
    S.sessions.push(sess); S.active = null;
    sess.newBadges = BP.checkBadges ? BP.checkBadges() : [];
    sess.goalsHit = BP.checkGoals ? BP.checkGoals().map(function (g) { return { ex: g.ex, target: g.target }; }) : [];
    if (a.checkin) sess.checkin = a.checkin;
    stopRest(); unwake(); BP.save(true);
    BP.go("/summary/" + sess.id + "/new", true);
  }

  /* ================= Summary ================= */
  R.summary = function (id, fresh) {
    var S = BP.S, s = S.sessions.filter(function (x) { return x.id === id; })[0];
    if (!s) { BP.go("/home", true); return ""; }
    var sets = 0, reps = 0; s.items.forEach(function (it) { it.sets.forEach(function (x) { if (!x.warm) { sets++; reps += x.r || 0; } }); });
    var h = '<div class="screen no-nav"><div class="topbar"><button class="iconbtn" data-go="' + (fresh ? "/home" : "back") + '" data-fallback="/home">' + ic(fresh ? "x" : "back") + '</button><span class="eyebrow">' + BP.fmtDate(s.date, true) + '</span><button class="iconbtn" id="smDel" aria-label="Delete">' + ic("trash") + "</button></div>";
    h += '<div class="sum-hero">' + (fresh ? '<div class="eyebrow accent">Workout complete</div>' : "") + '<div class="d" style="margin-top:6px">' + esc(s.title) + "</div>" + (s.weekName ? '<div class="muted small" style="margin-top:6px">' + esc(s.weekName) + " week</div>" : "") + "</div>";
    h += '<div class="sum-grid"><div class="stat"><div class="v">' + BP.fmtDur(s.end - s.start) + '</div><div class="l">Duration</div></div><div class="stat"><div class="v">' + BP.fmtVol(s.volume) + '</div><div class="l">Volume (' + BP.unit() + ')</div></div><div class="stat"><div class="v">' + sets + '</div><div class="l">Working sets · ' + reps + ' reps</div></div><div class="stat"><div class="v">' + (s.prs || []).length + '</div><div class="l">PRs' + (s.xp ? " · +" + s.xp + " XP" : "") + "</div></div></div>";
    if (s.beat && s.beat.of) h += '<div class="card" style="margin-bottom:12px"><div class="row between"><div><div class="eyebrow">Progressive overload</div><div style="font-weight:700;margin-top:4px">Beat last time on ' + s.beat.n + " of " + s.beat.of + ' sets</div></div><div class="mono" style="font-size:26px;font-weight:700;color:' + (s.beat.n ? "var(--good)" : "var(--muted)") + '">' + Math.round(s.beat.n / s.beat.of * 100) + '%</div></div><div class="wk-prog"><i style="width:' + Math.round(s.beat.n / s.beat.of * 100) + '%;background:var(--good)"></i></div></div>';
    if (s.wins && s.wins.length) h += '<div class="card" style="margin-bottom:12px"><div class="eyebrow">Wins</div>' + s.wins.map(function (w) { return '<div class="row between" style="margin-top:8px"><b>' + esc(BP.ex(w.ex).n) + '</b><span class="small muted">' + (w.type === "rep" ? "Rep PR · " : "") + esc(w.text) + "</span></div>"; }).join("") + "</div>";
    if (s.prs && s.prs.length) h += '<div class="card ink" style="margin-bottom:12px"><div class="eyebrow" style="color:var(--amber)">New records</div>' + s.prs.map(function (p) { return '<div class="row between" style="margin-top:10px"><b>' + esc(BP.ex(p.ex).n) + '</b><span class="mono">' + BP.fmtW(p.w) + " × " + p.r + ' <span style="color:var(--amber)">+' + BP.fmtW(p.e1rm - p.prev, true) + "</span></span></div>"; }).join("") + "</div>";
    if (fresh && s.goalsHit && s.goalsHit.length) h += '<div class="card" style="margin-bottom:12px;border-color:var(--good)"><div class="eyebrow" style="color:var(--good)">Goal reached</div>' + s.goalsHit.map(function (g) { return '<div style="font-weight:700;margin-top:6px">' + esc(BP.ex(g.ex).n) + " · " + BP.fmtW(g.target) + "</div>"; }).join("") + '<button class="btn sm secondary" data-go="/progress/goals" style="margin-top:10px">Set the next one</button></div>';
    if (fresh && s.newBadges && s.newBadges.length) h += '<div class="card" style="margin-bottom:12px"><div class="eyebrow">Award unlocked</div>' + s.newBadges.map(function (b) { return '<div style="font-weight:700;margin-top:6px">' + esc(b.name) + ' <span class="muted small" style="font-weight:500">· ' + esc(b.desc) + "</span></div>"; }).join("") + "</div>";
    h += '<button class="btn" id="smShare">' + ic("share") + " Share card</button>";
    h += '<div class="section-h"><h2>Exercises</h2></div><div class="list">' + s.items.map(function (it) {
      var e = BP.ex(it.ex);
      return '<div class="card flat"><div class="row">' + BP.exIcon(e.ic) + '<div class="grow"><div style="font-weight:700">' + esc(e.n) + '</div><div class="mono small" style="margin-top:4px">' + it.sets.map(function (x) { return '<span style="' + (x.warm ? "color:var(--muted)" : x.pr ? "color:var(--ember);font-weight:700" : "") + '">' + (x.w > 0 ? BP.fmtW(x.w, true) + "×" : "") + x.r + (x.rpe ? "@" + x.rpe : "") + "</span>"; }).join(" · ") + "</div></div></div></div>";
    }).join("") + "</div>";
    h += '<div class="field" style="margin-top:16px"><label>Notes</label><textarea id="smNote" rows="3" placeholder="How did it feel?">' + esc(s.note || "") + "</textarea></div>";
    if (fresh) h += '<div class="ob-foot"><button class="btn dark" data-go="/home">Done</button></div>';
    h += "</div>";
    BP.after = function () {
      $("#smNote").onchange = function () { s.note = this.value; BP.save(); };
      $("#smShare").onclick = function () { shareCard(s); };
      $("#smDel").onclick = function () { BP.confirm("Delete this session?", "It will be removed from your history and charts. PRs already set stay.", "Delete session", function () { S.sessions = S.sessions.filter(function (x) { return x.id !== s.id; }); BP.save(); BP.go("/home", true); }, true); };
    };
    return h;
  };

  /* ================= Share card (canvas → PNG) ================= */
  function shareCard(s) {
    var W = 1080, H = 1350, c = document.createElement("canvas"); c.width = W; c.height = H; var x = c.getContext("2d");
    var draw = function () {
      x.fillStyle = "#0A0C12"; x.fillRect(0, 0, W, H);
      var g = x.createRadialGradient(W - 120, 140, 10, W - 120, 140, 520); g.addColorStop(0, "rgba(255,77,46,.45)"); g.addColorStop(1, "rgba(255,77,46,0)"); x.fillStyle = g; x.fillRect(0, 0, W, H);
      x.save(); x.transform(1, 0, -0.18, 1, 30, 0); x.fillStyle = "#F2F3F7"; x.font = '900 120px "Archivo"'; x.fillText("BARPATH", 80, 200); x.restore();
      x.fillStyle = "#F2F3F7"; x.fillRect(86, 232, 640, 10);
      [[150, 82], [600, 82]].forEach(function (p) { x.fillStyle = "#FF4D2E"; x.fillRect(p[0], 237 - p[1] / 2, 32, p[1]); });
      x.fillStyle = "#9097A6"; x.font = '500 30px "Geist Mono"'; x.fillText(BP.fmtDate(s.date, true).toUpperCase() + (s.weekName ? "  ·  " + s.weekName.toUpperCase() + " WEEK" : ""), 86, 340);
      x.fillStyle = "#F2F3F7"; x.font = '800 92px "Archivo"'; wrap(x, s.title.toUpperCase(), 86, 450, W - 172, 96);
      var sets = 0; s.items.forEach(function (it) { it.sets.forEach(function (z) { if (!z.warm) sets++; }); });
      var stats = [[BP.fmtDur(s.end - s.start), "DURATION"], [BP.fmtVol(s.volume) + " " + BP.unit(), "VOLUME"], [String(sets), "SETS"], [String((s.prs || []).length), "PRS"]];
      stats.forEach(function (st, i) { var cx = 86 + (i % 2) * 460, cy = 640 + Math.floor(i / 2) * 170; x.fillStyle = "#151821"; round(x, cx, cy, 430, 140, 24); x.fill(); x.fillStyle = "#F2F3F7"; x.font = '600 56px "Geist Mono"'; x.fillText(st[0], cx + 32, cy + 74); x.fillStyle = "#9097A6"; x.font = '500 24px "Geist Mono"'; x.fillText(st[1], cx + 32, cy + 114); });
      var y = 1030;
      if (s.prs && s.prs.length) { x.fillStyle = "#FFB23E"; x.font = '600 26px "Geist Mono"'; x.fillText("NEW RECORDS", 86, y); y += 52; s.prs.slice(0, 3).forEach(function (p) { x.fillStyle = "#F2F3F7"; x.font = '600 38px "Geist"'; x.fillText(BP.ex(p.ex).n, 86, y); x.fillStyle = "#FFB23E"; x.font = '600 38px "Geist Mono"'; var t = BP.fmtW(p.w) + " × " + p.r; x.fillText(t, W - 86 - x.measureText(t).width, y); y += 58; }); }
      else { x.fillStyle = "#9097A6"; x.font = '600 26px "Geist Mono"'; x.fillText("TOP SETS", 86, y); y += 52; s.items.filter(function (it) { return it.sets.some(function (z) { return z.w > 0 && !z.warm; }); }).slice(0, 3).forEach(function (it) { var top = it.sets.filter(function (z) { return !z.warm; }).sort(function (a, b) { return BP.e1rm(b.w, b.r) - BP.e1rm(a.w, a.r); })[0]; x.fillStyle = "#F2F3F7"; x.font = '600 38px "Geist"'; x.fillText(BP.ex(it.ex).n, 86, y); x.font = '600 38px "Geist Mono"'; var t = BP.fmtW(top.w) + " × " + top.r; x.fillText(t, W - 86 - x.measureText(t).width, y); y += 58; }); }
      x.fillStyle = "#FF4D2E"; x.fillRect(0, H - 18, W, 18);
    };
    var go = function () {
      draw();
      c.toBlob(function (blob) {
        var url = URL.createObjectURL(blob), file = new File([blob], "barpath-" + s.date + ".png", { type: "image/png" });
        var sh = BP.sheet('<h3 class="d">Share card</h3><img class="share-prev" src="' + url + '" alt="Workout share card"><div class="stack" style="margin-top:14px">' + (navigator.canShare && navigator.canShare({ files: [file] }) ? '<button class="btn" id="shGo">' + ic("share") + " Share</button>" : "") + '<a class="btn secondary" href="' + url + '" download="barpath-' + s.date + '.png">' + ic("download") + " Save image</a></div>");
        if ($("#shGo", sh)) $("#shGo", sh).onclick = function () { navigator.share({ files: [file], title: "Barpath · " + s.title }).catch(function () {}); };
      }, "image/png");
    };
    if (document.fonts && document.fonts.load) Promise.all(['900 120px "Archivo"', '600 56px "Geist Mono"', '600 38px "Geist"'].map(function (f) { return document.fonts.load(f); })).then(go, go); else go();
  }
  function round(x, X, Y, w, h, r) { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); }
  function wrap(x, t, X, Y, max, lh) { var words = t.split(" "), line = "", n = 0; words.forEach(function (w) { var test = line ? line + " " + w : w; if (x.measureText(test).width > max && line) { x.fillText(line, X, Y + n * lh); line = w; n++; } else line = test; }); x.fillText(line, X, Y + n * lh); }
})();
