/* Barpath boot + service worker + update banner */
(function () {
  "use strict";
  var BP = window.BP;
  try { BP.load(); } catch (e) { console.error(e); BP.S = null; }
  if (!BP.S) { document.getElementById("app").innerHTML = '<div class="screen"><h1 class="d">Something went wrong</h1><p>Your data could not be read. Export it from another device or erase it in Settings.</p></div>'; return; }
  if (BP.S.migratedFrom === "v1" && !BP.S.migrationNoted) {
    BP.S.migrationNoted = true; BP.save();
    setTimeout(function () { BP.toast("Welcome to Barpath 2.0. Your history, PRs and plan came with you."); }, 600);
  }
  BP.render();
  if (BP.S.active && !/workout|summary/.test(location.hash)) setTimeout(function () { BP.toast("You have a workout in progress. Tap Resume on Home."); }, 500);

  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    navigator.serviceWorker.register("service-worker.js").then(function (reg) {
      var show = function (w) {
        if (document.querySelector(".banner")) return;
        var b = document.createElement("div"); b.className = "banner";
        b.innerHTML = '<span class="grow">A new version of Barpath is ready.</span><button class="btn sm">Update</button>';
        b.querySelector("button").onclick = function () { BP.save(true); w.postMessage("skipWaiting"); };
        document.body.appendChild(b);
      };
      if (reg.waiting && navigator.serviceWorker.controller) show(reg.waiting);
      reg.addEventListener("updatefound", function () {
        var w = reg.installing; if (!w) return;
        w.addEventListener("statechange", function () { if (w.state === "installed" && navigator.serviceWorker.controller) show(w); });
      });
      setInterval(function () { reg.update().catch(function () {}); }, 60 * 60 * 1000);
    }).catch(function () {});
    var reloaded = false;
    navigator.serviceWorker.addEventListener("controllerchange", function () { if (reloaded) return; reloaded = true; location.reload(); });
  }
})();
