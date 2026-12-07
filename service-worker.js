/* Barpath service worker: offline-first app shell. Bump CACHE on every release. */
var CACHE = "barpath-v2.3.0";
var CORE = ["./", "index.html", "styles.css?v=2.3.0", "manifest.json", "logo.svg", "exercises.js?v=2.3.0", "programs.js?v=2.3.0", "js/core.js?v=2.3.0", "js/plan.js?v=2.3.0", "js/lift.js?v=2.3.0", "js/progress.js?v=2.3.0", "js/habits.js?v=2.3.0", "js/boot.js?v=2.3.0", "fonts/archivo.woff2", "fonts/geist.woff2", "fonts/geist-mono.woff2", "icons/apple-touch-icon.png?v=2.3.0", "icons/favicon-32.png?v=2.3.0", "icons/icon-192-maskable.png?v=2.3.0", "icons/icon-192.png?v=2.3.0", "icons/icon-512-maskable.png?v=2.3.0", "icons/icon-512.png?v=2.3.0"];
var ICONS = ["exercise-icons/ab-wheel.svg", "exercise-icons/back-extension.svg", "exercise-icons/back-squat.svg", "exercise-icons/barbell-bench.svg", "exercise-icons/barbell-curl.svg", "exercise-icons/barbell-overhead-press.svg", "exercise-icons/barbell-row.svg", "exercise-icons/battle-ropes.svg", "exercise-icons/box-jump.svg", "exercise-icons/burpee.svg", "exercise-icons/cable-crunch.svg", "exercise-icons/cable-curl.svg", "exercise-icons/cable-fly.svg", "exercise-icons/cable-kickback.svg", "exercise-icons/cable-lateral-raise.svg", "exercise-icons/cable-row.svg", "exercise-icons/chin-up.svg", "exercise-icons/cycling.svg", "exercise-icons/deadlift.svg", "exercise-icons/dip.svg", "exercise-icons/dumbbell-bench.svg", "exercise-icons/dumbbell-curl.svg", "exercise-icons/dumbbell-fly.svg", "exercise-icons/dumbbell-rdl.svg", "exercise-icons/dumbbell-row.svg", "exercise-icons/dumbbell-shoulder-press.svg", "exercise-icons/face-pull.svg", "exercise-icons/fallback.svg", "exercise-icons/farmers-carry.svg", "exercise-icons/front-raise.svg", "exercise-icons/front-squat.svg", "exercise-icons/goblet-squat.svg", "exercise-icons/hack-squat.svg", "exercise-icons/hammer-curl.svg", "exercise-icons/hanging-leg-raise.svg", "exercise-icons/hip-abduction.svg", "exercise-icons/hip-thrust.svg", "exercise-icons/incline-barbell-press.svg", "exercise-icons/incline-dumbbell-press.svg", "exercise-icons/inverted-row.svg", "exercise-icons/kettlebell-swing.svg", "exercise-icons/landmine-press.svg", "exercise-icons/lat-pulldown.svg", "exercise-icons/lateral-raise.svg", "exercise-icons/leg-curl.svg", "exercise-icons/leg-extension.svg", "exercise-icons/leg-press.svg", "exercise-icons/lunge.svg", "exercise-icons/machine-chest-press.svg", "exercise-icons/machine-row.svg", "exercise-icons/machine-shoulder-press.svg", "exercise-icons/med-ball-slam.svg", "exercise-icons/overhead-triceps-extension.svg", "exercise-icons/pallof-press.svg", "exercise-icons/pec-deck.svg", "exercise-icons/plank.svg", "exercise-icons/power-clean.svg", "exercise-icons/preacher-curl.svg", "exercise-icons/pull-up.svg", "exercise-icons/push-up.svg", "exercise-icons/rear-delt-fly.svg", "exercise-icons/romanian-deadlift.svg", "exercise-icons/rowing-machine.svg", "exercise-icons/running.svg", "exercise-icons/seated-calf-raise.svg", "exercise-icons/shrug.svg", "exercise-icons/side-plank.svg", "exercise-icons/sit-up.svg", "exercise-icons/skull-crusher.svg", "exercise-icons/sled-push.svg", "exercise-icons/split-squat.svg", "exercise-icons/stair-climber.svg", "exercise-icons/standing-calf-raise.svg", "exercise-icons/step-up.svg", "exercise-icons/straight-arm-pulldown.svg", "exercise-icons/sumo-deadlift.svg", "exercise-icons/t-bar-row.svg", "exercise-icons/trap-bar-deadlift.svg", "exercise-icons/triceps-kickback.svg", "exercise-icons/triceps-pushdown.svg", "exercise-icons/upright-row.svg"];
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.addAll(CORE).then(function () { return c.addAll(ICONS).catch(function () {}); });
  }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("message", function (e) { if (e.data === "skipWaiting") self.skipWaiting(); });
self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  if (req.mode === "navigate") {
    e.respondWith(fetch(req).then(function (r) { var cp = r.clone(); caches.open(CACHE).then(function (c) { c.put("index.html", cp); }); return r; }).catch(function () { return caches.match("index.html"); }));
    return;
  }
  e.respondWith(caches.match(req).then(function (hit) {
    return hit || fetch(req).then(function (r) { if (r.ok) { var cp = r.clone(); caches.open(CACHE).then(function (c) { c.put(req, cp); }); } return r; });
  }));
});
