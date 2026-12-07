/* Barpath 2.0 core: state, storage, migration, program engine, helpers, router. */
(function () {
  "use strict";
  var BP = window.BP = {};
  var KEY = "barpath:v2", OLD = "barpath:v1";
  BP.VERSION = "2.3.0";

  /* ---------- helpers ---------- */
  var $ = BP.$ = function (s, r) { return (r || document).querySelector(s); };
  BP.$$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = BP.esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  BP.uid = function () { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); };
  var clamp = BP.clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  var ymd = BP.ymd = function (d) { d = d || new Date(); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); };
  var parseYmd = BP.parseYmd = function (s) { var p = String(s).split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); };
  BP.addDays = function (d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; };
  BP.today = function () { return ymd(); };
  var DOW = BP.DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  var MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  BP.fmtDate = function (s, withDow) { var d = typeof s === "string" ? parseYmd(s) : s; return (withDow ? DOW[d.getDay()] + " " : "") + MON[d.getMonth()] + " " + d.getDate(); };
  BP.fmtDur = function (ms) { var m = Math.round(ms / 60000); return m < 60 ? m + " min" : Math.floor(m / 60) + " h " + pad(m % 60) + " m"; };
  BP.fmtClock = function (s) { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ":" + pad(s % 60); };
  function mondayOf(d) { var x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); var k = (x.getDay() + 6) % 7; x.setDate(x.getDate() - k); return x; }
  BP.mondayOf = mondayOf;

  /* ---------- UI icons (stroke) ---------- */
  var P = {
    home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
    train: '<path d="M2 12h20M5 8v8M8 6v12M16 6v12M19 8v8"/>',
    library: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
    progress: '<path d="M3 20h18M6 16l4-5 3 3 6-8"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    back: '<path d="M15 18l-6-6 6-6"/>', chev: '<path d="M9 18l6-6-6-6"/>', x: '<path d="M18 6L6 18M6 6l12 12"/>',
    check: '<path d="M20 6L9 17l-5-5"/>', plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>',
    swap: '<path d="M7 4L3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/>', search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
    timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 2h6"/>', trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>',
    flame: '<path d="M12 2c1 3 4 5 4 9a4 4 0 0 1-8 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 0-8z"/><path d="M12 22a7 7 0 0 0 7-7c0-2-.5-3.5-1.5-5"/><path d="M6.5 10A7 7 0 0 0 12 22"/>',
    share: '<path d="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7M16 6l-4-4-4 4M12 2v13"/>', trash: '<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/>',
    edit: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>', play: '<path d="M6 4l14 8-14 8z"/>',
    note: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
    plate: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2"/>', more: '<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>',
    star: '<path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z"/>', bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>', scale: '<path d="M4 20h16l-2-13H6z"/><path d="M9 11a3 3 0 0 1 6 0"/>',
    download: '<path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2M7 11l5 5 5-5M12 4v12"/>', upload: '<path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2M7 9l5-5 5 5M12 4v12"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>', shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
    up: '<path d="M18 15l-6-6-6 6"/>', down: '<path d="M6 9l6 6 6-6"/>'
  };
  BP.ic = function (n, cls) { return '<svg class="' + (cls || "") + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (P[n] || "") + "</svg>"; };
  BP.markSvg = function (ink, plate) {
    ink = ink || "#0A0C12"; plate = plate || "#FF4D2E";
    return '<svg viewBox="0 0 64 64" class="mini-mark" aria-hidden="true"><g transform="translate(5.6 0) skewX(-10)"><path d="M22 10 V54" stroke="' + ink + '" stroke-width="7" stroke-linecap="round" fill="none"/><path d="M22 10 H32 C45 10 45 31 30 31 C47 31 47 54 32 54 H22" stroke="' + ink + '" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" fill="none"/></g><path d="M4 31 H60" stroke="' + ink + '" stroke-width="3.5" stroke-linecap="round"/><rect x="9" y="20" width="6" height="22" rx="2" fill="' + plate + '"/><rect x="4.5" y="23.5" width="3.5" height="15" rx="1.5" fill="' + plate + '"/><rect x="49" y="20" width="6" height="22" rx="2" fill="' + plate + '"/><rect x="56" y="23.5" width="3.5" height="15" rx="1.5" fill="' + plate + '"/></svg>';
  };
  BP.wordmark = function (color) {
    color = color || "currentColor";
    var pl = function (x, y, w, hh, d) { return '<rect class="pl" style="animation-delay:' + d + 's" x="' + x + '" y="' + y + '" width="' + w + '" height="' + hh + '" rx="3" fill="#FF4D2E"/>'; };
    return '<div class="wordmark"><span class="wm-text" style="color:' + color + '">BARPATH</span><svg viewBox="0 0 400 60"><g class="bar-g"><rect x="6" y="27" width="388" height="6" rx="3" fill="' + color + '"/>' +
      pl(58, 4, 22, 52, .85) + pl(320, 4, 22, 52, .85) + pl(40, 11, 14, 38, 1) + pl(346, 11, 14, 38, 1) + pl(28, 17, 9, 26, 1.12) + pl(363, 17, 9, 26, 1.12) + "</g></svg></div>";
  };

  /* ---------- exercise icons (inline SVG so CSS vars recolor them) ---------- */
  var iconCache = {}, iconWait = {};
  BP.exIcon = function (slug, cls) { return '<span class="ico ' + (cls || "") + '" data-ic="' + esc(slug || "fallback") + '">' + (iconCache[slug] || "") + "</span>"; };
  function loadIcon(slug) {
    if (iconCache[slug] || iconWait[slug]) return iconWait[slug] || Promise.resolve(iconCache[slug]);
    iconWait[slug] = fetch("exercise-icons/" + slug + ".svg").then(function (r) { if (!r.ok) throw 0; return r.text(); })
      .catch(function () { return slug === "fallback" ? "" : loadIcon("fallback"); })
      .then(function (t) { iconCache[slug] = t; delete iconWait[slug]; return t; });
    return iconWait[slug];
  }
  BP.hydrateIcons = function (root) {
    BP.$$("[data-ic]", root || document).forEach(function (el) {
      if (el.firstChild) return;
      var s = el.getAttribute("data-ic");
      loadIcon(s).then(function (t) { if (!el.firstChild) el.innerHTML = t; });
    });
  };

  /* ---------- state ---------- */
  function defaults() {
    return {
      v: 2, onboarded: false, created: new Date().toISOString(),
      settings: { unit: "kg", bar: 20, restMain: 180, restAcc: 90, autoRest: true, askRPE: true, warmups: true, haptics: true, checkin: true, smallPlates: false },
      profile: { bw: null, estimates: {} },
      plan: null, routines: [], customEx: [], sessions: [], active: null, prs: {}, notes: {},
      body: { weights: [], meas: [] },
      game: { xp: 0, badges: {}, freezes: 1, steps: {}, stepGoal: 8000 }
    };
  }
  function fill(s) {
    var d = defaults();
    Object.keys(d).forEach(function (k) { if (s[k] === undefined || s[k] === null && k !== "plan" && k !== "active") s[k] = d[k]; });
    ["settings", "profile", "body", "game"].forEach(function (k) { Object.keys(d[k]).forEach(function (j) { if (s[k][j] === undefined) s[k][j] = d[k][j]; }); });
    if (!Array.isArray(s.sessions)) s.sessions = [];
    // Barpath 2.0 plans had a fixed split per day count; 2.1 stores the split's day list
    var pl = s.plan;
    if (pl && pl.type === "program" && !Array.isArray(pl.dayKeys)) {
      var sp = window.BP_PLAN.split(pl.goal, window.BP_PLAN.legacy[pl.id] || "") || window.BP_PLAN.splits(pl.goal, pl.days || 4)[0];
      if (sp) { pl.split = sp.id; pl.dayKeys = sp.days.slice(); pl.id = pl.goal + ":" + sp.id; }
    }
    return s;
  }
  BP.load = function () {
    var s = null;
    try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) { s = null; }
    if (!s) {
      var old = null;
      try { old = JSON.parse(localStorage.getItem(OLD)); } catch (e) { old = null; }
      s = old ? migrate(old) : defaults();
      if (old) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }
    }
    BP.S = fill(s);
    rebuildIndex();
    return BP.S;
  };
  var saveT = null;
  BP.save = function (now) {
    clearTimeout(saveT);
    var go = function () { try { localStorage.setItem(KEY, JSON.stringify(BP.S)); } catch (e) { BP.toast("Storage is full. Export a backup in Settings."); } };
    if (now) go(); else saveT = setTimeout(go, 120);
  };
  window.addEventListener("pagehide", function () { BP.save(true); });
  document.addEventListener("visibilitychange", function () { if (document.hidden) BP.save(true); });

  /* ---------- migration from Barpath 1.x ---------- */
  var V1_NAME = { "Bench Press": "barbell-bench-press", "Back Squat": "back-squat", "Squat": "back-squat", "Deadlift": "deadlift", "Overhead Press": "overhead-press", "Barbell Row": "barbell-row", "Pull-Up": "pull-up", "Pull-up": "pull-up" };
  var V1_PR = { bench: "barbell-bench-press", squat: "back-squat", deadlift: "deadlift", ohp: "overhead-press", row: "barbell-row" };
  function slugName(n) { return String(n).toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }
  BP.slugName = slugName;
  function migrate(o) {
    var s = defaults(), lb = o.unit === "lb", k = function (v) { v = parseFloat(v); if (!(v > 0)) return 0; return Math.round((lb ? v * 0.453592 : v) * 100) / 100; };
    s.settings.unit = lb ? "lb" : "kg";
    if (lb) s.settings.bar = 20.41;
    if (typeof o.autoRest === "boolean") s.settings.autoRest = o.autoRest;
    if (typeof o.haptics === "boolean") s.settings.haptics = o.haptics;
    s.onboarded = !!o.activeProgram;
    s.migratedFrom = "v1";
    if (o.profile && o.profile.weight > 0) { s.profile.bw = +o.profile.weight; s.body.weights.push({ date: ymd(), kg: +o.profile.weight }); }
    s.game.xp = +o.xp || 0; s.game.freezes = typeof o.freezes === "number" ? o.freezes : 1;
    s.game.steps = o.steps || {}; if (o.stepGoal) s.game.stepGoal = o.stepGoal;
    Object.keys(o.badges || {}).forEach(function (b) { s.game.badges["v1-" + b] = o.badges[b]; });
    // custom exercises
    var nameToId = {};
    (window.BP_EXERCISES || []).forEach(function (e) { nameToId[e.n.toLowerCase()] = e.id; });
    (o.customExercises || []).forEach(function (c) {
      var id = "c-" + slugName(c.name || "custom");
      if (nameToId[(c.name || "").toLowerCase()]) return;
      s.customEx.push({ id: id, n: c.name, g: "Full Body / Power", e: "Other", ic: "fallback", p: c.muscle || "", s: "", t: "Compound", l: "B", custom: true });
      nameToId[(c.name || "").toLowerCase()] = id;
    });
    function idFor(name) {
      if (!name) return null;
      var low = name.toLowerCase();
      if (nameToId[low]) return nameToId[low];
      if (V1_NAME[name]) return V1_NAME[name];
      var sl = slugName(name), hit = (window.BP_EXERCISES || []).find(function (e) { return e.id === sl; });
      if (hit) return hit.id;
      var id = "c-" + sl;
      s.customEx.push({ id: id, n: name, g: "Full Body / Power", e: "Other", ic: "fallback", p: "", s: "", t: "Compound", l: "B", custom: true });
      nameToId[low] = id; return id;
    }
    // exercise history -> sessions, grouped by date
    var byDate = {};
    Object.keys(o.exerciseHistory || {}).forEach(function (name) {
      (o.exerciseHistory[name] || []).forEach(function (h) {
        if (!h || !h.date) return;
        var sets = (h.sets || []).map(function (x) { return { w: k(x.w), r: parseInt(x.r, 10) || 0, rpe: null, warm: false, done: true }; }).filter(function (x) { return x.r > 0 || x.w > 0; });
        if (!sets.length) return;
        (byDate[h.date] = byDate[h.date] || []).push({ ex: idFor(name), sets: sets });
      });
    });
    var hist = {};
    (o.history || []).forEach(function (h) { if (h && h.date && !hist[h.date]) hist[h.date] = h; });
    Object.keys(hist).forEach(function (d) { if (!byDate[d]) byDate[d] = []; });
    Object.keys(byDate).sort().forEach(function (d) {
      var hh = hist[d] || {}, items = byDate[d].map(function (it) { return { ex: it.ex, sets: it.sets, target: null }; });
      var t = new Date(parseYmd(d)); t.setHours(18);
      s.sessions.push({ id: "m" + d, date: d, start: t.getTime(), end: t.getTime() + 3600000, title: hh.dayName || "Workout", imported: true, items: items, volume: volOf(items) });
    });
    // PRs
    Object.keys(o.prs || {}).forEach(function (pid) {
      var p = o.prs[pid]; if (!p) return;
      var exId = V1_PR[pid] || idFor((o.customLifts || []).filter(function (c) { return c.id === pid; }).map(function (c) { return c.name; })[0]);
      var w = k(p.value), r = parseInt(p.reps, 10) || 1; if (!exId || !(w > 0)) return;
      if (p.seeded) { s.profile.estimates[exId] = w; return; }
      s.prs[exId] = { e1rm: e1rm(w, r), w: w, r: r, date: p.date || ymd() };
    });
    // plan
    var ap = o.activeProgram;
    if (ap && ap.goal && !ap.custom) {
      var goal = ap.goal === "cardio" ? "endurance" : ap.goal, days = clamp(+ap.days || 4, 3, 5);
      if (!window.BP_GOALS[goal]) goal = "powerbuilding";
      s.plan = { type: "program", id: goal + "-" + days, goal: goal, days: days, level: ({ beginner: "B", intermediate: "I", advanced: "E", expert: "E" })[ap.exp] || "I", startedAt: o.startedAt || new Date().toISOString(), weekOffset: o.weekOffset || 0, weekdays: (ap.weekdays && ap.weekdays.length === days) ? ap.weekdays.slice() : window.BP_DEFAULT_DAYS[days].slice(), swaps: {} };
    } else if (ap && ap.custom && o.customPrograms && o.customPrograms[ap.id]) {
      var cp = o.customPrograms[ap.id];
      var r = { id: "r" + BP.uid(), name: cp.name || "My routine", days: (cp.days || []).map(function (d) { return { name: d.name || "Day", items: (d.exercises || d.blocks || []).map(function (x) { return { ex: idFor(x.name), sets: +x.sets || 3, reps: x.reps || "8–12" }; }).filter(function (x) { return x.ex; }) }; }) };
      s.routines.push(r);
      s.plan = { type: "routine", id: r.id, startedAt: o.startedAt || new Date().toISOString(), weekOffset: 0, weekdays: (ap.weekdays || []).slice(0, r.days.length), swaps: {} };
    }
    return s;
  }
  BP._migrate = migrate;

  /* ---------- exercises ---------- */
  var IDX = {};
  function rebuildIndex() { IDX = {}; (window.BP_EXERCISES || []).forEach(function (e) { IDX[e.id] = e; }); ((BP.S && BP.S.customEx) || []).forEach(function (e) { IDX[e.id] = e; }); }
  BP.rebuildIndex = rebuildIndex;
  BP.ex = function (id) { return IDX[id] || { id: id, n: id ? id.replace(/^c-/, "").replace(/-/g, " ") : "Exercise", g: "Full Body / Power", e: "Other", ic: "fallback", p: "", s: "", t: "Compound", l: "B" }; };
  BP.allEx = function () { return (window.BP_EXERCISES || []).concat(BP.S.customEx || []); };
  BP.GROUPS = ["Chest", "Back", "Shoulders", "Biceps", "Triceps", "Forearms & Grip", "Quads", "Hamstrings & Glutes", "Calves", "Core", "Full Body / Power", "Cardio", "Mobility"];
  BP.EQUIP = ["Barbell", "Dumbbell", "Machine", "Cable", "Bodyweight", "Smith Machine", "EZ Bar", "Kettlebell", "Landmine", "Trap Bar", "Cardio Machine", "Other"];
  BP.isTimed = function (e) { return e.t === "Cardio" || e.t === "Mobility" || /plank|hold|carry|dead hang|wall sit/i.test(e.n); };
  BP.isBW = function (e) { return e.e === "Bodyweight" || e.e === "None"; };
  BP.isLower = function (e) { return /Quads|Hamstrings|Calves/.test(e.g) || /deadlift/i.test(e.n); };

  /* ---------- units ---------- */
  BP.unit = function () { return BP.S.settings.unit; };
  BP.toDisp = function (kg) { if (kg == null || kg === "") return ""; var v = BP.S.settings.unit === "lb" ? kg / 0.453592 : kg; return Math.round(v * 10) / 10; };
  BP.toKg = function (v) { v = parseFloat(v); if (isNaN(v)) return null; return BP.S.settings.unit === "lb" ? v * 0.453592 : v; };
  BP.fmtW = function (kg, noUnit) { if (!(kg > 0)) return noUnit ? "0" : "—"; var v = BP.toDisp(kg); return (v % 1 ? v.toFixed(1) : v) + (noUnit ? "" : " " + BP.unit()); };
  BP.fmtVol = function (kg) { var v = BP.toDisp(kg) || 0; return v >= 10000 ? (Math.round(v / 100) / 10) + "k" : Math.round(v).toLocaleString(); };
  BP.step = function () { var sm = BP.S.settings.smallPlates; return BP.S.settings.unit === "lb" ? (sm ? 2.5 : 5) : (sm ? 1.25 : 2.5); };
  BP.roundLoad = function (kg, e) {
    var st = BP.step(); if (e && (e.e === "Dumbbell" || e.e === "Kettlebell")) st = BP.S.settings.unit === "lb" ? 5 : 2;
    var d = BP.toDisp(kg); return BP.toKg(Math.round(d / st) * st);
  };

  /* ---------- strength math ---------- */
  var e1rm = BP.e1rm = function (w, r) { w = +w; r = +r; if (!(w > 0) || !(r > 0)) return 0; return r === 1 ? w : w * (1 + r / 30); };
  function volOf(items) { var v = 0; (items || []).forEach(function (it) { (it.sets || []).forEach(function (s) { if (s.done !== false && !s.warm && s.w > 0 && s.r > 0) v += s.w * s.r; }); }); return Math.round(v); }
  BP.volOf = volOf;
  BP.exHistory = function (id) {
    var out = [];
    BP.S.sessions.forEach(function (ss) {
      (ss.items || []).forEach(function (it) {
        if (it.ex !== id) return;
        var sets = (it.sets || []).filter(function (x) { return x.done !== false && !x.warm && (x.r > 0 || x.w > 0); });
        if (!sets.length) return;
        var best = 0, top = null;
        sets.forEach(function (x) { var e = e1rm(x.w, x.r); if (e > best) { best = e; top = x; } });
        out.push({ date: ss.date, sid: ss.id, sets: sets, e1rm: best, top: top, vol: volOf([{ sets: sets }]) });
      });
    });
    return out.sort(function (a, b) { return a.date < b.date ? -1 : 1; });
  };
  BP.bestE1rm = function (id) {
    var pr = BP.S.prs[id]; var b = pr ? pr.e1rm : 0;
    if (!b && BP.S.profile.estimates[id]) b = BP.S.profile.estimates[id];
    return b;
  };
  BP.RPE_TXT = { 6: "Easy. 4+ reps left in the tank.", 6.5: "3–4 reps left.", 7: "Could do 3 more reps.", 7.5: "2–3 reps left.", 8: "Could do 2 more reps.", 8.5: "1–2 reps left.", 9: "Could do 1 more rep.", 9.5: "Maybe 1 more with perfect form.", 10: "Max effort. Nothing left." };

  /* Suggest a working load (kg) + a plain-language reason. Double progression, adjusted by RPE. */
  BP.suggestInfo = function (e, reps, rpe) {
    if (BP.isTimed(e) || e.t === "Cardio") return null;
    var hi = parseInt(String(reps).split(/[–-]/).pop(), 10) || parseInt(reps, 10) || 8, lo = parseInt(reps, 10) || hi;
    var hist = BP.exHistory(e.id), last = hist[hist.length - 1];
    if (BP.isBW(e) && !(last && last.top && last.top.w > 0)) {
      if (last && last.top) return { w: null, why: "Last time: " + last.sets.map(function (x) { return x.r; }).join(", ") + " reps. Add 1 rep to a set.", last: last };
      return null;
    }
    var rir = 10 - (rpe || 8), U = BP.S.settings.unit === "lb" ? 0.453592 : 1;
    if (last && last.top && last.top.w > 0) {
      var t = last.top, lastRpe = t.rpe || null, rr = lastRpe || rpe || 8;
      var hitTop = last.sets.every(function (x) { return x.r >= hi; });
      var w = t.w, why;
      var lastTxt = BP.fmtW(t.w) + " × " + t.r + (lastRpe ? " @ RPE " + lastRpe : "");
      if (t.r && (t.r > hi + 3 || t.r < lo - 3)) { w = e1rm(t.w, t.r) / (1 + (lo + rir) / 30); why = "New rep range. Weight worked out from your best set (" + lastTxt + ")."; }
      else if (hitTop && rr <= (rpe || 8)) {
        var inc = (BP.isLower(e) ? 2 : 1) * BP.step() * U;
        if (e.e === "Dumbbell" || e.e === "Kettlebell") inc = BP.S.settings.unit === "lb" ? 5 * U : 2;
        w = t.w + inc; why = "You hit every rep last time (" + lastTxt + "). Time to add " + BP.fmtW(BP.roundLoad(w, e) - t.w) + ".";
      }
      else if (rr >= 9.5 && t.r < lo) { w = t.w * 0.95; why = "Last time was a grind (" + lastTxt + "). A little lighter to rebuild clean reps."; }
      else { why = "Same weight as last time (" + lastTxt + "). Beat it by 1 rep on any set."; }
      return { w: BP.roundLoad(w, e), why: why, last: last };
    }
    var est = BP.bestE1rm(e.id);
    if (est > 0) return { w: BP.roundLoad(est / (1 + (lo + rir) / 30), e), why: "Based on your starting estimate. Adjust if it feels off.", last: null };
    return null;
  };
  BP.suggest = function (e, reps, rpe) { var i = BP.suggestInfo(e, reps, rpe); return i ? i.w : null; };
  /* Most reps ever at or above a weight (working sets) */
  BP.bestRepsAt = function (id, kg) {
    var best = 0; BP.exHistory(id).forEach(function (h) { h.sets.forEach(function (x) { if (x.w >= kg - 0.01 && x.r > best) best = x.r; }); }); return best;
  };
  BP.bestVolume = function (id) { var b = 0; BP.exHistory(id).forEach(function (h) { if (h.vol > b) b = h.vol; }); return b;  };
  BP.warmups = function (workKg, e) {
    var bar = BP.S.settings.bar || 20;
    if (!(workKg > bar + 15) || e.e !== "Barbell" && e.e !== "Trap Bar" && e.e !== "Smith Machine") return [];
    var out = [{ w: bar, r: 10 }], seen = {}; seen[Math.round(bar)] = 1;
    [[.4, 5], [.6, 3], [.8, 2]].forEach(function (p) { var w = BP.roundLoad(workKg * p[0], e); if (w > bar && !seen[Math.round(w)]) { seen[Math.round(w)] = 1; out.push({ w: w, r: p[1] }); } });
    return out.map(function (x) { return { w: x.w, r: x.r, rpe: null, warm: true, done: false }; });
  };
  BP.platesFor = function (kg) {
    var lb = BP.S.settings.unit === "lb", total = BP.toDisp(kg), bar = BP.toDisp(BP.S.settings.bar || 20);
    var avail = lb ? [45, 35, 25, 10, 5, 2.5, 1.25] : [25, 20, 15, 10, 5, 2.5, 1.25, 0.5];
    var side = (total - bar) / 2, out = [];
    if (side <= 0) return { side: [], bar: bar, rest: 0 };
    avail.forEach(function (p) { while (side >= p - 1e-6) { out.push(p); side -= p; } });
    return { side: out, bar: bar, rest: Math.round(side * 2 * 100) / 100 };
  };

  /* ---------- program engine ---------- */
  BP.planWeek = function (plan, date) {
    plan = plan || BP.S.plan; if (!plan) return { idx: 0, block: 1, wib: 0 };
    var start = mondayOf(new Date(plan.startedAt)), now = mondayOf(date || new Date());
    var idx = Math.max(0, Math.round((now - start) / (7 * 864e5)) + (plan.weekOffset || 0));
    return { idx: idx, block: Math.floor(idx / 4) + 1, wib: idx % 4, week: window.BP_WEEKS[idx % 4] };
  };
  BP.planDays = function (plan) {
    plan = plan || BP.S.plan; if (!plan) return [];
    if (plan.type === "routine") { var r = BP.routine(plan.id); return r ? r.days : []; }
    return window.BP_PLAN.days(plan.goal, plan.dayKeys || []);
  };
  BP.splitName = function (plan) {
    plan = plan || BP.S.plan; if (!plan || plan.type !== "program") return "";
    if (plan.split === "custom") return (plan.dayKeys || []).map(function (k) { var t = window.BP_PLAN.days(plan.goal, [k])[0]; return t ? t.name : k; }).join(" / ");
    var sp = window.BP_PLAN.split(plan.goal, plan.split); return sp ? sp.name : (plan.dayKeys || []).length + " days";
  };
  BP.routine = function (id) { return (BP.S.routines || []).filter(function (r) { return r.id === id; })[0] || null; };
  BP.planName = function (plan) {
    plan = plan || BP.S.plan; if (!plan) return "No plan";
    if (plan.type === "routine") { var r = BP.routine(plan.id); return r ? r.name : "Routine"; }
    return window.BP_GOALS[plan.goal].name + " · " + BP.splitName(plan);
  };
  /* Build concrete items for plan day dayIdx at a given week */
  BP.buildDay = function (dayIdx, date, plan) {
    plan = plan || BP.S.plan; var days = BP.planDays(plan), day = days[dayIdx]; if (!day) return null;
    var wk = BP.planWeek(plan, date), rpe = plan.type === "program" ? wk.week.rpe : 8, swaps = plan.swaps || {};
    var items = [];
    if (plan.type === "routine") {
      day.items.forEach(function (it, i) {
        items.push({ ex: swaps[dayIdx + ":" + i] || it.ex, slot: dayIdx + ":" + i, target: { sets: it.sets || 3, reps: it.reps || "8–12", rpe: it.rpe || 8 }, link: !!it.link, sets: [] });
      });
    } else {
      day.slots.forEach(function (sl, i) {
        var key = dayIdx + ":" + i, ex, sets, reps, presc = null;
        if (sl[0] === "c") { ex = sl[1][0]; presc = sl[2][wk.wib]; sets = 1; reps = presc; }
        else {
          ex = sl[0] === "m" ? sl[1] : sl[1][(wk.block - 1) % sl[1].length];
          sets = sl[2] + (plan.level === "B" ? -1 : plan.level === "E" ? 1 : 0);
          if (wk.wib === 2) sets += 1;
          if (wk.wib === 3) sets = Math.round(sets * 0.6);
          sets = clamp(sets, 2, 8); reps = sl[3];
        }
        items.push({ ex: swaps[key] || ex, slot: key, target: { sets: sets, reps: reps, rpe: rpe, presc: presc, deload: wk.wib === 3 }, link: false, sets: [] });
      });
    }
    return { name: day.name, focus: day.focus || "", items: items, week: wk };
  };
  /* Weekday → plan day for the week containing `date`. One-off moves: plan.weekMaps[mondayYmd]; permanent: plan.dayAt. */
  BP.weekMap = function (date, plan) {
    plan = plan || BP.S.plan; var map = {}; if (!plan) return map;
    var wd = (plan.weekdays || []).slice().sort(function (a, b) { return ((a + 6) % 7) - ((b + 6) % 7); });
    var n = BP.planDays(plan).length; if (!n) return map;
    if (plan.dayAt && Object.keys(plan.dayAt).every(function (k) { return plan.dayAt[k] < n; })) Object.keys(plan.dayAt).forEach(function (k) { map[k] = plan.dayAt[k]; });
    else wd.forEach(function (d, i) { map[d] = i % n; });
    var wk = (plan.weekMaps || {})[ymd(mondayOf(date || new Date()))];
    if (wk && Object.keys(wk).every(function (k) { return wk[k] < n; })) { map = {}; Object.keys(wk).forEach(function (k) { map[k] = wk[k]; }); }
    return map;
  };
  BP.dayIdxForDate = function (date, plan) { var v = BP.weekMap(date, plan)[date.getDay()]; return v == null ? null : v; };
  /* Move a workout. once=true → just this week; else change the weekly schedule. Swaps if the target day has a workout. */
  BP.moveDay = function (fromDow, toDow, once, date) {
    var plan = BP.S.plan; if (!plan || fromDow === toDow) return;
    if (once) {
      var k = ymd(mondayOf(date || new Date())), m = BP.weekMap(date || new Date(), plan), x0 = m[fromDow], y0 = m[toDow];
      if (x0 == null) return;
      delete m[fromDow]; m[toDow] = x0; if (y0 != null) m[fromDow] = y0;
      plan.weekMaps = plan.weekMaps || {};
      Object.keys(plan.weekMaps).forEach(function (w) { if (w < ymd(BP.addDays(mondayOf(new Date()), -14))) delete plan.weekMaps[w]; });
      plan.weekMaps[k] = m;
    } else {
      var dayAt = BP.weekMap(new Date(), Object.assign({}, plan, { weekMaps: {} })), x = dayAt[fromDow], y = dayAt[toDow];
      if (x == null) return;
      delete dayAt[fromDow]; dayAt[toDow] = x; if (y != null) dayAt[fromDow] = y;
      plan.dayAt = dayAt; plan.weekdays = Object.keys(dayAt).map(Number);
      var ck = ymd(mondayOf(new Date())), cw = (plan.weekMaps || {})[ck];
      if (cw && cw[fromDow] != null) { var p0 = cw[fromDow], q0 = cw[toDow]; delete cw[fromDow]; cw[toDow] = p0; if (q0 != null) cw[fromDow] = q0; }
    }
  };
  BP.sessionOn = function (d) { var s = typeof d === "string" ? d : ymd(d); return BP.S.sessions.filter(function (x) { return x.date === s; }); };
  /* Next day to train: first plan day this week not yet done; fallback today's scheduled day */
  BP.nextUp = function () {
    var plan = BP.S.plan; if (!plan) return null;
    var days = BP.planDays(plan); if (!days.length) return null;
    var mon = mondayOf(new Date()), doneIdx = {};
    BP.S.sessions.forEach(function (s) { if (s.planKey === planKey(plan) && parseYmd(s.date) >= mon && s.dayIdx != null) doneIdx[s.dayIdx] = 1; });
    var todayIdx = BP.dayIdxForDate(new Date(), plan);
    if (todayIdx != null && !doneIdx[todayIdx]) return { dayIdx: todayIdx, scheduled: true };
    for (var i = 0; i < days.length; i++) if (!doneIdx[i]) return { dayIdx: i, scheduled: false, behind: true };
    return { dayIdx: 0, scheduled: false, weekDone: true };
  };
  var planKey = BP.planKey = function (plan) { plan = plan || BP.S.plan; return plan ? plan.type + ":" + plan.id + ":" + plan.startedAt : ""; };

  /* ---------- swaps: 3 suggestions in the same muscle group ---------- */
  BP.swapSuggestions = function (id, exclude) {
    var e = BP.ex(id), ex = exclude || {};
    var pool = BP.allEx().filter(function (x) { return x.g === e.g && x.id !== id && !ex[x.id] && x.t !== "Mobility"; });
    var score = function (x) {
      var s = 0;
      if (x.p === e.p) s += 4;
      if (x.t === e.t) s += 2;
      if (x.e !== e.e) s += 1.5; // a different tool is the usual reason to swap
      if (x.l === "B") s += .5;
      var h = BP.exHistory(x.id).length; s += Math.min(h, 3) * .4;
      return s;
    };
    return pool.sort(function (a, b) { return score(b) - score(a); }).slice(0, 3);
  };

  /* ---------- XP + levels ---------- */
  BP.level = function (xp) { var lvl = 1, need = 500, x = xp; while (x >= need) { x -= need; lvl++; need = Math.round(need * 1.15); } return { lvl: lvl, into: x, need: need }; };
  BP.addXp = function (n) { BP.S.game.xp = (BP.S.game.xp || 0) + n; };

  /* streak in weeks: consecutive weeks (ending this or last week) with >= planned sessions (or >=1 without plan) */
  BP.weekStreak = function () {
    var target = BP.S.plan ? Math.max(1, BP.planDays().length) : 1, counts = {};
    BP.S.sessions.forEach(function (s) { var k = ymd(mondayOf(parseYmd(s.date))); counts[k] = (counts[k] || 0) + 1; });
    var m = mondayOf(new Date()), n = 0, cur = counts[ymd(m)] || 0;
    if (cur >= target) n = 1;
    for (var i = 1; i < 520; i++) { var k = ymd(BP.addDays(m, -7 * i)); if ((counts[k] || 0) >= target) n++; else break; }
    return n;
  };

  /* ---------- feedback ---------- */
  BP.buzz = function (p) { if (BP.S && BP.S.settings.haptics && navigator.vibrate) { try { navigator.vibrate(p || 12); } catch (e) {} } };
  var toastT;
  BP.toast = function (msg) {
    var t = $(".toast"); if (t) t.remove();
    t = document.createElement("div"); t.className = "toast"; t.textContent = msg; document.body.appendChild(t);
    clearTimeout(toastT); toastT = setTimeout(function () { t.remove(); }, 2600);
  };
  BP.sheet = function (html, opts) {
    BP.closeSheet();
    var sc = document.createElement("div"); sc.className = "scrim"; sc.id = "scrim";
    var sh = document.createElement("div"); sh.className = "sheet"; sh.id = "sheet"; sh.setAttribute("role", "dialog");
    sh.innerHTML = '<div class="grab"></div>' + html;
    sc.onclick = function () { BP.closeSheet(); if (opts && opts.onClose) opts.onClose(); };
    document.body.appendChild(sc); document.body.appendChild(sh);
    BP.hydrateIcons(sh);
    return sh;
  };
  BP.closeSheet = function () { var a = $("#sheet"), b = $("#scrim"); if (a) a.remove(); if (b) b.remove(); };
  BP.confirm = function (title, body, okLabel, onOk, danger) {
    var sh = BP.sheet('<h3 class="d">' + esc(title) + '</h3><p class="sub">' + esc(body) + '</p><div class="stack"><button class="btn ' + (danger ? "dark" : "") + '" id="cfOk">' + esc(okLabel) + '</button><button class="btn secondary" id="cfNo">Cancel</button></div>');
    $("#cfOk", sh).onclick = function () { BP.closeSheet(); onOk(); };
    $("#cfNo", sh).onclick = BP.closeSheet;
  };

  /* ---------- router ---------- */
  BP.routes = {};
  BP.go = function (path, replace) { if (replace) location.replace("#" + path); else location.hash = path; };
  BP.back = function (fallback) { if (history.length > 1 && BP._navCount > 1) history.back(); else BP.go(fallback || "/home", true); };
  BP._navCount = 0;
  BP.render = function () {
    var S = BP.S, path = location.hash.replace(/^#/, "") || "/home";
    if (!S.onboarded && !/^\/(onboard|welcome)/.test(path)) { BP.go("/welcome", true); return; }
    if (S.active && !/^\/(workout|summary)/.test(path) && !BP._allowAway) { BP._allowAway = false; }
    var parts = path.split("/").filter(Boolean), name = parts[0] || "home", fn = BP.routes[name] || BP.routes.home;
    var lift = name === "workout";
    document.documentElement.setAttribute("data-mode", lift ? "lift" : "plan");
    var meta = document.querySelector('meta[name="theme-color"]'); if (meta) meta.setAttribute("content", lift || name === "welcome" ? "#0A0C12" : "#F5F6F8");
    BP.closeSheet();
    var app = $("#app");
    var html = fn.apply(null, parts.slice(1));
    if (typeof html === "string") app.innerHTML = html;
    var tabs = { home: 1, train: 1, library: 1, progress: 1 };
    var nav = $("#nav");
    nav.classList.toggle("hidden", !tabs[name]);
    BP.$$("button", nav).forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-go") === "/" + name); });
    BP.hydrateIcons(app);
    if (BP.after) { var a = BP.after; BP.after = null; a(); }
    if (!BP._keepScroll) window.scrollTo(0, 0); BP._keepScroll = false;
  };
  BP.rerender = function () { BP._keepScroll = true; var y = window.scrollY; BP.render(); window.scrollTo(0, y); };
  window.addEventListener("hashchange", function () { BP._navCount++; BP.render(); });

  /* delegate [data-go] clicks */
  document.addEventListener("click", function (ev) {
    var t = ev.target.closest("[data-go]"); if (!t) return;
    ev.preventDefault(); var to = t.getAttribute("data-go");
    if (to === "back") BP.back(t.getAttribute("data-fallback")); else BP.go(to);
  });
})();
