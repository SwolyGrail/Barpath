/* Barpath programs: 4 goals x 3/4/5-day splits.
   Slots: ['m', id, sets, reps]  fixed main lift (PRs stay measurable)
          ['p', [ids], sets, reps] rotating pool (block 1 = first option, block 2 = second...)
          ['c', [ids], [w1,w2,w3,w4]] cardio: pick a machine, prescription changes by week
   Sets are the Intermediate baseline; level and week adjust them in app.js. */
(function () {
  var INC = ['incline-dumbbell-press', 'incline-barbell-press', 'incline-machine-press'],
      FLY = ['cable-fly', 'pec-deck-fly', 'low-to-high-cable-fly'],
      LAT = ['cable-lateral-raise', 'lateral-raise', 'machine-lateral-raise'],
      VPULL = ['lat-pulldown', 'neutral-grip-pull-up', 'close-grip-lat-pulldown'],
      ROW = ['chest-supported-row', 'seated-cable-row', 'dumbbell-row'],
      BI = ['barbell-curl', 'incline-dumbbell-curl', 'bayesian-cable-curl'],
      BI2 = ['hammer-curl', 'preacher-curl', 'cable-curl'],
      TRI = ['rope-pushdown', 'bar-pushdown', 'single-arm-cable-pushdown'],
      TRI2 = ['overhead-triceps-extension', 'ez-bar-skull-crusher', 'overhead-cable-extension'],
      QUAD = ['leg-press', 'hack-squat', 'pendulum-squat'],
      UNI = ['bulgarian-split-squat', 'walking-lunge', 'front-foot-elevated-split-squat'],
      HAM = ['lying-leg-curl', 'seated-leg-curl', 'lying-leg-curl'],
      HINGE = ['romanian-deadlift', 'dumbbell-rdl', 'good-morning'],
      GLUTE = ['hip-thrust', 'machine-hip-thrust', 'glute-bridge'],
      CALF = ['standing-calf-raise', 'seated-calf-raise', 'leg-press-calf-raise'],
      CORE = ['hanging-leg-raise', 'cable-crunch', 'ab-wheel-rollout'],
      REAR = ['face-pull', 'reverse-pec-deck', 'rear-delt-fly'],
      SHP = ['seated-dumbbell-shoulder-press', 'arnold-press', 'machine-shoulder-press'],
      CHEST2 = ['dumbbell-bench-press', 'machine-chest-press', 'weighted-dip'],
      CARDIO = ['treadmill-run', 'stationary-bike', 'rowing-machine', 'air-bike', 'stair-climber', 'elliptical', 'skierg', 'outdoor-run'];
  function d(name, focus, slots) { return { name: name, focus: focus, slots: slots }; }
  var INT = ['6 × 2 min hard / 2 min easy', '7 × 2 min hard / 2 min easy', '8 × 2 min hard / 2 min easy', '4 × 2 min hard / 2 min easy'],
      INT2 = ['8 × 90 s hard / 90 s easy', '9 × 90 s hard / 90 s easy', '10 × 90 s hard / 90 s easy', '5 × 90 s hard / 90 s easy'],
      TEMPO = ['20 min at RPE 7', '25 min at RPE 7', '30 min at RPE 7', '15 min at RPE 6'],
      LONG = ['45 min easy, Zone 2', '55 min easy, Zone 2', '65 min easy, Zone 2', '35 min easy, Zone 2'],
      EASY = ['30 min very easy', '35 min very easy', '40 min very easy', '25 min very easy'];

  var P = {};
  P['powerbuilding-3'] = { split: 'Upper / Lower / Full', days: [
    d('Upper', 'Press and pull, strength + size', [['m','barbell-bench-press',4,'5'],['m','weighted-pull-up',3,'6'],['m','overhead-press',3,'6'],['p',ROW,3,'8–10'],['p',INC,3,'8–12'],['p',LAT,3,'12–15'],['p',BI,2,'10–12'],['p',TRI,2,'10–12']]),
    d('Lower', 'Squat-focused legs', [['m','back-squat',4,'5'],['p',HINGE,3,'6–8'],['p',QUAD,3,'10–12'],['p',UNI,2,'10 / leg'],['p',HAM,3,'10–12'],['p',CALF,3,'12–15'],['p',CORE,3,'10–15']]),
    d('Full Body', 'Deadlift power + accessories', [['m','deadlift',3,'5'],['p',CHEST2,3,'6–8'],['m','pendlay-row',3,'6–8'],['p',SHP,3,'8–10'],['p',VPULL,3,'10–12'],['p',FLY,2,'12–15'],['p',BI2,2,'12']])]};
  P['powerbuilding-4'] = { split: 'Upper Power / Lower Power / Upper Hyp / Lower Hyp', days: [
    d('Upper Power', 'Heavy press and pull', [['m','barbell-bench-press',4,'3–5'],['m','weighted-pull-up',4,'4–6'],['m','overhead-press',3,'5'],['m','pendlay-row',3,'5'],['m','close-grip-bench-press',3,'6–8'],['p',BI,2,'8']]),
    d('Lower Power', 'Heavy squat and pull', [['m','back-squat',4,'3–5'],['m','deadlift',3,'3–5'],['p',QUAD,3,'8–10'],['p',HAM,3,'8–10'],['p',CALF,3,'10–12']]),
    d('Upper Hypertrophy', 'Pump volume', [['p',INC,3,'8–12'],['p',VPULL,3,'10–12'],['p',FLY,3,'12–15'],['p',ROW,3,'10–12'],['p',LAT,4,'15–20'],['p',BI2,3,'12'],['p',TRI2,3,'12']]),
    d('Lower Hypertrophy', 'Quads, hams, calves, core', [['m','front-squat',3,'8–10'],['p',HINGE,3,'8–10'],['p',UNI,2,'10–12 / leg'],['m','leg-extension',3,'12–15'],['p',HAM,3,'12–15'],['p',CALF,4,'15–20'],['p',CORE,3,'12–15']])]};
  P['powerbuilding-5'] = { split: 'Push / Pull / Legs / Upper / Lower', days: [
    d('Push', 'Chest, shoulders, triceps', [['m','barbell-bench-press',4,'4–6'],['m','overhead-press',3,'5'],['p',INC,3,'8–10'],['p',LAT,3,'12–15'],['p',FLY,2,'12–15'],['p',TRI,3,'10–12']]),
    d('Pull', 'Back, rear delts, biceps', [['m','weighted-pull-up',4,'5–6'],['m','pendlay-row',3,'6–8'],['p',VPULL,3,'10–12'],['p',REAR,3,'15–20'],['p',BI,3,'10–12'],['p',BI2,2,'12']]),
    d('Legs', 'Squat and posterior chain', [['m','back-squat',4,'4–6'],['p',HINGE,3,'6–8'],['p',QUAD,3,'10–12'],['p',HAM,3,'10–12'],['p',CALF,4,'12–15'],['p',CORE,2,'10–15']]),
    d('Upper', 'Volume push and pull', [['m','incline-barbell-press',3,'8–10'],['p',ROW,3,'10–12'],['p',SHP,3,'10–12'],['p',FLY,3,'12–15'],['p',LAT,3,'15–20'],['p',BI2,3,'12'],['p',TRI2,3,'12']]),
    d('Lower', 'Quads, glutes, calves, core', [['m','front-squat',3,'8–10'],['p',GLUTE,3,'10–12'],['p',UNI,2,'12 / leg'],['m','leg-extension',3,'15–20'],['p',HAM,3,'15–20'],['p',CALF,4,'15–20'],['p',CORE,3,'12–15']])]};

  P['hypertrophy-3'] = { split: 'Push / Pull / Legs', days: [
    d('Push', 'Chest, shoulders, triceps', [['p',INC,3,'8–12'],['m','barbell-bench-press',3,'8–10'],['p',SHP,3,'10–12'],['p',FLY,3,'12–15'],['p',LAT,3,'15–20'],['p',TRI2,3,'12–15'],['p',TRI,3,'12–15']]),
    d('Pull', 'Back, rear delts, biceps', [['m','weighted-pull-up',3,'8–10'],['p',ROW,3,'10–12'],['p',VPULL,3,'12–15'],['p',REAR,3,'15–20'],['p',BI,3,'10–12'],['p',BI2,3,'12–15']]),
    d('Legs', 'Quads, hams, glutes, calves', [['m','back-squat',3,'8–10'],['p',HINGE,3,'10–12'],['p',QUAD,3,'12–15'],['m','leg-extension',3,'15–20'],['p',HAM,3,'12–15'],['p',CALF,4,'15–20'],['p',CORE,3,'12–15']])]};
  P['hypertrophy-4'] = { split: 'Upper / Lower / Upper / Lower', days: [
    d('Upper A', 'Strength-biased volume', [['m','barbell-bench-press',3,'8–10'],['m','weighted-pull-up',3,'8–10'],['m','overhead-press',3,'10–12'],['p',ROW,3,'10–12'],['p',LAT,3,'15–20'],['p',BI,3,'12'],['p',TRI,3,'12–15']]),
    d('Lower A', 'Quad-biased', [['m','back-squat',3,'8–10'],['p',HINGE,3,'10–12'],['p',QUAD,3,'12–15'],['m','leg-extension',3,'15–20'],['p',HAM,3,'12–15'],['p',CALF,4,'15–20']]),
    d('Upper B', 'Hypertrophy emphasis', [['p',INC,3,'10–12'],['p',VPULL,3,'10–12'],['p',FLY,3,'12–15'],['p',ROW,3,'12–15'],['p',REAR,3,'15–20'],['p',BI2,3,'12–15'],['p',TRI2,3,'12–15']]),
    d('Lower B', 'Posterior-biased', [['m','deadlift',2,'6–8'],['m','front-squat',3,'10–12'],['p',UNI,2,'12 / leg'],['p',GLUTE,3,'12–15'],['p',HAM,3,'15–20'],['p',CALF,4,'15–20'],['p',CORE,3,'15']])]};
  P['hypertrophy-5'] = { split: 'Push / Pull / Legs / Upper / Lower', days: [
    d('Push', 'Chest, shoulders, triceps', [['p',INC,3,'8–12'],['m','machine-chest-press',3,'10–12'],['p',SHP,3,'10–12'],['p',FLY,3,'12–15'],['p',LAT,4,'15–20'],['p',TRI2,3,'12–15'],['p',TRI,3,'12–15']]),
    d('Pull', 'Back, rear delts, biceps', [['m','weighted-pull-up',3,'8–10'],['p',ROW,3,'10–12'],['p',VPULL,3,'12–15'],['p',REAR,3,'15–20'],['p',BI,3,'10–12'],['p',BI2,3,'12–15']]),
    d('Legs', 'Quads, hams, glutes', [['m','back-squat',3,'8–10'],['p',HINGE,3,'10–12'],['p',QUAD,3,'12–15'],['m','leg-extension',3,'15–20'],['p',HAM,3,'15–20'],['p',CALF,4,'15–20'],['p',CORE,3,'12–15']]),
    d('Upper', 'Extra push and pull', [['m','incline-barbell-press',3,'8–10'],['p',ROW,3,'10–12'],['m','arnold-press',3,'10–12'],['p',FLY,3,'12–15'],['p',LAT,3,'15–20'],['p',BI2,3,'12'],['m','dip',3,'10–12']]),
    d('Lower', 'Posterior, calves, core', [['m','front-squat',3,'8–10'],['p',GLUTE,3,'10–12'],['p',UNI,2,'12 / leg'],['m','leg-extension',3,'15–20'],['p',HAM,3,'15–20'],['p',CALF,4,'15–20'],['p',CORE,3,'15']])]};

  P['powerlifting-3'] = { split: 'Squat / Bench / Deadlift', days: [
    d('Squat Day', 'Heavy squat + lower accessories', [['m','back-squat',4,'3–5'],['m','pause-squat',3,'3'],['p',HINGE,3,'6–8'],['p',QUAD,3,'8–10'],['p',CALF,3,'10–12'],['p',CORE,3,'10–15']]),
    d('Bench Day', 'Heavy bench + upper accessories', [['m','barbell-bench-press',4,'3–5'],['m','close-grip-bench-press',3,'5–6'],['m','overhead-press',3,'6–8'],['m','pendlay-row',3,'6–8'],['p',LAT,3,'12–15'],['p',BI,2,'10–12']]),
    d('Deadlift Day', 'Heavy pull + back', [['m','deadlift',3,'3–5'],['m','deficit-deadlift',2,'3–5'],['m','front-squat',3,'5–6'],['p',ROW,3,'8–10'],['p',VPULL,3,'10–12'],['p',CORE,3,'10–15']])]};
  P['powerlifting-4'] = { split: 'Squat / Bench / Deadlift / Press', days: [
    d('Squat (Heavy)', 'Top squat + volume', [['m','back-squat',5,'3–5'],['m','tempo-squat',3,'4'],['p',HINGE,3,'6–8'],['p',HAM,3,'10–12'],['p',CALF,3,'10–12']]),
    d('Bench (Heavy)', 'Top bench + triceps', [['m','barbell-bench-press',5,'3–5'],['m','spoto-press',3,'4'],['m','close-grip-bench-press',3,'6–8'],['m','pendlay-row',3,'6–8'],['p',TRI,3,'12']]),
    d('Deadlift (Heavy)', 'Top pull + back', [['m','deadlift',4,'3–5'],['m','pause-deadlift',3,'3'],['m','front-squat',3,'5–6'],['p',ROW,3,'8–10'],['p',CORE,3,'10–15']]),
    d('Press & Accessories', 'Shoulders, arms, back', [['m','overhead-press',4,'5–6'],['p',INC,3,'8–10'],['p',VPULL,3,'10–12'],['p',LAT,3,'15–20'],['p',BI,3,'10–12'],['p',TRI2,3,'12']])]};
  P['powerlifting-5'] = { split: 'Squat / Bench / Deadlift / Volume / Upper', days: [
    d('Squat (Heavy)', 'Top single or triple', [['m','back-squat',5,'1–3'],['m','pause-squat',3,'3'],['p',HINGE,3,'6–8'],['p',CALF,3,'10–12']]),
    d('Bench (Heavy)', 'Top single or triple', [['m','barbell-bench-press',5,'1–3'],['m','close-grip-bench-press',3,'5'],['m','pendlay-row',3,'6–8'],['p',LAT,3,'12–15']]),
    d('Deadlift (Heavy)', 'Top single or triple', [['m','deadlift',4,'1–3'],['m','deficit-deadlift',2,'3'],['m','front-squat',3,'5'],['p',CORE,3,'10–15']]),
    d('Squat + Bench Volume', 'Submaximal volume', [['m','back-squat',3,'5'],['m','barbell-bench-press',3,'5'],['p',QUAD,3,'10–12'],['m','spoto-press',3,'5'],['p',HAM,3,'10–12']]),
    d('Upper Hypertrophy', 'Back, shoulders, arms', [['m','overhead-press',3,'6–8'],['p',VPULL,3,'10–12'],['p',ROW,3,'10–12'],['p',LAT,3,'15–20'],['p',BI,3,'10–12'],['p',TRI,3,'12–15']])]};

  P['endurance-3'] = { split: 'Intervals / Tempo / Long', days: [
    d('Intervals', 'High-intensity aerobic power', [['c',CARDIO,INT],['c',['mobility-flow'],['10 min easy cooldown','10 min easy cooldown','10 min easy cooldown','10 min easy cooldown']],['p',CORE,2,'10–15']]),
    d('Tempo', 'Sustained hard pace', [['c',CARDIO,TEMPO],['m','goblet-squat',3,'12'],['m','push-up',3,'12–15'],['p',ROW,3,'12']]),
    d('Long', 'Aerobic base', [['c',CARDIO,LONG],['c',['mobility-flow'],['10 min mobility','10 min mobility','10 min mobility','10 min mobility']]])]};
  P['endurance-4'] = { split: 'Intervals / Strength / Tempo / Long', days: [
    d('Intervals', 'Aerobic power', [['c',CARDIO,INT2],['c',['mobility-flow'],['10 min easy cooldown','10 min easy cooldown','10 min easy cooldown','10 min easy cooldown']]]),
    d('Strength Circuit', 'Full-body support strength', [['m','goblet-squat',3,'10–12'],['m','push-up',3,'12–15'],['p',ROW,3,'10–12'],['p',HINGE,3,'10–12'],['m','plank',3,'45–60 s']]),
    d('Tempo', 'Lactate threshold', [['c',CARDIO,TEMPO],['p',CORE,2,'12']]),
    d('Long', 'Zone 2 base', [['c',CARDIO,LONG],['c',['mobility-flow'],['10 min mobility','10 min mobility','10 min mobility','10 min mobility']]])]};
  P['endurance-5'] = { split: 'Intervals / Easy / Tempo / Strength / Long', days: [
    d('Intervals', 'Aerobic power', [['c',CARDIO,INT2],['c',['mobility-flow'],['10 min easy cooldown','10 min easy cooldown','10 min easy cooldown','10 min easy cooldown']]]),
    d('Easy + Mobility', 'Active recovery', [['c',CARDIO,EASY],['c',['mobility-flow'],['15 min full-body mobility','15 min full-body mobility','15 min full-body mobility','15 min full-body mobility']]]),
    d('Tempo', 'Threshold pace', [['c',CARDIO,TEMPO]]),
    d('Strength Circuit', 'Support strength', [['m','back-squat',3,'8–10'],['m','barbell-bench-press',3,'8–10'],['p',ROW,3,'10–12'],['p',UNI,2,'12 / leg'],['p',CORE,3,'12–15']]),
    d('Long', 'Zone 2 base', [['c',CARDIO,LONG],['c',['mobility-flow'],['10 min mobility','10 min mobility','10 min mobility','10 min mobility']]])]};

  window.BP_GOALS = {
    powerbuilding: { name: 'Powerbuilding', blurb: 'Heavy compounds for strength, accessories for size.' },
    hypertrophy: { name: 'Hypertrophy', blurb: 'Maximum muscle with higher volume, 8–15 reps.' },
    powerlifting: { name: 'Powerlifting', blurb: 'A bigger squat, bench and deadlift. 1–5 reps.' },
    endurance: { name: 'Cardio / Endurance', blurb: 'Intervals, tempo and Zone 2, plus support strength.' }
  };
  window.BP_LEVELS = {
    B: { name: 'Beginner', time: '0–12 months', note: 'Fewer sets. Add weight whenever you hit every rep.' },
    I: { name: 'Intermediate', time: '1–3 years', note: 'More volume, weekly progress at RPE 7–9.' },
    E: { name: 'Expert', time: '3+ years', note: 'Highest volume and intensity, autoregulated by feel.' }
  };
  window.BP_WEEKS = [
    { name: 'Volume', rpe: 7, note: 'Baseline week. Leave 3 reps in the tank.' },
    { name: 'Build', rpe: 8, note: 'A little heavier. Leave 2 reps in the tank.' },
    { name: 'Peak', rpe: 9, note: 'Heaviest week of the block. Leave 1 rep in the tank.' },
    { name: 'Deload', rpe: 6, note: 'Lighter and fewer sets. Recover and focus on form.' }
  ];
  window.BP_PROGRAMS = P;
  window.BP_DEFAULT_DAYS = { 3: [1, 3, 5], 4: [1, 2, 4, 5], 5: [1, 2, 3, 5, 6] };
})();
