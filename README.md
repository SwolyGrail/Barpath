# Barpath

**Train with a plan. Lift with intent.**

Barpath is an installable workout tracker that runs entirely in your browser. No account, no backend, and no internet needed after the first load. Your data stays on your device.

## What's in 2.0

- **Plans:** 12 periodized programs (Powerbuilding, Hypertrophy, Powerlifting, Cardio/Endurance × 3/4/5 days) in 4-week blocks (Volume → Build → Peak → Deload). Accessories rotate each block. Beginner, Intermediate and Expert volume.
- **Your own routines:** build multi-day routines or single workouts, with supersets, and use one as your plan.
- **Library:** 181 exercises with equipment-specific illustrated icons and form cues, plus custom exercises.
- **Lift mode:** dark workout screen, weight suggestions from your last session and RPE, automatic warm-up sets, plate math, auto rest timer, screen wake lock, RPE per set and automatic PRs (Epley e1RM).
- **Swaps:** 3 same-muscle suggestions or browse the library, then keep it "just for today" or "for future workouts".
- **After the workout:** summary, XP and awards, and a shareable image card.
- **Progress:** strength trends, weekly volume and sets per muscle, calendar heatmap, bodyweight and measurements, awards, history.
- **Data:** export and import JSON backups. Barpath 1.x data migrates automatically.

## Files

```
index.html        app shell
styles.css        Plan (light) and Lift (dark) themes
exercises.js      exercise library + form cues
programs.js       program templates
js/core.js        state, storage, migration, program engine, router
js/plan.js        onboarding, home, train, library, builder, settings
js/lift.js        workout, swaps, rest timer, PRs, summary, share card
js/progress.js    charts, progress tabs, awards
exercise-icons/   recolorable SVG exercise icons
fonts/            Archivo, Geist, Geist Mono (self-hosted)
icons/            app icons
service-worker.js offline cache (bump CACHE on each release)
```

## Run locally

```bash
python3 -m http.server 8000
```

Open `http://localhost:8000`.

## Deploy

GitHub Pages: Settings → Pages → Deploy from a branch → `main` / root. Keep the files flat at the repo root. When you ship a change, bump `CACHE` in `service-worker.js` and the `?v=` query strings in `index.html` so installed apps show the update banner.
