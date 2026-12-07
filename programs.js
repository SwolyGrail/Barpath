/* Barpath programs 2.1: day templates + splits.
   A program = goal (rep scheme) + split (ordered list of day templates).
   Slots: ['m', id, sets, reps]       fixed main lift (keeps PRs measurable)
          ['p', [ids], sets, reps]    rotating pool (block 1 → first option, block 2 → second …)
          ['c', [ids], [w1,w2,w3,w4]] cardio, prescription changes by week
   Rep tokens H / M / A / P resolve per goal (see REPS). Sets are the Intermediate baseline. */
(function () {
  var INC = ['incline-dumbbell-press', 'incline-barbell-press', 'incline-machine-press'],
      FLY = ['cable-fly', 'pec-deck-fly', 'low-to-high-cable-fly'],
      LAT = ['cable-lateral-raise', 'lateral-raise', 'machine-lateral-raise'],
      VPULL = ['lat-pulldown', 'neutral-grip-pull-up', 'close-grip-lat-pulldown'],
      ROW = ['chest-supported-row', 'seated-cable-row', 'dumbbell-row'],
      HROW = ['t-bar-row', 'seal-row', 'machine-row'],
      BI = ['barbell-curl', 'incline-dumbbell-curl', 'bayesian-cable-curl'],
      BI2 = ['hammer-curl', 'preacher-curl', 'cable-curl'],
      TRI = ['rope-pushdown', 'bar-pushdown', 'single-arm-cable-pushdown'],
      TRI2 = ['overhead-triceps-extension', 'ez-bar-skull-crusher', 'overhead-cable-extension'],
      QUAD = ['leg-press', 'hack-squat', 'pendulum-squat'],
      UNI = ['bulgarian-split-squat', 'walking-lunge', 'reverse-lunge'],
      HAM = ['lying-leg-curl', 'seated-leg-curl', 'nordic-curl'],
      HINGE = ['romanian-deadlift', 'dumbbell-rdl', 'good-morning'],
      GLUTE = ['hip-thrust', 'machine-hip-thrust', 'glute-bridge'],
      CALF = ['standing-calf-raise', 'seated-calf-raise', 'leg-press-calf-raise'],
      CORE = ['hanging-leg-raise', 'cable-crunch', 'ab-wheel-rollout'],
      CORE2 = ['pallof-press', 'dead-bug', 'side-plank'],
      REAR = ['face-pull', 'reverse-pec-deck', 'rear-delt-fly'],
      SHP = ['seated-dumbbell-shoulder-press', 'arnold-press', 'machine-shoulder-press'],
      CHEST2 = ['dumbbell-bench-press', 'machine-chest-press', 'weighted-dip'],
      TRAPS = ['barbell-shrug', 'dumbbell-shrug', 'farmers-carry'],
      CARDIO = ['treadmill-run', 'stationary-bike', 'rowing-machine', 'air-bike', 'stair-climber', 'elliptical', 'skierg', 'outdoor-run'];
  function d(name, focus, slots) { return { name: name, focus: focus, slots: slots }; }
  var four = function (s) { return [s, s, s, s]; };
  var INT = ['6 × 2 min hard / 2 min easy', '7 × 2 min hard / 2 min easy', '8 × 2 min hard / 2 min easy', '4 × 2 min hard / 2 min easy'],
      INT2 = ['8 × 90 s hard / 90 s easy', '9 × 90 s hard / 90 s easy', '10 × 90 s hard / 90 s easy', '5 × 90 s hard / 90 s easy'],
      HILL = ['6 × 45 s hill or incline sprints', '8 × 45 s hill or incline sprints', '10 × 45 s hill or incline sprints', '5 × 45 s hill or incline sprints'],
      TEMPO = ['20 min at RPE 7', '25 min at RPE 7', '30 min at RPE 7', '15 min at RPE 6'],
      LONG = ['45 min easy, Zone 2', '55 min easy, Zone 2', '65 min easy, Zone 2', '35 min easy, Zone 2'],
      EASY = ['30 min very easy', '35 min very easy', '40 min very easy', '25 min very easy'],
      COOL = ['mobility-flow'];

  /* ---------- Build family: shared by Powerbuilding and Hypertrophy ---------- */
  var BUILD = {
    upper: d('Upper', 'Heavy press and pull', [['m','barbell-bench-press',4,'H'],['m','weighted-pull-up',3,'M'],['m','overhead-press',3,'M'],['p',ROW,3,'A'],['p',LAT,3,'P'],['p',BI,2,'A'],['p',TRI,2,'A']]),
    lower: d('Lower', 'Squat-led legs', [['m','back-squat',4,'H'],['p',HINGE,3,'M'],['p',QUAD,3,'A'],['p',HAM,3,'A'],['p',CALF,3,'P'],['p',CORE,3,'A']]),
    upperB: d('Upper Volume', 'Pump work for chest, back, arms', [['p',INC,3,'A'],['p',VPULL,3,'A'],['p',SHP,3,'A'],['p',ROW,3,'A'],['p',FLY,3,'P'],['p',LAT,3,'P'],['p',BI2,2,'P'],['p',TRI2,2,'P']]),
    lowerB: d('Lower Volume', 'Deadlift + posterior chain', [['m','deadlift',3,'H'],['m','front-squat',3,'M'],['p',UNI,2,'A'],['m','leg-extension',3,'P'],['p',HAM,3,'P'],['p',CALF,4,'P'],['p',CORE,3,'P']]),
    full: d('Full Body', 'Upper + lower in one session', [['m','back-squat',3,'H'],['m','barbell-bench-press',3,'H'],['m','pendlay-row',3,'M'],['p',HINGE,2,'A'],['p',LAT,3,'P'],['p',BI,2,'A'],['p',TRI,2,'A']]),
    fullB: d('Full Body B', 'Hinge, press overhead, pull', [['m','deadlift',3,'H'],['m','overhead-press',3,'M'],['m','weighted-pull-up',3,'M'],['p',QUAD,3,'A'],['p',INC,3,'A'],['p',HAM,3,'A'],['p',CORE,2,'A']]),
    fullC: d('Full Body C', 'Single-leg, incline, rows', [['m','front-squat',3,'M'],['m','incline-barbell-press',3,'M'],['p',ROW,3,'A'],['p',UNI,2,'A'],['p',SHP,3,'A'],['p',CALF,3,'P'],['p',BI2,2,'P']]),
    push: d('Push', 'Chest, shoulders, triceps', [['m','barbell-bench-press',4,'H'],['m','overhead-press',3,'M'],['p',INC,3,'A'],['p',LAT,3,'P'],['p',FLY,2,'P'],['p',TRI,3,'A']]),
    pull: d('Pull', 'Back, rear delts, biceps', [['m','weighted-pull-up',4,'M'],['m','pendlay-row',3,'M'],['p',VPULL,3,'A'],['p',REAR,3,'P'],['p',BI,3,'A'],['p',BI2,2,'P']]),
    legs: d('Legs', 'Squat and posterior chain', [['m','back-squat',4,'H'],['p',HINGE,3,'M'],['p',QUAD,3,'A'],['p',HAM,3,'A'],['p',CALF,4,'P'],['p',CORE,2,'A']]),
    pushB: d('Push B', 'Overhead-led push day', [['m','overhead-press',4,'H'],['p',INC,3,'A'],['p',CHEST2,3,'A'],['p',LAT,4,'P'],['p',FLY,2,'P'],['p',TRI2,3,'A']]),
    pullB: d('Pull B', 'Row-led pull day', [['m','barbell-row',4,'M'],['p',VPULL,3,'A'],['p',HROW,3,'A'],['p',REAR,3,'P'],['p',TRAPS,3,'A'],['p',BI2,3,'P']]),
    chestback: d('Chest & Back', 'Antagonist pairs, big compounds', [['m','barbell-bench-press',4,'H'],['m','weighted-pull-up',4,'M'],['p',INC,3,'A'],['p',ROW,3,'A'],['p',FLY,3,'P'],['p',VPULL,3,'A']]),
    shoulderarms: d('Shoulders & Arms', 'Delts, biceps, triceps', [['m','overhead-press',4,'M'],['p',LAT,4,'P'],['p',REAR,3,'P'],['p',BI,3,'A'],['p',TRI2,3,'A'],['p',BI2,3,'P'],['p',TRI,3,'P']]),
    quads: d('Legs: Quads', 'Squat focus', [['m','back-squat',4,'H'],['p',QUAD,3,'A'],['p',UNI,3,'A'],['m','leg-extension',3,'P'],['p',CALF,4,'P'],['p',CORE,3,'A']]),
    posterior: d('Legs: Glutes & Hams', 'Hinge focus', [['m','deadlift',3,'H'],['p',HINGE,3,'M'],['p',GLUTE,3,'A'],['p',HAM,3,'A'],['m','back-extension',2,'P'],['p',CALF,3,'P']]),
    torso: d('Torso', 'Chest, back, shoulders, core', [['m','barbell-bench-press',4,'H'],['m','pendlay-row',4,'M'],['m','overhead-press',3,'M'],['p',VPULL,3,'A'],['p',FLY,3,'P'],['p',CORE2,3,'A']]),
    limbs: d('Limbs', 'Legs and arms', [['m','back-squat',4,'H'],['p',HINGE,3,'M'],['p',QUAD,3,'A'],['p',BI,3,'A'],['p',TRI2,3,'A'],['p',HAM,3,'P'],['p',CALF,3,'P']]),
    arms: d('Arms & Delts', 'Pump day', [['m','close-grip-bench-press',3,'M'],['p',BI,3,'A'],['p',TRI2,3,'A'],['p',LAT,4,'P'],['p',BI2,3,'P'],['p',TRI,3,'P'],['p',REAR,3,'P']])
  };
  var BUILD_SPLITS = {
    2: [['fb2', 'Full Body ×2', ['full', 'fullB']], ['ul2', 'Upper / Lower', ['upper', 'lower']]],
    3: [['ulf', 'Upper / Lower / Full Body', ['upper', 'lower', 'full']], ['ppl', 'Push / Pull / Legs', ['push', 'pull', 'legs']], ['fb3', 'Full Body ×3', ['full', 'fullB', 'fullC']], ['tlf', 'Torso / Limbs / Full Body', ['torso', 'limbs', 'full']]],
    4: [['ul4', 'Upper / Lower ×2', ['upper', 'lower', 'upperB', 'lowerB']], ['pplu', 'Push / Pull / Legs / Upper', ['push', 'pull', 'legs', 'upperB']], ['arnold4', 'Chest & Back / Quads / Shoulders & Arms / Glutes & Hams', ['chestback', 'quads', 'shoulderarms', 'posterior']], ['fbul', 'Full / Upper / Full / Lower', ['full', 'upper', 'fullB', 'lower']], ['tl4', 'Torso / Limbs ×2', ['torso', 'limbs', 'upperB', 'lowerB']]],
    5: [['pplul', 'Push / Pull / Legs / Upper / Lower', ['push', 'pull', 'legs', 'upperB', 'lowerB']], ['ulppl', 'Upper / Lower / Push / Pull / Legs', ['upper', 'lower', 'push', 'pull', 'legs']], ['body5', 'Chest & Back / Quads / Shoulders & Arms / Glutes & Hams / Upper', ['chestback', 'quads', 'shoulderarms', 'posterior', 'upperB']], ['ul5', 'Upper / Lower ×2 + Arms', ['upper', 'lower', 'upperB', 'lowerB', 'arms']], ['fb5', 'Full / Upper / Lower / Full / Full', ['full', 'upper', 'lower', 'fullB', 'fullC']]],
    6: [['ppl6', 'Push / Pull / Legs ×2', ['push', 'pull', 'legs', 'pushB', 'pullB', 'posterior']], ['ul6', 'Upper / Lower ×3', ['upper', 'lower', 'upperB', 'lowerB', 'torso', 'limbs']], ['arnold6', 'Chest & Back / Shoulders & Arms / Legs ×2', ['chestback', 'shoulderarms', 'quads', 'chestback', 'shoulderarms', 'posterior']]]
  };

  /* ---------- Powerlifting ---------- */
  var PL = {
    sq: d('Squat Day', 'Heavy squat + lower accessories', [['m','back-squat',4,'3–5'],['m','pause-squat',3,'3'],['p',HINGE,3,'6–8'],['p',QUAD,3,'8–10'],['p',CALF,3,'10–12'],['p',CORE,3,'10–15']]),
    bp: d('Bench Day', 'Heavy bench + upper accessories', [['m','barbell-bench-press',4,'3–5'],['m','close-grip-bench-press',3,'5–6'],['m','overhead-press',3,'6–8'],['m','pendlay-row',3,'6–8'],['p',LAT,3,'12–15'],['p',BI,2,'10–12']]),
    dl: d('Deadlift Day', 'Heavy pull + back', [['m','deadlift',3,'3–5'],['m','deficit-deadlift',2,'3–5'],['m','front-squat',3,'5–6'],['p',ROW,3,'8–10'],['p',VPULL,3,'10–12'],['p',CORE,3,'10–15']]),
    sqH: d('Squat (Heavy)', 'Top sets + paused volume', [['m','back-squat',5,'1–3'],['m','pause-squat',3,'3'],['p',HINGE,3,'6–8'],['p',HAM,3,'10–12'],['p',CALF,3,'10–12']]),
    bpH: d('Bench (Heavy)', 'Top sets + triceps', [['m','barbell-bench-press',5,'1–3'],['m','spoto-press',3,'4'],['m','close-grip-bench-press',3,'6–8'],['m','pendlay-row',3,'6–8'],['p',TRI,3,'12']]),
    dlH: d('Deadlift (Heavy)', 'Top sets + back', [['m','deadlift',4,'1–3'],['m','pause-deadlift',3,'3'],['m','front-squat',3,'5–6'],['p',ROW,3,'8–10'],['p',CORE,3,'10–15']]),
    press: d('Press & Accessories', 'Shoulders, arms, back', [['m','overhead-press',4,'5–6'],['p',INC,3,'8–10'],['p',VPULL,3,'10–12'],['p',LAT,3,'15–20'],['p',BI,3,'10–12'],['p',TRI2,3,'12']]),
    vol: d('Squat + Bench Volume', 'Submaximal practice', [['m','back-squat',3,'5'],['m','barbell-bench-press',3,'5'],['p',QUAD,3,'10–12'],['m','spoto-press',3,'5'],['p',HAM,3,'10–12']]),
    hyp: d('Upper Hypertrophy', 'Back, shoulders, arms', [['m','overhead-press',3,'6–8'],['p',VPULL,3,'10–12'],['p',ROW,3,'10–12'],['p',LAT,3,'15–20'],['p',BI,3,'10–12'],['p',TRI,3,'12–15']]),
    fA: d('Full Body A', 'Heavy squat, volume bench', [['m','back-squat',4,'3–5'],['m','barbell-bench-press',4,'5–6'],['p',ROW,3,'8–10'],['p',HAM,3,'10–12'],['p',CORE,2,'10–15']]),
    fB: d('Full Body B', 'Heavy bench, pull from the floor', [['m','barbell-bench-press',4,'3–5'],['m','deadlift',3,'3–5'],['m','overhead-press',3,'6–8'],['p',VPULL,3,'10–12'],['p',LAT,2,'15']]),
    fC: d('Full Body C', 'Volume squat, technique pulls', [['m','pause-squat',3,'4'],['m','close-grip-bench-press',3,'6'],['m','pause-deadlift',3,'3'],['p',ROW,3,'10'],['p',TRI,2,'12']]),
    plU: d('Upper (Heavy)', 'Bench top sets + upper back', [['m','barbell-bench-press',5,'2–4'],['m','pendlay-row',4,'5–6'],['m','overhead-press',3,'6'],['p',VPULL,3,'10'],['p',TRI,3,'12']]),
    plL: d('Lower (Heavy)', 'Squat top sets + pulls', [['m','back-squat',5,'2–4'],['m','deadlift',3,'3–4'],['p',HAM,3,'10'],['p',CORE,3,'12']]),
    plU2: d('Upper (Volume)', 'Bench variations + arms', [['m','spoto-press',4,'5'],['m','close-grip-bench-press',3,'6–8'],['p',ROW,3,'10'],['p',LAT,3,'15'],['p',BI,3,'10–12']]),
    plL2: d('Lower (Volume)', 'Squat variations + posterior', [['m','pause-squat',4,'4'],['m','deficit-deadlift',3,'4'],['p',QUAD,3,'10'],['p',GLUTE,3,'10'],['p',CALF,3,'12']])
  };
  var PL_SPLITS = {
    2: [['plfb2', 'Full Body ×2', ['fA', 'fB']], ['plul2', 'Upper / Lower', ['plU', 'plL']]],
    3: [['sbd', 'Squat / Bench / Deadlift', ['sq', 'bp', 'dl']], ['plfb3', 'Full Body ×3', ['fA', 'fB', 'fC']], ['plulf', 'Upper / Lower / Full Body', ['plU', 'plL', 'fC']]],
    4: [['sbdp', 'Squat / Bench / Deadlift / Press', ['sqH', 'bpH', 'dlH', 'press']], ['plul4', 'Upper / Lower ×2', ['plU', 'plL', 'plU2', 'plL2']], ['plfb4', 'Full Body ×4', ['fA', 'fB', 'fC', 'vol']]],
    5: [['sbd5', 'Squat / Bench / Deadlift / Volume / Upper', ['sqH', 'bpH', 'dlH', 'vol', 'hyp']], ['plul5', 'Upper / Lower ×2 + Full Body', ['plU', 'plL', 'plU2', 'plL2', 'fC']]],
    6: [['sbd6', 'S / B / D ×2', ['sqH', 'bpH', 'dlH', 'vol', 'hyp', 'fC']], ['plul6', 'Upper / Lower ×3', ['plU', 'plL', 'plU2', 'plL2', 'fB', 'fA']]]
  };

  /* ---------- Endurance ---------- */
  var END = {
    int: d('Intervals', 'High-intensity aerobic power', [['c',CARDIO,INT],['c',COOL,four('10 min easy cooldown')],['p',CORE,2,'10–15']]),
    int2: d('Short Intervals', 'Speed and VO₂ max', [['c',CARDIO,INT2],['c',COOL,four('10 min easy cooldown')]]),
    hills: d('Hills', 'Power and running economy', [['c',CARDIO,HILL],['c',COOL,four('10 min easy cooldown')]]),
    tempo: d('Tempo', 'Sustained hard pace', [['c',CARDIO,TEMPO],['p',CORE,2,'12']]),
    long: d('Long', 'Aerobic base, Zone 2', [['c',CARDIO,LONG],['c',COOL,four('10 min mobility')]]),
    easy: d('Easy + Mobility', 'Active recovery', [['c',CARDIO,EASY],['c',COOL,four('15 min full-body mobility')]]),
    strength: d('Strength Circuit', 'Full-body support strength', [['m','goblet-squat',3,'10–12'],['m','push-up',3,'12–15'],['p',ROW,3,'10–12'],['p',HINGE,3,'10–12'],['m','plank',3,'45–60 s']]),
    hyU: d('Hybrid Upper', 'Strength for the upper body', [['m','barbell-bench-press',3,'6–8'],['m','weighted-pull-up',3,'6–8'],['p',SHP,3,'10'],['p',ROW,3,'10'],['p',CORE2,3,'10']]),
    hyL: d('Hybrid Lower', 'Legs that hold up on long sessions', [['m','back-squat',3,'5–6'],['p',HINGE,3,'8'],['p',UNI,3,'10 / leg'],['p',CALF,3,'15'],['p',CORE,2,'12']])
  };
  var END_SPLITS = {
    2: [['e2', 'Intervals / Long', ['int', 'long']], ['h2', 'Hybrid: Strength / Long', ['strength', 'long']]],
    3: [['e3', 'Intervals / Tempo / Long', ['int', 'tempo', 'long']], ['h3', 'Hybrid: Intervals / Strength / Long', ['int', 'strength', 'long']]],
    4: [['e4', 'Intervals / Strength / Tempo / Long', ['int2', 'strength', 'tempo', 'long']], ['run4', 'Run focus: Intervals / Easy / Tempo / Long', ['int', 'easy', 'tempo', 'long']], ['h4', 'Hybrid: Upper / Intervals / Lower / Long', ['hyU', 'int', 'hyL', 'long']]],
    5: [['e5', 'Intervals / Easy / Tempo / Strength / Long', ['int2', 'easy', 'tempo', 'strength', 'long']], ['h5', 'Hybrid: Intervals / Upper / Tempo / Lower / Long', ['int', 'hyU', 'tempo', 'hyL', 'long']]],
    6: [['e6', 'Intervals / Easy / Hills / Strength / Tempo / Long', ['int2', 'easy', 'hills', 'strength', 'tempo', 'long']], ['h6', 'Hybrid ×2', ['int', 'hyU', 'tempo', 'hyL', 'easy', 'long']]]
  };

  var REPS = {
    powerbuilding: { H: '3–5', M: '6–8', A: '8–12', P: '12–15' },
    hypertrophy: { H: '6–8', M: '8–10', A: '10–12', P: '12–20' }
  };
  var FAMILY = { powerbuilding: 'build', hypertrophy: 'build', powerlifting: 'pl', endurance: 'end' };
  var DAYS = { build: BUILD, pl: PL, end: END }, SPLITS = { build: BUILD_SPLITS, pl: PL_SPLITS, end: END_SPLITS };

  window.BP_PLAN = {
    family: function (goal) { return FAMILY[goal] || 'build'; },
    dayTypes: function (goal) { var D = DAYS[FAMILY[goal] || 'build']; return Object.keys(D).map(function (k) { return { key: k, name: D[k].name, focus: D[k].focus }; }); },
    splits: function (goal, n) {
      return (SPLITS[FAMILY[goal] || 'build'][n] || []).map(function (s) { return { id: s[0], name: s[1], days: s[2] }; });
    },
    split: function (goal, id) {
      var all = SPLITS[FAMILY[goal] || 'build'];
      for (var n in all) for (var i = 0; i < all[n].length; i++) if (all[n][i][0] === id) return { id: id, name: all[n][i][1], days: all[n][i][2] };
      return null;
    },
    /* Concrete days for a goal + list of day keys, with rep tokens resolved */
    days: function (goal, keys) {
      var D = DAYS[FAMILY[goal] || 'build'], R = REPS[goal] || {};
      return (keys || []).map(function (k) {
        var t = D[k]; if (!t) return null;
        return { key: k, name: t.name, focus: t.focus, slots: t.slots.map(function (s) { return s[0] === 'c' ? s : [s[0], s[1], s[2], R[s[3]] || s[3]]; }) };
      }).filter(Boolean);
    },
    /* Barpath 2.0 program ids → split */
    legacy: {
      'powerbuilding-3': 'ulf', 'powerbuilding-4': 'ul4', 'powerbuilding-5': 'pplul',
      'hypertrophy-3': 'ppl', 'hypertrophy-4': 'ul4', 'hypertrophy-5': 'pplul',
      'powerlifting-3': 'sbd', 'powerlifting-4': 'sbdp', 'powerlifting-5': 'sbd5',
      'endurance-3': 'e3', 'endurance-4': 'e4', 'endurance-5': 'e5'
    }
  };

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
  window.BP_DEFAULT_DAYS = { 2: [1, 4], 3: [1, 3, 5], 4: [1, 2, 4, 5], 5: [1, 2, 3, 5, 6], 6: [1, 2, 3, 4, 5, 6] };
})();
